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
import type { Pool } from 'pg';
import type { OrchestratorService } from '../orchestrator/service.js';
import { runProviderCompletion } from './provider-run.js';
import { withRls } from '../routes/utils.js';
import { pushUserNotification } from '../routes/runs-state.js';

/**
 * Names a new chat after its first answer. Until then a chat is called after
 * its first message, cut at 97 characters (buildChatTitlePreview) — which
 * for openers like "can you help me?" says nothing about the chat.
 *
 * Runs once, in the background, with the summarizer model (the rolling
 * summary's provider and model). Without one, the title stays as it is.
 * The title is written only while the chat still carries the title it was
 * created with, so a name the user gave it meanwhile always wins.
 */

const TITLE_INPUT_CHARS = 1500;
const TITLE_MAX_CHARS = 80;

const TITLE_SYSTEM_PROMPT = [
  'You name chat conversations for a sidebar list.',
  'Reply with the title only: 3 to 6 words that say what the conversation is about.',
  'Write it in the language of the conversation.',
  'No quotation marks, no full stop at the end, no prefix such as "Title:", no emoji.'
].join('\n');

/** Brings a model's reply into title shape, or null if nothing usable is left. */
export function cleanChatTitle(raw: string): string | null {
  const firstLine = raw.split('\n').map((line) => line.trim()).find((line) => line.length > 0) ?? '';
  let title = firstLine
    .replace(/^(\*\*|__|#+\s*)/, '')
    .replace(/^(title|titel|chat[- ]?titel|chat title)\s*:\s*/i, '')
    .replace(/(\*\*|__)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'„“”«»‚‘’`\s]+/, '')
    .replace(/["'„“”«»‚‘’`.:;,!\s]+$/, '')
    .trim();
  if (title.length > TITLE_MAX_CHARS) {
    const cut = title.slice(0, TITLE_MAX_CHARS);
    const space = cut.lastIndexOf(' ');
    title = (space > TITLE_MAX_CHARS / 2 ? cut.slice(0, space) : cut).trim();
  }
  return title.length > 0 ? title : null;
}

export function buildTitleRequest(question: string, answer: string): string {
  const clip = (text: string) => (text.length > TITLE_INPUT_CHARS ? `${text.slice(0, TITLE_INPUT_CHARS)} …` : text);
  return `## First message\n${clip(question.trim())}\n\n## First answer\n${clip(answer.trim())}`;
}

export type ChatTitleRequest = {
  db: Pool;
  orchestrator: OrchestratorService;
  userId: string;
  role: string;
  chatId: string;
  /** The title the chat was created with; only that one is replaced. */
  currentTitle: string;
  question: string;
  answer: string;
  providerId: string;
  modelId: string;
  logger?: { info: (obj: unknown, msg?: string) => void; warn: (obj: unknown, msg?: string) => void };
};

/** Never throws: a title is a nicety, a failure only reaches the log. */
export async function generateChatTitle(req: ChatTitleRequest): Promise<string | null> {
  try {
    const events = await runProviderCompletion(req.db, req.orchestrator, {
      provider_id: req.providerId,
      model_id: req.modelId,
      messages: [
        { role: 'system', content: TITLE_SYSTEM_PROMPT },
        { role: 'user', content: buildTitleRequest(req.question, req.answer) }
      ]
    });
    const complete = events.find((e) => e.type === 'complete' && (e as { status?: string }).status === 'success') as
      | { output?: unknown }
      | undefined;
    const title = cleanChatTitle(typeof complete?.output === 'string' ? complete.output : '');
    if (!title) {
      req.logger?.warn({ chatId: req.chatId }, 'chat_title: the model returned no usable title');
      return null;
    }
    const updated = await withRls(req.db, req.userId, req.role, (client) =>
      client.query(
        `UPDATE app.chats SET title = $3
          WHERE id = $1 AND user_id = $2 AND title = $4`,
        [req.chatId, req.userId, title, req.currentTitle]
      )
    );
    if (!updated.rowCount) return null;
    pushUserNotification(req.userId, { type: 'chat_title', chat_id: req.chatId, title });
    req.logger?.info({ chatId: req.chatId }, 'chat_title: chat named');
    return title;
  } catch (err) {
    req.logger?.warn({ err, chatId: req.chatId }, 'chat_title: naming the chat failed');
    return null;
  }
}
