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
import { StartupGate } from './startup-gate.js';

test('the startup gate reports whether it opened or the wait ran out', async () => {
  const gate = new StartupGate();
  assert.equal(gate.isOpen, false);
  assert.equal(await gate.wait(20), false);

  const waiting = gate.wait(5_000);
  gate.open();
  assert.equal(await waiting, true);
  assert.equal(gate.isOpen, true);
  assert.equal(await gate.wait(1), true);
  gate.open(); // a second open changes nothing
  assert.equal(gate.isOpen, true);
});
