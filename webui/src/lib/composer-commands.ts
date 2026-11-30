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

/**
 * Commands offered by the "/" menu of the chat composer. The menu is a
 * suggestion, never a trap: it opens for a "/" at the start of the text or
 * after whitespace, and only while the word under the caret still matches a
 * command. As soon as nothing matches it gets out of the way, so a message
 * with a path ("check /home/user/file.txt") is still sent as typed.
 */
export type ComposerCommandId = 'template' | 'optimize' | 'search' | 'copy' | 'rename' | 'new' | 'trace';

/** Modes in which the composer edits something other than the message. */
export type ComposerMode = 'search' | 'template' | 'rename';

export interface ComposerCommandMatchable {
  id: ComposerCommandId;
  /** Words the command answers to, lower case; usually its localized name
   *  plus its English id, so "/search" works in a German UI as well. */
  keywords: string[];
}

export interface ComposerCommandToken {
  /** Index of the "/". */
  start: number;
  /** Index after the last character of the "/word". */
  end: number;
  /** What was typed between the "/" and the caret, lower case. */
  query: string;
}

/**
 * The "/word" the caret is in or right behind, or null. The "/" must open the
 * text or follow whitespace; "and/or" or a URL never opens the menu.
 */
export function findCommandToken(input: string, caret: number): ComposerCommandToken | null {
  const before = input.slice(0, caret);
  const match = /(^|\s)\/(\S*)$/.exec(before);
  if (!match) return null;
  const start = caret - match[2].length - 1;
  const rest = /^\S*/.exec(input.slice(caret));
  const end = caret + (rest ? rest[0].length : 0);
  return { start, end, query: match[2].toLowerCase() };
}

/**
 * The commands to offer for the composer text and caret, with the token they
 * would replace, or null when the menu stays closed.
 */
export function matchComposerCommands<T extends ComposerCommandMatchable>(
  input: string,
  caret: number,
  commands: readonly T[]
): { token: ComposerCommandToken; matches: T[] } | null {
  const token = findCommandToken(input, caret);
  if (!token) return null;
  const matches = commands.filter((command) =>
    command.keywords.some((keyword) => keyword.startsWith(token.query))
  );
  return matches.length > 0 ? { token, matches } : null;
}

/**
 * The text without the "/word", and where the caret goes. A space the word
 * leaves behind twice ("fix  this") or at the end is dropped with it.
 */
export function removeCommandToken(
  input: string,
  token: ComposerCommandToken
): { text: string; caret: number } {
  let start = token.start;
  const after = input.slice(token.end);
  if (start > 0 && /\s/.test(input[start - 1]) && (after === '' || /^\s/.test(after))) {
    start -= 1;
  }
  return { text: input.slice(0, start) + after, caret: start };
}

/** Inserts text at a position, the caret going behind it. */
export function insertAt(input: string, at: number, insert: string): { text: string; caret: number } {
  const position = Math.max(0, Math.min(at, input.length));
  return { text: input.slice(0, position) + insert + input.slice(position), caret: position + insert.length };
}

/** Case-insensitive filter of templates by title and content. */
export function filterTemplates<T extends { title: string; content: string }>(templates: readonly T[], query: string): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...templates];
  return templates.filter(
    (template) => template.title.toLowerCase().includes(needle) || template.content.toLowerCase().includes(needle)
  );
}
