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
import { Fragment, useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertCircle, FolderOpen, Loader2, MessageSquare, Search } from 'lucide-react';
import { CHAT_SEARCH_MIN_CHARS as SEARCH_MIN_CHARS, searchChats, type ChatSearchChat, type ChatSearchResult } from '../lib/api';
import { localizeError } from '../lib/error-utils';

const PAGE_SIZE = 20;
const MARK_START = '';
const MARK_END = '';

/** Renders a snippet as text, with the matched words in <mark>. The host only
 *  marks positions; nothing from a message is ever inserted as HTML. */
function Snippet({ text }: { text: string }) {
  const parts: Array<{ text: string; marked: boolean }> = [];
  let rest = text;
  while (rest.length > 0) {
    const start = rest.indexOf(MARK_START);
    if (start === -1) { parts.push({ text: rest, marked: false }); break; }
    if (start > 0) parts.push({ text: rest.slice(0, start), marked: false });
    const end = rest.indexOf(MARK_END, start + 1);
    if (end === -1) { parts.push({ text: rest.slice(start + 1), marked: false }); break; }
    parts.push({ text: rest.slice(start + 1, end), marked: true });
    rest = rest.slice(end + 1);
  }
  return (
    <>
      {parts.map((part, i) =>
        part.marked ? <mark key={i} className="chat-search-mark">{part.text}</mark> : <Fragment key={i}>{part.text}</Fragment>
      )}
    </>
  );
}

export function SearchView() {
  const { t, i18n } = useTranslation(['search', 'errors']);
  const [params] = useSearchParams();
  const query = (params.get('q') ?? '').trim();
  const [result, setResult] = useState<ChatSearchResult | null>(null);
  const [chats, setChats] = useState<ChatSearchChat[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The host refused the term itself (only punctuation, or too short): a hint, not an error.
  const [refused, setRefused] = useState(false);

  const load = useCallback(async (term: string) => {
    setRefused(false);
    if (term.length < SEARCH_MIN_CHARS) {
      setResult(null);
      setChats([]);
      return;
    }
    setLoading(true);
    try {
      const res = await searchChats(term, 0, PAGE_SIZE);
      setResult(res);
      setChats(res.chats);
      setError(null);
    } catch (err) {
      const code = (err as { details?: { error?: unknown } } | null)?.details?.error;
      if (code === 'query_no_words' || code === 'query_too_short') {
        setResult(null);
        setChats([]);
        setError(null);
        setRefused(true);
      } else {
        setError(localizeError(err, t, 'search:loadError'));
      }
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { void load(query); }, [query, load]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const res = await searchChats(query, chats.length, PAGE_SIZE);
      setChats((prev) => {
        const seen = new Set(prev.map((chat) => chat.chat_id));
        return [...prev, ...res.chats.filter((chat) => !seen.has(chat.chat_id))];
      });
    } catch (err) {
      setError(localizeError(err, t, 'search:loadError'));
    } finally {
      setLoadingMore(false);
    }
  };

  const formatDate = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleDateString(i18n.language?.startsWith('de') ? 'de-DE' : 'en-US', {
          day: '2-digit', month: '2-digit', year: 'numeric'
        })
      : '';

  const totalChats = result?.total_chats ?? 0;

  return (
    <section className="chat-search-view">
      <header className="chat-search-header">
        <h1>
          <Search className="h-5 w-5" aria-hidden="true" />
          {query ? t('heading', { query }) : t('headingEmpty')}
        </h1>
        {result && totalChats > 0 && (
          <p className="chat-search-count">{t('count', { hits: result.total_hits, count: totalChats })}</p>
        )}
      </header>

      {(query.length < SEARCH_MIN_CHARS || refused) && (
        <p className="settings-hint">{t(refused && query.length >= SEARCH_MIN_CHARS ? 'noWords' : 'tooShort', { min: SEARCH_MIN_CHARS })}</p>
      )}
      {loading && (
        <p className="settings-hint flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {t('loading')}
        </p>
      )}
      {error && (
        <div className="p-4 bg-red-500/10 text-red-400 rounded-md flex items-center gap-2 border border-red-500/20 mb-4">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          {error}
        </div>
      )}
      {!loading && !error && result && totalChats === 0 && (
        <div className="admin-card text-center py-12">
          <Search className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" aria-hidden="true" />
          <p className="text-muted-foreground">{t('empty')}</p>
          <p className="text-xs text-muted-foreground mt-2">{t('emptyHint')}</p>
        </div>
      )}

      {!loading && chats.length > 0 && (
        <div className="grid gap-3">
          {chats.map((chat) => {
            const more = Math.max(0, chat.hit_count - chat.hits.length);
            return (
              <article key={chat.chat_id} className="admin-card chat-search-result">
                <div className="chat-search-result-head">
                  <Link to={`/chat/${chat.chat_id}`} className="chat-search-title">
                    <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{chat.title || t('untitled')}</span>
                  </Link>
                  <span className="chat-search-meta">
                    {chat.project_name && (
                      <>
                        <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {chat.project_name}
                        {' · '}
                      </>
                    )}
                    {formatDate(chat.last_message_at)}
                  </span>
                </div>
                {chat.hits.length === 0 && chat.title_match && (
                  <p className="chat-search-hit-empty">{t('titleOnly')}</p>
                )}
                <ul className="chat-search-hits">
                  {chat.hits.map((hit) => (
                    <li key={hit.message_id}>
                      <Link
                        to={`/chat/${chat.chat_id}?m=${encodeURIComponent(hit.message_id)}`}
                        className="chat-search-hit"
                      >
                        <span className="chat-search-role">{t(hit.role === 'agent' ? 'roleAgent' : 'roleUser')}</span>
                        <span className="chat-search-snippet"><Snippet text={hit.snippet} /></span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {more > 0 && (
                  <Link to={`/chat/${chat.chat_id}`} className="chat-search-more">
                    {t('moreInChat', { count: more })}
                  </Link>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!loading && chats.length < totalChats && (
        <div className="mt-4 text-center">
          <button type="button" className="btn-default btn-sm" onClick={() => void handleLoadMore()} disabled={loadingMore}>
            {loadingMore && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {t('loadMore', { shown: chats.length, total: totalChats })}
          </button>
        </div>
      )}
    </section>
  );
}
