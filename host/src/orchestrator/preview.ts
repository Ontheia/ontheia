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
import { HardeningConfig } from '../config.js';
import { SupportedCommand } from './validator.js';

export type PreviewResult = {
  command?: string;
  args?: string[];
  url?: string;
  env: Record<string, string>;
  missingSecrets?: string[];
};

/** Values of a docker option in both spellings: `--opt value` and `--opt=value`. */
function optionValues(args: string[], option: string): string[] {
  const values: string[] = [];
  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === option && i + 1 < args.length) values.push(args[i + 1]);
    else if (token.startsWith(`${option}=`)) values.push(token.slice(option.length + 1));
  }
  return values;
}

export function buildPreview(
  name: string,
  spec: Record<string, any>,
  hardening: HardeningConfig | null
): PreviewResult {
  const env = spec.env && typeof spec.env === 'object' ? spec.env : {};

  if (spec.url) {
    return {
      url: spec.url,
      env
    };
  }

  const command = spec.command as SupportedCommand;
  const args = Array.isArray(spec.args) ? spec.args.map((value: unknown) => String(value)) : [];

  if (command !== 'docker') {
    return { command, args, env };
  }

  const isRun = args.includes('run');
  if (!isRun) {
    // For docker exec or other subcommands, don't inject hardening flags
    return { command, args, env };
  }

  const finalArgs = [...args];

  if (hardening?.defaults?.readOnlyRootFilesystem !== false && !finalArgs.includes('--read-only')) {
    finalArgs.splice(2, 0, '--read-only');
  }

  // Per path: a server's own --tmpfs for another directory (e.g. a writable
  // home) must not drop the size limit and nosuid/nodev on /tmp.
  if (hardening?.defaults?.tmpfs) {
    const mounted = new Set(optionValues(finalArgs, '--tmpfs').map((value) => value.split(':')[0]));
    for (const [mount, options] of Object.entries(hardening.defaults.tmpfs)) {
      if (!mounted.has(mount)) {
        finalArgs.splice(2, 0, '--tmpfs', `${mount}:${options}`);
      }
    }
  }

  if (hardening?.defaults?.resources?.cpus && !finalArgs.includes('--cpus')) {
    finalArgs.splice(2, 0, '--cpus', String(hardening.defaults.resources.cpus));
  }

  if (hardening?.defaults?.resources?.memory && !finalArgs.includes('--memory')) {
    finalArgs.splice(2, 0, '--memory', hardening.defaults.resources.memory);
  }

  if (hardening?.defaults?.resources?.pids && !finalArgs.includes('--pids-limit')) {
    finalArgs.splice(2, 0, '--pids-limit', String(hardening.defaults.resources.pids));
  }

  // Security options and dropped capabilities are added one by one: a
  // server's own `--cap-drop NET_RAW` used to replace `--cap-drop ALL`.
  if (hardening?.defaults?.securityOptions) {
    const present = new Set(optionValues(finalArgs, '--security-opt'));
    for (const option of hardening.defaults.securityOptions) {
      if (!present.has(option)) {
        finalArgs.splice(2, 0, '--security-opt', option);
      }
    }
  }

  if (hardening?.defaults?.capabilities?.drop) {
    const dropped = new Set(optionValues(finalArgs, '--cap-drop').map((cap) => cap.toUpperCase()));
    for (const cap of hardening.defaults.capabilities.drop) {
      if (!dropped.has(cap.toUpperCase())) {
        finalArgs.splice(2, 0, '--cap-drop', cap);
      }
    }
  }

  const networkName = hardening?.defaults?.network?.name;
  const hasNetworkFlag = finalArgs.some((token) => {
    if (token === '--network') {
      return true;
    }
    return token.startsWith('--network=');
  });
  if (networkName && !hasNetworkFlag) {
    finalArgs.splice(2, 0, '--network', networkName);
  }

  return {
    command: 'docker',
    args: finalArgs,
    env
  };
}
