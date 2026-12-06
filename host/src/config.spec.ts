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
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_HARDENING, allowlistStamp, loadHardeningConfig, readAllowlist } from './config.js';
import { buildPreview } from './orchestrator/preview.js';

test('the allowlist stamp follows the .local file as well as the main file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'allowlist-'));
  try {
    const main = join(dir, 'allowlist.packages.npm');
    const local = `${main}.local`;
    writeFileSync(main, 'pkg-a\n');
    // The main file is newer than the local one throughout: a maximum of the
    // two times would not notice the local file coming or going.
    utimesSync(main, new Date(2_000_000_000_000), new Date(2_000_000_000_000));

    const initial = allowlistStamp(main);
    assert.equal(initial.mainMissing, false);
    assert.equal(allowlistStamp(main).stamp, initial.stamp);

    writeFileSync(local, 'pkg-b\n');
    utimesSync(local, new Date(1_000_000_000_000), new Date(1_000_000_000_000));
    const added = allowlistStamp(main);
    assert.notEqual(added.stamp, initial.stamp);
    assert.deepEqual(readAllowlist(main), ['pkg-a', 'pkg-b']);

    utimesSync(local, new Date(1_000_000_001_000), new Date(1_000_000_001_000));
    const edited = allowlistStamp(main);
    assert.notEqual(edited.stamp, added.stamp);

    rmSync(local);
    assert.equal(allowlistStamp(main).stamp, initial.stamp);
    assert.deepEqual(readAllowlist(main), ['pkg-a']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a missing main allowlist is reported as such', () => {
  assert.equal(allowlistStamp(join(tmpdir(), 'no-such-allowlist-file')).mainMissing, true);
});

test('without a hardening file the built-in defaults apply', () => {
  const hardening = loadHardeningConfig(join(tmpdir(), 'no-such-hardening-file.json'));
  assert.deepEqual(hardening, DEFAULT_HARDENING);

  const preview = buildPreview('demo', { command: 'docker', args: ['run', '--rm', '-i', 'example/mcp'] }, hardening);
  const args = preview.args ?? [];
  for (const flag of ['--read-only', '--tmpfs', '--cpus', '--memory', '--pids-limit', '--security-opt', '--cap-drop']) {
    assert.ok(args.includes(flag), `${flag} missing in ${args.join(' ')}`);
  }
  assert.ok(!args.includes('--network'), 'the defaults must not pick a network');
});

test('a hardening file overrides the defaults key by key', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hardening-'));
  try {
    const file = join(dir, 'orchestrator.hardening.json');
    writeFileSync(file, JSON.stringify({ defaults: { resources: { memory: '1g' }, network: { name: 'demo-net' } } }));
    const hardening = loadHardeningConfig(file);
    assert.deepEqual(hardening.defaults.resources, { memory: '1g' });
    assert.equal(hardening.defaults.network?.name, 'demo-net');
    assert.equal(hardening.defaults.readOnlyRootFilesystem, true);
    assert.deepEqual(hardening.defaults.capabilities, { drop: ['ALL'] });

    writeFileSync(file, '{ not json');
    assert.deepEqual(loadHardeningConfig(file), DEFAULT_HARDENING);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('own docker options add to the hardening instead of replacing it', () => {
  const args = [
    'run', '--rm', '-i',
    '--tmpfs', '/home/node:rw,mode=1777',
    '--cap-drop', 'NET_RAW',
    'example/mcp'
  ];
  const preview = buildPreview('demo', { command: 'docker', args }, DEFAULT_HARDENING);
  const out = preview.args ?? [];
  const values = (flag: string) => out.flatMap((token, i) => (token === flag ? [out[i + 1]] : []));
  assert.deepEqual(values('--tmpfs').sort(), ['/home/node:rw,mode=1777', '/tmp:rw,nosuid,nodev,size=64m']);
  assert.deepEqual(values('--cap-drop').sort(), ['ALL', 'NET_RAW']);

  // A server that mounts /tmp itself keeps its own mount, without a second one.
  const own = buildPreview('demo', { command: 'docker', args: ['run', '-i', '--tmpfs=/tmp:rw', 'example/mcp'] }, DEFAULT_HARDENING);
  assert.equal((own.args ?? []).filter((token) => token === '--tmpfs').length, 0);
  assert.ok((own.args ?? []).includes('--tmpfs=/tmp:rw'));
});
