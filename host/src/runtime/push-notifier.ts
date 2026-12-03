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
import type { Pool, PoolClient } from 'pg';
import type { FastifyBaseLogger } from 'fastify';
import { withRls } from '../routes/utils.js';
import { pushNotificationCounter } from '../metrics.js';

/**
 * Push notifications for new inbox entries, sent to an ntfy server.
 *
 * The admin chooses the server and the web UI address (system setting
 * `push_notifications`); every user chooses only a topic and, optionally, an
 * access token. Users never pick a URL, so the host cannot be pointed at
 * internal addresses. Which kinds of entries send a message is set per cron
 * job and per trigger (`push_kinds`); entries without a job use the default.
 *
 * A message carries the entry's title, for approvals also the tool name, and a
 * link to the inbox. Tool arguments, result texts and trigger data are never
 * sent: on a public ntfy server anyone who knows the topic can read along.
 */

export const PUSH_SYSTEM_KEY = 'push_notifications';
export type PushKind = 'approval' | 'error' | 'result';

export type PushSystemSettings = {
  enabled: boolean;
  serverUrl: string;
  /** Address of the web UI, without trailing slash. Null: messages go out without a link. */
  webUrl: string | null;
};

export type PushUserSettings = {
  topic: string | null;
  token: string | null;
};

export const DEFAULT_PUSH_SYSTEM: PushSystemSettings = { enabled: false, serverUrl: 'https://ntfy.sh', webUrl: null };
export const PUSH_KINDS: readonly PushKind[] = ['approval', 'error', 'result'];
/** Default of a job or trigger, and for entries that belong to none: approvals and errors, no results. */
export const DEFAULT_PUSH_KINDS: readonly PushKind[] = ['approval', 'error'];

/** A job's or trigger's kinds: an array of known kinds, each at most once. Null for anything else. */
export function parsePushKinds(value: unknown): PushKind[] | null {
  if (!Array.isArray(value)) return null;
  if (!value.every((kind) => typeof kind === 'string' && (PUSH_KINDS as readonly string[]).includes(kind))) return null;
  return PUSH_KINDS.filter((kind) => value.includes(kind));
}

/** ntfy topics: letters, digits, `-` and `_`, at most 64 characters. */
export const TOPIC_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const TOKEN_MAX = 256;
const SEND_TIMEOUT_MS = 5000;
export const RATE_LIMIT_PER_MINUTE = 20;

/**
 * Accepts an http(s) URL without credentials, query or fragment and returns it
 * without trailing slash; anything else yields null.
 */
export function normalizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  if (url.username || url.password || url.search || url.hash) return null;
  return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
}

export function normalizePushSystemSettings(raw: any): PushSystemSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PUSH_SYSTEM };
  return {
    enabled: raw.enabled === true,
    serverUrl: normalizeHttpUrl(raw.serverUrl) ?? DEFAULT_PUSH_SYSTEM.serverUrl,
    webUrl: normalizeHttpUrl(raw.webUrl)
  };
}

export function normalizePushUserSettings(raw: any): PushUserSettings {
  const topic = typeof raw?.topic === 'string' && TOPIC_PATTERN.test(raw.topic) ? raw.topic : null;
  const token = typeof raw?.token === 'string' && raw.token.length > 0 && raw.token.length <= TOKEN_MAX ? raw.token : null;
  return { topic, token };
}

/**
 * Applies a user's change. `topic`/`token`: a string sets the value, null or ""
 * clears it, an absent field keeps it. Returns an error code for invalid input.
 */
export function applyPushUserPatch(
  current: PushUserSettings,
  patch: any
): { ok: true; value: PushUserSettings } | { ok: false; error: string } {
  const next: PushUserSettings = { ...current };
  if (patch && 'topic' in patch) {
    const topic = typeof patch.topic === 'string' ? patch.topic.trim() : '';
    if (topic && !TOPIC_PATTERN.test(topic)) return { ok: false, error: 'invalid_topic' };
    next.topic = topic || null;
  }
  if (patch && 'token' in patch) {
    const token = typeof patch.token === 'string' ? patch.token.trim() : '';
    if (token.length > TOKEN_MAX || /\s/.test(token)) return { ok: false, error: 'invalid_token' };
    next.token = token || null;
  }
  return { ok: true, value: next };
}

const TEXTS = {
  de: {
    approval: 'Ontheia: Freigabe nötig',
    error: 'Ontheia: Lauf fehlgeschlagen',
    result: 'Ontheia: Lauf fertig',
    test: 'Ontheia: Testnachricht',
    testBody: 'Push-Benachrichtigungen sind eingerichtet.',
    tool: 'Werkzeug'
  },
  en: {
    approval: 'Ontheia: approval needed',
    error: 'Ontheia: run failed',
    result: 'Ontheia: run finished',
    test: 'Ontheia: test message',
    testBody: 'Push notifications are set up.',
    tool: 'Tool'
  }
} as const;

const PRIORITY: Record<PushKind, number> = { approval: 4, error: 3, result: 2 };
const TAGS: Record<PushKind, string[]> = { approval: ['raised_hand'], error: ['warning'], result: ['white_check_mark'] };

export type PushMessage = {
  topic: string;
  title: string;
  message: string;
  priority: number;
  tags: string[];
  click?: string;
};

/** Builds the ntfy JSON message for an inbox entry. Pure, for tests. */
export function buildInboxMessage(
  item: { kind: PushKind; title: string; payload?: Record<string, unknown> | null },
  topic: string,
  webUrl: string | null,
  language: string
): PushMessage {
  const texts = language === 'de' ? TEXTS.de : TEXTS.en;
  const lines = [item.title];
  if (item.kind === 'approval') {
    const server = typeof item.payload?.server === 'string' ? item.payload.server : null;
    const tool = typeof item.payload?.tool === 'string' ? item.payload.tool : null;
    const name = [server, tool].filter(Boolean).join(' › ');
    if (name) lines.push(`${texts.tool}: ${name}`);
  }
  const message: PushMessage = {
    topic,
    title: texts[item.kind],
    message: lines.join('\n').slice(0, 1000),
    priority: PRIORITY[item.kind],
    tags: TAGS[item.kind]
  };
  if (webUrl) message.click = `${webUrl}/inbox`;
  return message;
}

export type PushInboxItem = {
  userId: string;
  kind: PushKind;
  title: string;
  payload?: Record<string, unknown> | null;
  triggerType?: string | null;
  triggerId?: string | null;
};

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal }) =>
  Promise<{ ok: boolean; status: number }>;

export class PushNotifier {
  private log: FastifyBaseLogger;
  private sent = new Map<string, number[]>();
  private dropLogged = new Set<string>();

  constructor(private db: Pool, logger: FastifyBaseLogger, private fetchImpl: FetchLike = fetch as unknown as FetchLike) {
    this.log = logger.child({ component: 'PushNotifier' });
  }

  async loadSystem(client?: Pool | PoolClient): Promise<PushSystemSettings> {
    const res = await (client ?? this.db).query(`SELECT value FROM app.system_settings WHERE key = $1`, [PUSH_SYSTEM_KEY]);
    return normalizePushSystemSettings(res.rows[0]?.value);
  }

  async saveSystem(value: PushSystemSettings): Promise<void> {
    await this.db.query(
      `INSERT INTO app.system_settings (key, value, updated_at)
       VALUES ($1, $2::jsonb, now())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [PUSH_SYSTEM_KEY, JSON.stringify(value)]
    );
  }

  /** The user's push settings and interface language, read under the user's own RLS context. */
  async loadUser(userId: string): Promise<{ settings: PushUserSettings; language: string }> {
    return withRls(this.db, userId, 'user', async (client) => {
      const res = await client.query(
        `SELECT settings->'notifications' AS notifications, settings->'preferences'->>'language' AS language
         FROM app.user_settings WHERE user_id = $1`,
        [userId]
      );
      return {
        settings: normalizePushUserSettings(res.rows[0]?.notifications),
        language: res.rows[0]?.language === 'de' ? 'de' : 'en'
      };
    });
  }

  /**
   * Kinds chosen on the job or trigger an entry belongs to, read as its owner.
   * Without a job, or when it no longer exists, the default applies.
   */
  async loadJobKinds(userId: string, triggerType: string | null | undefined, triggerId: string | null | undefined): Promise<readonly PushKind[]> {
    const table = triggerType === 'webhook' ? 'app.triggers' : triggerType === 'cron' ? 'app.cron_jobs' : null;
    if (!table || !triggerId) return DEFAULT_PUSH_KINDS;
    const rows = await withRls(this.db, userId, 'user', async (client) => {
      const res = await client.query(`SELECT push_kinds FROM ${table} WHERE id = $1`, [triggerId]);
      return res.rows;
    });
    return parsePushKinds(rows[0]?.push_kinds) ?? DEFAULT_PUSH_KINDS;
  }

  async saveUser(userId: string, value: PushUserSettings): Promise<void> {
    await withRls(this.db, userId, 'user', async (client) => {
      await client.query(
        `INSERT INTO app.user_settings (user_id, settings, updated_at)
         VALUES ($1, jsonb_build_object('notifications', $2::jsonb), now())
         ON CONFLICT (user_id) DO UPDATE
           SET settings = jsonb_set(app.user_settings.settings, '{notifications}', $2::jsonb),
               updated_at = now()`,
        [userId, JSON.stringify(value)]
      );
    });
  }

  /**
   * Sends a message for a new inbox entry. Never throws and never waits for
   * the caller: the entry is already stored, a failed push changes nothing.
   */
  notifyInboxItem(item: PushInboxItem): void {
    void this.deliverInboxItem(item).catch((err) => {
      this.log.warn({ err: (err as Error)?.message, userId: item.userId }, 'Push notification failed');
    });
  }

  private async deliverInboxItem(item: PushInboxItem) {
    const system = await this.loadSystem();
    if (!system.enabled) return;
    const { settings, language } = await this.loadUser(item.userId);
    if (!settings.topic) return;
    const kinds = await this.loadJobKinds(item.userId, item.triggerType, item.triggerId);
    if (!kinds.includes(item.kind)) {
      this.log.debug({ userId: item.userId, kind: item.kind, triggerId: item.triggerId ?? null }, 'Push notification skipped: kind not chosen for this job');
      return;
    }
    if (!this.takeRateSlot(item.userId)) return;
    const message = buildInboxMessage(item, settings.topic, system.webUrl, language);
    // send() has logged the outcome already.
    await this.send(system.serverUrl, message, settings.token, item.userId, item.kind).catch(() => undefined);
  }

  /** Sends a test message regardless of the chosen kinds. Reports the outcome to the caller. */
  async sendTest(userId: string): Promise<{ ok: true } | { ok: false; error: string; status?: number }> {
    const system = await this.loadSystem();
    if (!system.enabled) return { ok: false, error: 'push_disabled' };
    const { settings, language } = await this.loadUser(userId);
    if (!settings.topic) return { ok: false, error: 'topic_missing' };
    if (!this.takeRateSlot(userId)) return { ok: false, error: 'rate_limited' };
    const texts = language === 'de' ? TEXTS.de : TEXTS.en;
    const message: PushMessage = {
      topic: settings.topic,
      title: texts.test,
      message: texts.testBody,
      priority: 3,
      tags: ['bell']
    };
    if (system.webUrl) message.click = `${system.webUrl}/inbox`;
    try {
      const status = await this.send(system.serverUrl, message, settings.token, userId, 'test');
      return status >= 200 && status < 300 ? { ok: true } : { ok: false, error: 'server_rejected', status };
    } catch {
      return { ok: false, error: 'server_unreachable' };
    }
  }

  /**
   * Posts the JSON message to the server root (ntfy's JSON publishing). Logs
   * never contain the token or the topic.
   */
  private async send(serverUrl: string, message: PushMessage, token: string | null, userId: string, kind: PushKind | 'test'): Promise<number> {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
    try {
      const res = await this.fetchImpl(`${serverUrl}/`, {
        method: 'POST',
        headers,
        body: JSON.stringify(message),
        signal: controller.signal
      });
      pushNotificationCounter.inc({ status: res.ok ? 'sent' : 'failed' });
      if (res.ok) this.log.info({ userId, kind, status: res.status }, 'Push notification sent');
      else this.log.warn({ userId, kind, status: res.status }, 'Push server rejected the message');
      return res.status;
    } catch (err) {
      pushNotificationCounter.inc({ status: 'failed' });
      this.log.warn({ userId, kind, err: controller.signal.aborted ? 'timeout' : (err as Error)?.message }, 'Push server unreachable');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  /** At most RATE_LIMIT_PER_MINUTE messages per user and minute; the rest are dropped and logged once. */
  private takeRateSlot(userId: string): boolean {
    const now = Date.now();
    const recent = (this.sent.get(userId) ?? []).filter((t) => now - t < 60_000);
    if (recent.length >= RATE_LIMIT_PER_MINUTE) {
      this.sent.set(userId, recent);
      pushNotificationCounter.inc({ status: 'dropped' });
      if (!this.dropLogged.has(userId)) {
        this.dropLogged.add(userId);
        this.log.warn({ userId, limit: RATE_LIMIT_PER_MINUTE }, 'Push notifications dropped: limit per minute reached');
      }
      return false;
    }
    recent.push(now);
    this.sent.set(userId, recent);
    this.dropLogged.delete(userId);
    return true;
  }
}
