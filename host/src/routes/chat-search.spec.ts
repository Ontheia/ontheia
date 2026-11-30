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
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrefixTsQuery, searchTermProblem, cleanSnippet, SNIPPET_MARK_START as S, SNIPPET_MARK_END as E } from './chat-search.js';

test('buildPrefixTsQuery: every word becomes a prefix term joined with AND', () => {
  assert.equal(buildPrefixTsQuery('Rechnung'), 'rechnung:*');
  assert.equal(buildPrefixTsQuery('  Rechnung Caseking '), 'rechnung:* & caseking:*');
  assert.equal(buildPrefixTsQuery('Größe Übersicht'), 'größe:* & übersicht:*');
});

test('buildPrefixTsQuery: operators and punctuation only separate words', () => {
  assert.equal(buildPrefixTsQuery("e-mail & !foo | (bar):* <-> 'x'"), 'mail:* & foo:* & bar:*');
  assert.equal(buildPrefixTsQuery('rechnung rechnung'), 'rechnung:*');
});

test('buildPrefixTsQuery: too short or nothing searchable gives null', () => {
  assert.equal(buildPrefixTsQuery('ab'), null);
  assert.equal(buildPrefixTsQuery('   a  '), null);
  assert.equal(buildPrefixTsQuery('&&& |||'), null);
  assert.equal(buildPrefixTsQuery(''), null);
});

test('buildPrefixTsQuery: caps the number of words', () => {
  const input = Array.from({ length: 15 }, (_, i) => `wort${i}`).join(' ');
  assert.equal(buildPrefixTsQuery(input)?.split(' & ').length, 10);
});

test('cleanSnippet: markdown noise goes, marks and words stay', () => {
  const fence = '`'.repeat(3);
  assert.equal(cleanSnippet('## **Exakte ' + S + 'Rechnung' + E + '**\n\n' + fence + '\nFrage'), 'Exakte ' + S + 'Rechnung' + E + ' Frage');
  assert.equal(cleanSnippet('| Dublette | ✓ keine | --- | ' + S + 'Rechnungsnummer' + E + ' |'), 'Dublette ✓ keine ' + S + 'Rechnungsnummer' + E);
  assert.equal(cleanSnippet('file_name bleibt'), 'file_name bleibt');
});

test('buildPrefixTsQuery: single letters only count when nothing longer is left', () => {
  assert.equal(buildPrefixTsQuery('e-mail'), 'mail:*');
  assert.equal(buildPrefixTsQuery('a b c'), 'a:* & b:* & c:*');
});

test('searchTermProblem: names why an input cannot be searched', () => {
  assert.equal(searchTermProblem('ab'), 'query_too_short');
  assert.equal(searchTermProblem(`'";--`), 'query_no_words');
  assert.equal(searchTermProblem('rechnung'), null);
});
