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
 * Install phase before an MCP server starts: the package or image is fetched
 * without starting the server, with a time limit of its own, so a long first
 * download neither runs into the connect timeout nor looks like a hang.
 *
 * The prepare call keeps every option of the start call (index, Python
 * version, extra packages, …) so exactly the environment the start needs lands
 * in the cache; only the server command is replaced by one that does nothing.
 * A call that cannot be taken apart safely gets no install phase and starts as
 * before: the phase is an optimisation, not a requirement.
 */
import { spawn } from 'node:child_process';
import { UVX_FLAGS_WITH_VALUES, findDockerImage } from './validator.js';

export type PrepareStep = { command: string; args: string[] };

export type PreparePlan =
  | { kind: 'package'; steps: [PrepareStep] }
  /** Pull only when `inspect` fails: the image is not there yet. */
  | { kind: 'image'; image: string; inspect: PrepareStep; pull: PrepareStep };

/** Default time limit of the install phase (15 minutes). */
export const DEFAULT_INSTALL_TIMEOUT_MS = 900_000;
export const INSTALL_ATTEMPTS = 2;
const RETRY_DELAY_MS = 5_000;
const STDERR_TAIL_CHARS = 4_000;

export const INSTALL_TIMEOUT_MS = (() => {
  const raw = Number.parseInt(process.env.MCP_INSTALL_TIMEOUT_MS ?? '', 10);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_INSTALL_TIMEOUT_MS;
})();

/** uvx: keep the options, fetch the package via --from, run `python -c pass` in it. */
function planUvx(args: string[]): PrepareStep | null {
  const kept: string[] = [];
  let from: string | undefined;
  let positional: string | undefined;
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i].trim();
    if (!token) continue;
    if (token === '--') return null;
    if (token.startsWith('-')) {
      if (token === '--from') {
        from = args[i + 1];
        i += 1;
        continue;
      }
      if (token.startsWith('--from=')) {
        from = token.slice('--from='.length);
        continue;
      }
      kept.push(args[i]);
      if (UVX_FLAGS_WITH_VALUES.has(token)) {
        if (i + 1 >= args.length) return null;
        kept.push(args[i + 1]);
        i += 1;
      }
      continue;
    }
    positional = token;
    break;
  }
  const pkg = from ?? positional;
  if (!pkg) return null;
  return { command: 'uvx', args: [...kept, '--from', pkg, 'python', '-c', 'pass'] };
}

// npx options that take a value as the next token.
const NPX_FLAGS_WITH_VALUES = new Set(['--registry', '--cache', '--prefix', '--userconfig', '-w', '--workspace']);

/** npx: keep the options, name every package with --package, run an empty node script. */
function planNpx(args: string[]): PrepareStep | null {
  const kept: string[] = [];
  const packages: string[] = [];
  let yes = false;
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i].trim();
    if (!token) continue;
    if (token === '--') break;
    if (token.startsWith('-')) {
      // --no / --no-install: the package must already be installed; -c runs a shell string.
      if (token === '--no' || token === '--no-install' || token === '-c' || token === '--call' || token.startsWith('--call=')) {
        return null;
      }
      if (token === '-p' || token === '--package') {
        if (i + 1 >= args.length) return null;
        packages.push(args[i + 1]);
        i += 1;
        continue;
      }
      if (token.startsWith('--package=')) {
        packages.push(token.slice('--package='.length));
        continue;
      }
      if (token === '-y' || token === '--yes') yes = true;
      kept.push(args[i]);
      if (NPX_FLAGS_WITH_VALUES.has(token)) {
        if (i + 1 >= args.length) return null;
        kept.push(args[i + 1]);
        i += 1;
      }
      continue;
    }
    // With --package given, the first positional is the command; else it is the package.
    if (packages.length === 0) packages.push(token);
    break;
  }
  if (packages.length === 0) return null;
  return {
    command: 'npx',
    args: [...(yes ? [] : ['--yes']), ...kept, ...packages.flatMap((p) => ['--package', p]), 'node', '-e', 'process.exit(0)']
  };
}

function pullsByItself(args: string[]): boolean {
  return args.some((arg, i) => arg === '--pull=always' || (arg === '--pull' && args[i + 1] === 'always'));
}

/** What the install phase runs for a server, or null when it has none. */
export function buildPreparePlan(command: string | undefined, args: unknown[] | undefined): PreparePlan | null {
  const list = Array.isArray(args) ? args.map((a) => String(a)) : [];
  if (command === 'uvx') {
    const step = planUvx(list);
    return step ? { kind: 'package', steps: [step] } : null;
  }
  if (command === 'npx') {
    const step = planNpx(list);
    return step ? { kind: 'package', steps: [step] } : null;
  }
  if (command === 'docker' && list.includes('run') && !pullsByItself(list)) {
    const image = findDockerImage(list);
    if (!image) return null;
    return {
      kind: 'image',
      image,
      inspect: { command: 'docker', args: ['image', 'inspect', image] },
      pull: { command: 'docker', args: ['pull', image] }
    };
  }
  return null;
}

export type StepResult = { ok: boolean; stderrTail: string; timedOut: boolean };

/**
 * Runs one step without a shell. On timeout the whole process group is
 * killed, so no uv or npm child is left behind.
 */
export function runStep(step: PrepareStep, env: NodeJS.ProcessEnv, timeoutMs: number): Promise<StepResult> {
  return new Promise((resolve) => {
    let tail = '';
    let timedOut = false;
    let settled = false;
    const child = spawn(step.command, step.args, { env, stdio: ['ignore', 'ignore', 'pipe'], detached: true });
    const keep = (chunk: Buffer) => {
      tail = (tail + chunk.toString('utf8')).slice(-STDERR_TAIL_CHARS);
    };
    child.stderr?.on('data', keep);
    const killGroup = () => {
      try {
        if (child.pid) process.kill(-child.pid, 'SIGKILL');
      } catch {
        child.kill('SIGKILL');
      }
    };
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, timeoutMs);
    const finish = (ok: boolean, extra?: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok, stderrTail: extra ? `${tail}${tail ? '\n' : ''}${extra}` : tail, timedOut });
    };
    child.on('error', (err) => finish(false, err.message));
    child.on('close', (code) => {
      if (timedOut) finish(false, `Timed out after ${Math.round(timeoutMs / 1000)} s.`);
      else finish(code === 0);
    });
  });
}

export type PrepareResult = { ok: true; skipped: boolean } | { ok: false; error: string };

/**
 * Runs a plan with up to INSTALL_ATTEMPTS attempts. An image that is already
 * there is not pulled again (`skipped`).
 */
export async function runPreparePlan(
  plan: PreparePlan,
  env: NodeJS.ProcessEnv,
  options: { timeoutMs?: number; attempts?: number; retryDelayMs?: number; run?: typeof runStep } = {}
): Promise<PrepareResult> {
  const run = options.run ?? runStep;
  const timeoutMs = options.timeoutMs ?? INSTALL_TIMEOUT_MS;
  const attempts = options.attempts ?? INSTALL_ATTEMPTS;
  const retryDelayMs = options.retryDelayMs ?? RETRY_DELAY_MS;
  if (plan.kind === 'image') {
    const present = await run(plan.inspect, env, 60_000);
    if (present.ok) return { ok: true, skipped: true };
  }
  const step = plan.kind === 'image' ? plan.pull : plan.steps[0];
  let last: StepResult | null = null;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    last = await run(step, env, timeoutMs);
    if (last.ok) return { ok: true, skipped: false };
    if (last.timedOut) break;
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
  }
  return { ok: false, error: last?.stderrTail.trim() || 'Installation failed without output.' };
}
