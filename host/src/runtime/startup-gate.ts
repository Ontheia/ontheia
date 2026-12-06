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
import { CONNECT_TIMEOUT_MS } from '../orchestrator/client.js';
import { INSTALL_TIMEOUT_MS } from '../orchestrator/install.js';

/**
 * Longest wait for the MCP auto-start: one installation plus one connect. A
 * server that hangs must not hold automation back for good; after this, runs
 * start as they did before, with a warning in the log.
 */
export const MCP_AUTOSTART_MAX_WAIT_MS = INSTALL_TIMEOUT_MS + CONNECT_TIMEOUT_MS;

/**
 * Opens once the MCP servers with auto-start are running or have finally
 * failed. Trigger and cron runs wait for it after a restart, so that a run
 * does not start without the tools of a server that is still coming up.
 */
export class StartupGate {
  private opened = false;
  private release!: () => void;
  private readonly ready = new Promise<void>((resolve) => {
    this.release = resolve;
  });

  get isOpen(): boolean {
    return this.opened;
  }

  open(): void {
    if (this.opened) return;
    this.opened = true;
    this.release();
  }

  /** True once the gate is open, false when `maxMs` passed first. */
  async wait(maxMs: number = MCP_AUTOSTART_MAX_WAIT_MS): Promise<boolean> {
    if (this.opened) return true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), maxMs);
      timer.unref?.();
    });
    try {
      return await Promise.race([this.ready.then(() => true), timedOut]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}
