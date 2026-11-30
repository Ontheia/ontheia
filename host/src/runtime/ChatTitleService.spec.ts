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
import { buildTitleRequest, cleanChatTitle } from './ChatTitleService.js';

test('cleanChatTitle: strips quotes, prefixes, emphasis and the closing full stop', () => {
  assert.equal(cleanChatTitle('„Paperless-Workflow für Rechnungen“'), 'Paperless-Workflow für Rechnungen');
  assert.equal(cleanChatTitle('Title: "Battery storage sizing".'), 'Battery storage sizing');
  assert.equal(cleanChatTitle('**Titel:** Steuerunterlagen 2026'), 'Steuerunterlagen 2026');
  assert.equal(cleanChatTitle('# PV-Anlage planen'), 'PV-Anlage planen');
});

test('cleanChatTitle: keeps only the first non-empty line', () => {
  assert.equal(cleanChatTitle('\n\nHeizung entlüften\nWeil es um die Heizung geht.'), 'Heizung entlüften');
});

test('cleanChatTitle: cuts an overlong title at a word boundary', () => {
  const title = cleanChatTitle('Ein sehr langer Titel '.repeat(10));
  assert.ok(title !== null && title.length <= 80);
  assert.ok(!title!.endsWith(' '));
  assert.match(title!, /Titel$|langer$|sehr$|Ein$/);
});

test('cleanChatTitle: nothing usable gives null', () => {
  assert.equal(cleanChatTitle(''), null);
  assert.equal(cleanChatTitle('  \n "" \n'), null);
  assert.equal(cleanChatTitle('Titel: .'), null);
});

test('buildTitleRequest: clips long input on both sides', () => {
  const request = buildTitleRequest('a'.repeat(3000), 'b'.repeat(3000));
  assert.ok(request.includes('## First message'));
  assert.ok(request.includes('## First answer'));
  assert.ok(request.length < 3200);
});
