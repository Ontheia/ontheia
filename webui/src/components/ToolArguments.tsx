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
 * Tool-call arguments as a readable list: one entry per argument, text
 * with its real line breaks instead of JSON escapes like "\n". Lists of
 * plain values are joined, nested objects stay pretty-printed JSON.
 */
function formatValue(value: unknown): string {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.every((v) => v === null || typeof v !== 'object')) {
    return value.map((v) => String(v)).join(', ');
  }
  if (value !== null && typeof value === 'object') return JSON.stringify(value, null, 2);
  return String(value);
}

export function ToolArguments({ args, className = '' }: { args: Record<string, unknown>; className?: string }) {
  return (
    <dl className={`space-y-1.5 ${className}`}>
      {Object.entries(args).map(([key, value]) => (
        <div key={key}>
          <dt className="font-mono text-[0.65rem] uppercase tracking-wide text-primary/70">{key}</dt>
          <dd className="whitespace-pre-wrap [overflow-wrap:anywhere] text-foreground/90">{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
