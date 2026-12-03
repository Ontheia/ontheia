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
import { buildPreparePlan, runPreparePlan, runStep, type PrepareStep, type StepResult } from './install.js';

const stepOf = (command: string, args: string[]) => {
  const plan = buildPreparePlan(command, args);
  assert.ok(plan && plan.kind === 'package');
  return plan.steps[0];
};

test('uvx keeps its options and fetches the package via --from', () => {
  assert.deepEqual(stepOf('uvx', ['--with', 'mcp<2', 'postgres-mcp', '--access-mode=restricted']), {
    command: 'uvx',
    args: ['--with', 'mcp<2', '--from', 'postgres-mcp', 'python', '-c', 'pass']
  });
  assert.deepEqual(stepOf('uvx', ['--from', './server', 'example-server', 'run']).args, ['--from', './server', 'python', '-c', 'pass']);
  assert.deepEqual(stepOf('uvx', ['--python', '3.13', 'mcp-server-time@2025.9.25']).args, [
    '--python', '3.13', '--from', 'mcp-server-time@2025.9.25', 'python', '-c', 'pass'
  ]);
  assert.deepEqual(stepOf('uvx', ['--from=pkg==1.0', 'cmd']).args, ['--from', 'pkg==1.0', 'python', '-c', 'pass']);
});

test('npx names every package with --package and runs an empty script', () => {
  assert.deepEqual(stepOf('npx', ['-y', '@playwright/mcp@1.2.3', '--headless']), {
    command: 'npx',
    args: ['-y', '--package', '@playwright/mcp@1.2.3', 'node', '-e', 'process.exit(0)']
  });
  assert.deepEqual(stepOf('npx', ['-y', '--package', 'a', '-p', 'b', 'cmd', '--flag']).args, [
    '-y', '--package', 'a', '--package', 'b', 'node', '-e', 'process.exit(0)'
  ]);
  // Without -y the prompt would block; --yes is added.
  assert.deepEqual(stepOf('npx', ['markdown2pdf-mcp']).args, ['--yes', '--package', 'markdown2pdf-mcp', 'node', '-e', 'process.exit(0)']);
});

test('calls that cannot be taken apart safely get no install phase', () => {
  assert.equal(buildPreparePlan('npx', ['--no-install', 'pkg']), null);
  assert.equal(buildPreparePlan('npx', ['-c', 'pkg run']), null);
  assert.equal(buildPreparePlan('npx', []), null);
  assert.equal(buildPreparePlan('uvx', ['--python']), null);
  assert.equal(buildPreparePlan('python3', ['server.py']), null);
  assert.equal(buildPreparePlan('bunx', ['pkg']), null);
  assert.equal(buildPreparePlan(undefined, undefined), null);
});

test('docker run pulls a missing image, unless docker pulls by itself', () => {
  const plan = buildPreparePlan('docker', ['run', '-i', '--rm', '--shm-size', '512m', '-e', 'HOME=/tmp', 'mcr.microsoft.com/playwright/mcp:v0.0.86', '--isolated']);
  assert.ok(plan && plan.kind === 'image');
  assert.equal(plan.image, 'mcr.microsoft.com/playwright/mcp:v0.0.86');
  assert.deepEqual(plan.pull.args, ['pull', 'mcr.microsoft.com/playwright/mcp:v0.0.86']);
  assert.equal(buildPreparePlan('docker', ['run', '-i', '--pull=always', 'img']), null);
  assert.equal(buildPreparePlan('docker', ['run', '-i', '--pull', 'always', 'img']), null);
  assert.equal(buildPreparePlan('docker', ['exec', '-i', 'box', 'cmd']), null);
});

const fakeRun = (results: StepResult[]) => {
  const calls: PrepareStep[] = [];
  const run = async (step: PrepareStep) => {
    calls.push(step);
    return results.shift() ?? { ok: true, stderrTail: '', timedOut: false };
  };
  return { calls, run: run as unknown as typeof runStep };
};

test('runPreparePlan retries once and reports the stderr of the last attempt', async () => {
  const plan = buildPreparePlan('uvx', ['pkg'])!;
  const fail = (msg: string): StepResult => ({ ok: false, stderrTail: msg, timedOut: false });
  const { calls, run } = fakeRun([fail('first'), fail('second')]);
  const result = await runPreparePlan(plan, {}, { run, retryDelayMs: 0 });
  assert.equal(calls.length, 2);
  assert.deepEqual(result, { ok: false, error: 'second' });
});

test('runPreparePlan does not retry after a timeout', async () => {
  const plan = buildPreparePlan('uvx', ['pkg'])!;
  const { calls, run } = fakeRun([{ ok: false, stderrTail: 'Timed out', timedOut: true }]);
  const result = await runPreparePlan(plan, {}, { run, retryDelayMs: 0 });
  assert.equal(calls.length, 1);
  assert.equal(result.ok, false);
});

test('runPreparePlan skips the pull when the image is there', async () => {
  const plan = buildPreparePlan('docker', ['run', '-i', 'img:1'])!;
  const present = fakeRun([{ ok: true, stderrTail: '', timedOut: false }]);
  assert.deepEqual(await runPreparePlan(plan, {}, { run: present.run }), { ok: true, skipped: true });
  assert.equal(present.calls.length, 1);
  const missing = fakeRun([{ ok: false, stderrTail: 'No such image', timedOut: false }]);
  assert.deepEqual(await runPreparePlan(plan, {}, { run: missing.run }), { ok: true, skipped: false });
  assert.deepEqual(missing.calls.map((c) => c.args[0]), ['image', 'pull']);
});

test('runStep kills the process group on timeout', async () => {
  const result = await runStep({ command: 'sh', args: ['-c', 'sleep 5 & sleep 5'] }, process.env, 200);
  assert.equal(result.ok, false);
  assert.equal(result.timedOut, true);
  const ok = await runStep({ command: 'sh', args: ['-c', 'echo warn >&2'] }, process.env, 5000);
  assert.deepEqual(ok, { ok: true, stderrTail: 'warn\n', timedOut: false });
});
