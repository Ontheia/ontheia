/*
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * Copyright (C) 2026 Wolfgang Brangl <https://ontheia.ai>
 *
 * This file is part of Ontheia.
 *
 * Ontheia is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Ontheia is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with Ontheia.  If not, see <https://www.gnu.org/licenses/>.
 *
 * For commercial licensing inquiries, please see LICENSE-COMMERCIAL.md
 * or contact https://ontheia.ai
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Pool } from 'pg';
import type { FastifyBaseLogger } from 'fastify';
import {
  PushNotifier,
  RATE_LIMIT_PER_MINUTE,
  applyPushUserPatch,
  buildInboxMessage,
  normalizeHttpUrl,
  normalizePushSystemSettings,
  normalizePushUserSettings,
  parsePushKinds
} from './push-notifier.js';

type Logged = { level: string; obj: unknown; msg: string };

function fakeLogger(logged: Logged[]): FastifyBaseLogger {
  const make = (): any => ({
    child: () => make(),
    warn: (obj: unknown, msg: string) => logged.push({ level: 'warn', obj, msg }),
    error: (obj: unknown, msg: string) => logged.push({ level: 'error', obj, msg }),
    info: (obj: unknown, msg: string) => logged.push({ level: 'info', obj, msg }),
    debug: () => {}
  });
  return make();
}

/** A pool that answers the reads of the notifier from fixed values. `jobKinds` undefined: the job does not exist. */
function fakePool(system: unknown, user: { notifications?: unknown; language?: string } | null, jobKinds?: unknown): Pool {
  const query = async (sql: string) => {
    if (sql.includes('app.system_settings')) return { rows: system === undefined ? [] : [{ value: system }] };
    if (sql.includes("settings->'notifications'")) return { rows: user ? [user] : [] };
    if (sql.includes('push_kinds')) return { rows: jobKinds === undefined ? [] : [{ push_kinds: jobKinds }] };
    return { rows: [] };
  };
  return { query, connect: async () => ({ query, release: () => {} }) } as unknown as Pool;
}

const SYSTEM = { enabled: true, serverUrl: 'https://ntfy.example.com', webUrl: 'https://ontheia.example.com' };
const USER = { notifications: { topic: 'ontheia-abc123', token: 'tk_secret_value' }, language: 'en' };

function recordingFetch(status = 200) {
  const calls: Array<{ url: string; headers: Record<string, string>; body: any }> = [];
  const fetchImpl = async (url: string, init: { headers: Record<string, string>; body: string }) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    return { ok: status >= 200 && status < 300, status };
  };
  return { calls, fetchImpl };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 10));

test('normalizeHttpUrl accepts http(s) only and drops the trailing slash', () => {
  assert.equal(normalizeHttpUrl('https://ntfy.sh/'), 'https://ntfy.sh');
  assert.equal(normalizeHttpUrl(' http://192.0.2.10:5173 '), 'http://192.0.2.10:5173');
  assert.equal(normalizeHttpUrl('https://example.com/ontheia/'), 'https://example.com/ontheia');
  assert.equal(normalizeHttpUrl('ftp://example.com'), null);
  assert.equal(normalizeHttpUrl('javascript:alert(1)'), null);
  assert.equal(normalizeHttpUrl('https://user:pw@example.com'), null);
  assert.equal(normalizeHttpUrl('https://example.com/?a=1'), null);
  assert.equal(normalizeHttpUrl(''), null);
  assert.equal(normalizeHttpUrl(42), null);
});

test('system settings fall back to ntfy.sh and stay off by default', () => {
  assert.deepEqual(normalizePushSystemSettings(undefined), { enabled: false, serverUrl: 'https://ntfy.sh', webUrl: null });
  assert.deepEqual(
    normalizePushSystemSettings({ enabled: true, serverUrl: 'nonsense', webUrl: 'https://ontheia.example.com/' }),
    { enabled: true, serverUrl: 'https://ntfy.sh', webUrl: 'https://ontheia.example.com' }
  );
});

test('user settings hold only topic and token', () => {
  assert.deepEqual(normalizePushUserSettings(undefined), { topic: null, token: null });
  assert.deepEqual(normalizePushUserSettings({ topic: 'has space', kinds: { result: true } }), { topic: null, token: null });
});

test('push kinds of a job accept known kinds only, in a fixed order', () => {
  assert.deepEqual(parsePushKinds(['result', 'approval', 'result']), ['approval', 'result']);
  assert.deepEqual(parsePushKinds([]), []);
  assert.equal(parsePushKinds(['approval', 'spam']), null);
  assert.equal(parsePushKinds('approval'), null);
});

test('a patch sets, keeps and clears topic and token', () => {
  const base = normalizePushUserSettings({ topic: 'old-topic', token: 'tk_1' });
  const kept = applyPushUserPatch(base, {});
  assert.ok(kept.ok);
  assert.equal(kept.ok && kept.value.topic, 'old-topic');
  assert.equal(kept.ok && kept.value.token, 'tk_1');

  const cleared = applyPushUserPatch(base, { topic: '', token: null });
  assert.ok(cleared.ok);
  assert.equal(cleared.ok && cleared.value.topic, null);
  assert.equal(cleared.ok && cleared.value.token, null);

  assert.deepEqual(applyPushUserPatch(base, { topic: 'a/b' }), { ok: false, error: 'invalid_topic' });
  assert.deepEqual(applyPushUserPatch(base, { token: 'two words' }), { ok: false, error: 'invalid_token' });
});

test('an approval message names the tool but never its arguments', () => {
  const message = buildInboxMessage(
    { kind: 'approval', title: 'Support form', payload: { server: 'email', tool: 'send_email', arguments: { to: 'a@example.com', body: 'secret text' } } },
    'topic-1', 'https://ontheia.example.com', 'de'
  );
  assert.equal(message.title, 'Ontheia: Freigabe nötig');
  assert.equal(message.message, 'Support form\nWerkzeug: email › send_email');
  assert.equal(message.click, 'https://ontheia.example.com/inbox');
  assert.equal(message.priority, 4);
  assert.ok(!JSON.stringify(message).includes('secret text'));
  assert.ok(!JSON.stringify(message).includes('a@example.com'));
});

test('without a web UI address the message has no link', () => {
  const message = buildInboxMessage({ kind: 'error', title: 'Nightly report' }, 'topic-1', null, 'en');
  assert.equal(message.title, 'Ontheia: run failed');
  assert.equal(message.message, 'Nightly report');
  assert.equal('click' in message, false);
});

test('an inbox entry is posted as JSON with the token in the header', async () => {
  const { calls, fetchImpl } = recordingFetch();
  const notifier = new PushNotifier(fakePool(SYSTEM, USER), fakeLogger([]), fetchImpl as any);
  notifier.notifyInboxItem({ userId: 'u1', kind: 'approval', title: 'Support form', payload: { server: 'email', tool: 'send_email' } });
  await flush();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://ntfy.example.com/');
  assert.equal(calls[0].headers.Authorization, 'Bearer tk_secret_value');
  assert.equal(calls[0].body.topic, 'ontheia-abc123');
  assert.equal(calls[0].body.click, 'https://ontheia.example.com/inbox');
});

test('nothing is sent when push is off, no topic is set or the kind is not chosen', async () => {
  for (const [system, user, kind] of [
    [{ ...SYSTEM, enabled: false }, USER, 'approval'],
    [SYSTEM, { notifications: {}, language: 'en' }, 'approval'],
    [SYSTEM, USER, 'result']
  ] as const) {
    const { calls, fetchImpl } = recordingFetch();
    const notifier = new PushNotifier(fakePool(system, user), fakeLogger([]), fetchImpl as any);
    notifier.notifyInboxItem({ userId: 'u1', kind, title: 'x' });
    await flush();
    assert.equal(calls.length, 0);
  }
});

test('the kinds of the job decide, the default applies without a job', async () => {
  const cases: Array<[unknown, string | null, 'approval' | 'error' | 'result', number]> = [
    [['result'], 'cron', 'result', 1],
    [['result'], 'cron', 'approval', 0],
    [[], 'webhook', 'error', 0],
    [undefined, 'webhook', 'error', 1],
    [undefined, null, 'result', 0],
    [undefined, null, 'approval', 1]
  ];
  for (const [jobKinds, triggerType, kind, expected] of cases) {
    const { calls, fetchImpl } = recordingFetch();
    const notifier = new PushNotifier(fakePool(SYSTEM, USER, jobKinds), fakeLogger([]), fetchImpl as any);
    notifier.notifyInboxItem({ userId: 'u1', kind, title: 'x', triggerType, triggerId: triggerType ? 'job-1' : null });
    await flush();
    assert.equal(calls.length, expected, JSON.stringify({ jobKinds, triggerType, kind }));
  }
});

test('a failing server is logged without token or topic and does not throw', async () => {
  const logged: Logged[] = [];
  const fetchImpl = async () => { throw new Error('connect ECONNREFUSED'); };
  const notifier = new PushNotifier(fakePool(SYSTEM, USER), fakeLogger(logged), fetchImpl as any);
  notifier.notifyInboxItem({ userId: 'u1', kind: 'error', title: 'x' });
  await flush();
  assert.equal(logged.length, 1);
  const text = JSON.stringify(logged);
  assert.ok(!text.includes('tk_secret_value'));
  assert.ok(!text.includes('ontheia-abc123'));
});

test('more than the limit per minute is dropped and logged once', async () => {
  const logged: Logged[] = [];
  const { calls, fetchImpl } = recordingFetch();
  const notifier = new PushNotifier(fakePool(SYSTEM, USER), fakeLogger(logged), fetchImpl as any);
  for (let i = 0; i < RATE_LIMIT_PER_MINUTE + 5; i++) {
    notifier.notifyInboxItem({ userId: 'u1', kind: 'error', title: `x${i}` });
  }
  await flush();
  assert.equal(calls.length, RATE_LIMIT_PER_MINUTE);
  assert.equal(logged.filter((l) => l.msg.includes('dropped')).length, 1);
});

test('a sent message is logged with kind and status, without topic or token', async () => {
  const logged: Logged[] = [];
  const { fetchImpl } = recordingFetch();
  const notifier = new PushNotifier(fakePool(SYSTEM, USER), fakeLogger(logged), fetchImpl as any);
  notifier.notifyInboxItem({ userId: 'u1', kind: 'approval', title: 'x' });
  await flush();
  assert.deepEqual(logged.map((l) => [l.level, l.msg, (l.obj as any).kind, (l.obj as any).status]), [['info', 'Push notification sent', 'approval', 200]]);
  const text = JSON.stringify(logged);
  assert.ok(!text.includes('tk_secret_value'));
  assert.ok(!text.includes('ontheia-abc123'));
});

test('the test message reports a rejection by the server', async () => {
  const { fetchImpl } = recordingFetch(403);
  const notifier = new PushNotifier(fakePool(SYSTEM, USER), fakeLogger([]), fetchImpl as any);
  assert.deepEqual(await notifier.sendTest('u1'), { ok: false, error: 'server_rejected', status: 403 });
  const off = new PushNotifier(fakePool({ ...SYSTEM, enabled: false }, USER), fakeLogger([]), fetchImpl as any);
  assert.deepEqual(await off.sendTest('u1'), { ok: false, error: 'push_disabled' });
});
