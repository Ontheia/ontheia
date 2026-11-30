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
import type { PoolClient } from 'pg';
import { toIsoString } from './utils.js';

/**
 * Full-text search across the signed-in user's chats: what the user and the
 * agents wrote, and the chat titles. Tool and system messages are left out —
 * they hold payloads, not the conversation people remember.
 *
 * It uses the GIN index on to_tsvector('simple', content) from V19; the
 * expression below has to stay exactly that for the index to apply. 'simple'
 * does no stemming, which keeps German and English alike; every word matches
 * as a prefix instead, so "rechnung" also finds "Rechnungsnummer".
 */

export const CHAT_SEARCH_MIN_CHARS = 3;
export const CHAT_SEARCH_PAGE = 20;
export const CHAT_SEARCH_MAX_PAGE = 50;
export const CHAT_SEARCH_HITS_PER_CHAT = 3;

/** Marks around a matched word in a snippet. Private-use characters, so they
 *  never clash with text and the web UI builds the highlight itself instead of
 *  rendering markup from the database. */
export const SNIPPET_MARK_START = '';
export const SNIPPET_MARK_END = '';

/**
 * Turns what the user typed into a tsquery: every run of letters or digits
 * becomes a prefix term, all joined with AND. Everything else — tsquery
 * operators, quotes, punctuation — only separates words, so no input can
 * produce a syntax error or smuggle in an operator. Returns null when the
 * input is too short to search.
 */
export function buildPrefixTsQuery(input: string): string | null {
  return searchTermProblem(input) ? null : prefixTerms(input).map((word) => `${word}:*`).join(' & ');
}

/** The words that become prefix terms. A single letter (the "e" of "e-mail")
 *  matches nearly everything as a prefix, so it is dropped as long as a longer
 *  word is left to search for. */
function prefixTerms(input: string): string[] {
  const words = input.trim().toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const unique = [...new Set(words)];
  const longer = unique.filter((word) => word.length >= 2);
  return (longer.length > 0 ? longer : unique).slice(0, 10);
}

/** Why an input cannot be searched, or null when it can. */
export function searchTermProblem(input: string): 'query_too_short' | 'query_no_words' | null {
  if (input.trim().length < CHAT_SEARCH_MIN_CHARS) return 'query_too_short';
  if (prefixTerms(input).length === 0) return 'query_no_words';
  return null;
}

/** Flattens a snippet to one line of plain text: markdown emphasis, code
 *  fences, headings, quotes and table pipes would only be noise in a list. */
export function cleanSnippet(snippet: string): string {
  return snippet
    .replace(/`+/g, ' ')
    .replace(/\*\*|__/g, '')
    .replace(/[*|>#]+/g, ' ')
    .replace(/-{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export type ChatSearchHit = {
  message_id: string;
  role: 'user' | 'agent';
  created_at: string | null;
  snippet: string;
};

export type ChatSearchChat = {
  chat_id: string;
  title: string;
  project_id: string | null;
  project_name: string | null;
  last_message_at: string | null;
  title_match: boolean;
  hit_count: number;
  hits: ChatSearchHit[];
};

export type ChatSearchResult = {
  query: string;
  total_chats: number;
  total_hits: number;
  offset: number;
  chats: ChatSearchChat[];
};

const HEADLINE_OPTIONS = [
  `StartSel=${SNIPPET_MARK_START}`,
  `StopSel=${SNIPPET_MARK_END}`,
  'MaxWords=28',
  'MinWords=10',
  'MaxFragments=1',
  'ShortWord=2'
].join(', ');

/** Runs the search on a client already scoped to the user (withRls). */
export async function searchChats(
  client: PoolClient,
  userId: string,
  input: string,
  offset: number,
  limit: number
): Promise<ChatSearchResult | null> {
  const tsquery = buildPrefixTsQuery(input);
  if (!tsquery) return null;

  const page = await client.query(
    `WITH q AS (SELECT to_tsquery('simple', $1) AS query),
     hits AS (
       SELECT m.chat_id, m.created_at,
              ts_rank(to_tsvector('simple', m.content), q.query) AS rank
         FROM q, app.chat_messages m
         JOIN app.chats c ON c.id = m.chat_id
        WHERE c.user_id = $2
          AND m.deleted_at IS NULL
          AND m.role IN ('user', 'agent')
          AND to_tsvector('simple', m.content) @@ q.query
     ),
     per_chat AS (
       SELECT chat_id, count(*)::int AS hit_count, max(rank) AS best_rank, max(created_at) AS last_hit
         FROM hits GROUP BY chat_id
     ),
     matched AS (
       SELECT c.id, c.title, c.project_id, c.last_message_at, c.updated_at,
              (to_tsvector('simple', coalesce(c.title, '')) @@ q.query) AS title_match,
              coalesce(pc.hit_count, 0) AS hit_count,
              coalesce(pc.best_rank, 0) AS best_rank,
              pc.last_hit
         FROM q, app.chats c
         LEFT JOIN per_chat pc ON pc.chat_id = c.id
        WHERE c.user_id = $2
          AND (pc.chat_id IS NOT NULL OR to_tsvector('simple', coalesce(c.title, '')) @@ q.query)
     )
     SELECT mt.id, mt.title, mt.project_id::text AS project_id, p.name AS project_name,
            mt.last_message_at, mt.title_match, mt.hit_count,
            count(*) OVER ()::int AS total_chats,
            (SELECT count(*) FROM hits)::int AS total_hits
       FROM matched mt
       LEFT JOIN app.projects p ON p.id = mt.project_id
      ORDER BY (CASE WHEN mt.title_match THEN 1 ELSE 0 END) + mt.best_rank DESC,
               coalesce(mt.last_hit, mt.last_message_at, mt.updated_at) DESC NULLS LAST
      LIMIT $3 OFFSET $4`,
    [tsquery, userId, limit, offset]
  );

  const chatIds = page.rows.map((row) => String(row.id));
  const hitsByChat = new Map<string, ChatSearchHit[]>();
  if (chatIds.length > 0) {
    // The snippet is built only for the hits shown, not for every match.
    const hits = await client.query(
      `WITH q AS (SELECT to_tsquery('simple', $1) AS query)
       SELECT x.id, x.chat_id, x.role, x.created_at,
              ts_headline('simple', x.content, q.query, $3) AS snippet
         FROM q, (
           SELECT m.id::text AS id, m.chat_id, m.role, m.created_at, m.content,
                  row_number() OVER (
                    PARTITION BY m.chat_id
                    ORDER BY ts_rank(to_tsvector('simple', m.content), q.query) DESC, m.created_at DESC
                  ) AS rn
             FROM q, app.chat_messages m
            WHERE m.chat_id = ANY($2::text[])
              AND m.deleted_at IS NULL
              AND m.role IN ('user', 'agent')
              AND to_tsvector('simple', m.content) @@ q.query
         ) x
        WHERE x.rn <= $4
        ORDER BY x.chat_id, x.rn`,
      [tsquery, chatIds, HEADLINE_OPTIONS, CHAT_SEARCH_HITS_PER_CHAT]
    );
    for (const row of hits.rows) {
      const list = hitsByChat.get(row.chat_id) ?? [];
      list.push({
        message_id: row.id,
        role: row.role === 'agent' ? 'agent' : 'user',
        created_at: toIsoString(row.created_at) ?? null,
        snippet: cleanSnippet(String(row.snippet ?? ''))
      });
      hitsByChat.set(row.chat_id, list);
    }
  }

  const first = page.rows[0];
  return {
    query: input.trim(),
    total_chats: first ? Number(first.total_chats) : 0,
    total_hits: first ? Number(first.total_hits) : 0,
    offset,
    chats: page.rows.map((row) => ({
      chat_id: String(row.id),
      title: row.title || '',
      project_id: row.project_id ?? null,
      project_name: row.project_name ?? null,
      last_message_at: toIsoString(row.last_message_at) ?? null,
      title_match: Boolean(row.title_match),
      hit_count: Number(row.hit_count) || 0,
      hits: hitsByChat.get(String(row.id)) ?? []
    }))
  };
}
