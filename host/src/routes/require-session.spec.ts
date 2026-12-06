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
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// requireSession only sets the status code and returns null; it does not end
// the request. A handler that ignores the result goes on and answers with the
// data under a 401. Four admin routes did exactly that (fixed in 0.12.3).
test('every requireSession result is checked before the handler goes on', () => {
  const srcDir = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..', 'src');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) files.push(full);
    }
  };
  walk(srcDir);
  const problems: string[] = [];
  for (const file of files) {
    const lines = readFileSync(file, 'utf-8').split('\n');
    lines.forEach((line, i) => {
      if (!line.includes('await requireSession(')) return;
      const assigned = /(?:const|let)\s+(\w+)\s*=\s*await requireSession\(/.exec(line);
      if (!assigned) {
        problems.push(`${file}:${i + 1} result not assigned`);
        return;
      }
      const next = lines.slice(i + 1, i + 5).join(' ');
      if (!new RegExp(`if\\s*\\(\\s*!\\s*${assigned[1]}\\s*\\)`).test(next)) {
        problems.push(`${file}:${i + 1} result not checked`);
      }
    });
  }
  assert.ok(files.length > 20, 'source files not found');
  assert.deepEqual(problems, []);
});
