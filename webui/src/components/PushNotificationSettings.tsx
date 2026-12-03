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
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';
import { Input } from './ui/input';
import { copyText } from '../lib/clipboard';
import {
  getAdminPushSettings,
  sendUserPushTest,
  updateAdminPushSettings,
  updateUserPushSettings,
  type PushKind,
  type UserPushSettings
} from '../lib/api';

const LOCAL_HOST = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i;

/** ntfy topic suggestion: hard to guess, because on a public server the topic is the protection. */
function randomTopic(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return `ontheia-${Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')}`;
}

function errorCode(err: unknown): string | null {
  const details = (err as { details?: { error?: unknown } })?.details;
  return typeof details?.error === 'string' ? details.error : null;
}

export type AdminPushDraft = { enabled: boolean; serverUrl: string; webUrl: string };

/** Loads the stored admin settings as a draft; without a stored address the current page address is suggested. */
export async function loadAdminPushDraft(): Promise<{ draft: AdminPushDraft; stored: AdminPushDraft }> {
  const data = await getAdminPushSettings();
  const stored = { enabled: data.enabled, serverUrl: data.serverUrl, webUrl: data.webUrl ?? '' };
  return { stored, draft: { ...stored, webUrl: data.webUrl ?? window.location.origin } };
}

/** Saves the draft; returns the normalized stored values or an error code. */
export async function saveAdminPushDraft(draft: AdminPushDraft): Promise<{ ok: true; stored: AdminPushDraft } | { ok: false; error: string }> {
  try {
    const saved = await updateAdminPushSettings(draft);
    return { ok: true, stored: { enabled: saved.enabled, serverUrl: saved.serverUrl, webUrl: saved.webUrl ?? '' } };
  } catch (err) {
    return { ok: false, error: errorCode(err) ?? 'save' };
  }
}

/** Admin › General: switch, ntfy server and the web UI address used for the link. Saved by the central Apply button. */
export function AdminPushNotificationSection({
  value,
  onChange,
  error
}: {
  value: AdminPushDraft | null;
  onChange: (next: AdminPushDraft) => void;
  error: string | null;
}) {
  const { t } = useTranslation(['admin', 'common']);
  if (!value) return null;
  const set = (patch: Partial<AdminPushDraft>) => onChange({ ...value, ...patch });

  return (
    <div className="settings-section">
      <h3>{t('general.push.title')}</h3>
      <p className="settings-preamble">{t('general.push.desc')}</p>
      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer group">
          <input type="checkbox" className="app-toggle" checked={value.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
          <span className="text-sm text-slate-300 group-hover:text-slate-100 transition-colors">{t('general.push.toggle')}</span>
        </label>
      </div>
      <div className="settings-grid mt-4">
        <label className="settings-field">
          <span>{t('general.push.serverUrl')}</span>
          <Input value={value.serverUrl} onChange={(e) => set({ serverUrl: e.target.value })} placeholder="https://ntfy.sh" />
          <p className="settings-hint">{t('general.push.serverUrlHint')}</p>
        </label>
        <label className="settings-field">
          <span>{t('general.push.webUrl')}</span>
          <Input value={value.webUrl} onChange={(e) => set({ webUrl: e.target.value })} placeholder="https://ontheia.example.com" />
          <p className="settings-hint">{t('general.push.webUrlHint')}</p>
          {LOCAL_HOST.test(value.webUrl.trim()) && (
            <p className="settings-hint text-amber-400">{t('general.push.webUrlLocal')}</p>
          )}
        </label>
      </div>
      {error && (
        <p className="settings-hint text-red-400">
          {t(`general.push.errors.${error}`, { defaultValue: t('general.push.saveError') })}
        </p>
      )}
    </div>
  );
}

const KINDS: PushKind[] = ['approval', 'error', 'result'];

export type UserPushDraft = { topic: string; token: string; clearToken: boolean };

export function userPushDraftFrom(info: UserPushSettings): UserPushDraft {
  return { topic: info.topic ?? '', token: '', clearToken: false };
}

/** True when the draft differs from the stored settings. */
export function userPushDraftChanged(draft: UserPushDraft, info: UserPushSettings): boolean {
  return draft.topic.trim() !== (info.topic ?? '')
    || draft.token.trim() !== ''
    || draft.clearToken;
}

/** Saves the draft; returns the new stored settings or an error code. */
export async function saveUserPushDraft(draft: UserPushDraft): Promise<{ ok: true; info: UserPushSettings } | { ok: false; error: string }> {
  const payload: Parameters<typeof updateUserPushSettings>[0] = { topic: draft.topic.trim() };
  if (draft.token.trim()) payload.token = draft.token.trim();
  else if (draft.clearToken) payload.token = '';
  try {
    return { ok: true, info: await updateUserPushSettings(payload) };
  } catch (err) {
    return { ok: false, error: errorCode(err) ?? 'save' };
  }
}

/** User settings: own topic, optional token, kinds and a test message. Saved by the central Apply button. */
export function UserPushNotificationSection({
  info,
  loadError,
  draft,
  onChange,
  error
}: {
  info: UserPushSettings | null;
  loadError: boolean;
  draft: UserPushDraft | null;
  onChange: (next: UserPushDraft) => void;
  error: string | null;
}) {
  const { t } = useTranslation(['settings', 'common']);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  if (loadError) return <p className="settings-hint">{t('push.errors.load')}</p>;
  if (!info || !draft) return <p className="settings-hint">{t('common:loading')}</p>;

  const set = (patch: Partial<UserPushDraft>) => onChange({ ...draft, ...patch });
  const unsaved = userPushDraftChanged(draft, info);

  const test = async () => {
    setTesting(true);
    setMessage(null);
    try {
      const res = await sendUserPushTest();
      setMessage(res.ok
        ? { tone: 'ok', text: t('push.testSent') }
        : { tone: 'error', text: t(`push.errors.${res.error}`, { status: res.status ?? '', defaultValue: t('push.errors.save') }) });
    } catch {
      setMessage({ tone: 'error', text: t('push.errors.server_unreachable') });
    } finally {
      setTesting(false);
    }
  };

  const copyTopic = async () => {
    if (!draft.topic) return;
    if (await copyText(draft.topic)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="settings-section">
      <h3>{t('push.title')}</h3>
      <p className="settings-preamble">{t('push.desc')}</p>
      {!info.available && <p className="settings-hint text-amber-400">{t('push.unavailable')}</p>}
      {info.available && !info.webUrlSet && <p className="settings-hint">{t('push.noLink')}</p>}
      <div className="settings-grid mt-2">
        <label className="settings-field">
          <span>{t('push.topic')}</span>
          <div className="flex items-center gap-2">
            <Input value={draft.topic} onChange={(e) => set({ topic: e.target.value })} placeholder="ontheia-…" className="font-mono" />
            <button type="button" className="btn-default btn-sm shrink-0" onClick={() => void copyTopic()} disabled={!draft.topic} title={t('push.copy')} aria-label={t('push.copy')}>
              {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
          <div className="mt-1">
            <button type="button" className="btn-default btn-sm" onClick={() => set({ topic: randomTopic() })}>
              {t('push.generate')}
            </button>
          </div>
          <p className="settings-hint">{t('push.topicHint', { server: info.serverUrl })}</p>
        </label>
        <label className="settings-field">
          <span>{t('push.token')}</span>
          <Input
            type="password"
            autoComplete="off"
            value={draft.token}
            onChange={(e) => set({ token: e.target.value, clearToken: false })}
            placeholder={info.tokenSet ? t('push.tokenSet') : t('push.tokenEmpty')}
          />
          {info.tokenSet && (
            <label className="flex items-center gap-2 mt-1 text-sm text-slate-400">
              <input type="checkbox" checked={draft.clearToken} onChange={(e) => set({ clearToken: e.target.checked, token: e.target.checked ? '' : draft.token })} />
              {t('push.tokenClear')}
            </label>
          )}
          <p className="settings-hint">{t('push.tokenHint')}</p>
        </label>
      </div>
      <p className="settings-hint">{t('push.kindsPerJob')}</p>
      <p className="settings-hint">{t('push.privacy')}</p>
      {error && <p className="settings-hint text-red-400">{t(`push.errors.${error}`, { defaultValue: t('push.errors.save') })}</p>}
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <button type="button" className="btn-default" onClick={() => void test()} disabled={testing || unsaved || !info.available || !info.topic}>
          {testing ? t('common:loading') : t('push.test')}
        </button>
        {unsaved && <span className="settings-hint">{t('push.applyFirst')}</span>}
      </div>
      {message && <p className={`settings-hint ${message.tone === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>{message.text}</p>}
    </div>
  );
}

/**
 * Cron job and trigger dialogs: which kinds of inbox entries of this job send
 * a push message. A kind the job never creates is shown switched off and
 * disabled, with the reason.
 */
export function PushKindsField({
  value,
  onChange,
  creates
}: {
  value: PushKind[];
  onChange: (next: PushKind[]) => void;
  /** Which kinds of entries this job creates with its current settings. */
  creates: Record<PushKind, boolean>;
}) {
  const { t } = useTranslation(['automation']);
  const toggle = (kind: PushKind, on: boolean) =>
    onChange(KINDS.filter((k) => (k === kind ? on : value.includes(k))));

  return (
    <div className="settings-field">
      <span>{t('push.field')}</span>
      <div className="space-y-2 mt-1">
        {KINDS.map((kind) => (
          <label key={kind} className={`flex items-center gap-3 ${creates[kind] ? 'cursor-pointer' : 'opacity-50'}`}>
            <input
              type="checkbox"
              className="app-toggle"
              checked={creates[kind] && value.includes(kind)}
              disabled={!creates[kind]}
              onChange={(e) => toggle(kind, e.target.checked)}
            />
            <span className="text-sm text-slate-300">
              {t(`push.kind.${kind}`)}
              {!creates[kind] && <span className="text-xs text-muted-foreground"> — {t(`push.notCreated.${kind}`)}</span>}
            </span>
          </label>
        ))}
      </div>
      <p className="settings-hint">{t('push.fieldHint')}</p>
    </div>
  );
}
