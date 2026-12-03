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
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { OrchestratorService, runWithConcurrency, schemaAllowsNull, stripDisallowedNulls } from './service.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
let projectRoot = path.resolve(__dirname, '../../..');
const distIndex = projectRoot.indexOf(`${path.sep}dist`);
if (distIndex !== -1) {
  projectRoot = path.dirname(projectRoot.slice(0, distIndex));
}

function createService() {
  return new OrchestratorService(
    {
      allowlistImages: path.join(projectRoot, 'config/allowlist.images'),
      allowlistUrls: path.join(projectRoot, 'config/allowlist.urls'),
      allowlistPackages: {
        npm: path.join(projectRoot, 'config/allowlist.packages.npm'),
        pypi: path.join(projectRoot, 'config/allowlist.packages.pypi'),
        bun: path.join(projectRoot, 'config/allowlist.packages.bun')
      },
      hardening: path.join(projectRoot, 'config/orchestrator.hardening.json')
    },
    { dockerHost: undefined }
  );
}

const payload = {
  mcpServers: {
    filesystem: {
      command: 'npx',
      args: ['-y', '@modelcontextprotocol/server-filesystem', '/mnt/docs'],
      env: {
        API_KEY: 'secret:TEST_FILESYSTEM_KEY',
        BASE_URL: 'https://example.test'
      }
    }
  }
};

test('preview masks secrets and keeps plain env values', () => {
  process.env.TEST_FILESYSTEM_KEY = 'super-secret-value';

  const service = createService();
  const preview = service.preview(payload);
  const serverPreview = preview.filesystem;

  assert.equal(serverPreview.env.API_KEY, '***');
  assert.equal(serverPreview.env.BASE_URL, 'https://example.test');
  assert(!serverPreview.missingSecrets || serverPreview.missingSecrets.length === 0);

  delete process.env.TEST_FILESYSTEM_KEY;
});

test('start blocks servers with missing secrets', async () => {
  delete process.env.TEST_FILESYSTEM_KEY;

  const service = createService();
  const preview = service.preview(payload);
  assert.ok(preview.filesystem.missingSecrets);
  assert.ok(preview.filesystem.missingSecrets?.includes('API_KEY'));

  const result = await service.start(payload);

  assert.ok(result.launch);
  assert.equal(result.launch?.filesystem, 'missing_secrets');
  assert.ok(result.preview.filesystem.missingSecrets);
  assert.ok(result.preview.filesystem.missingSecrets?.includes('API_KEY'));
});

test('stripDisallowedNulls keeps null where the schema allows it', () => {
  const schema = {
    type: 'object',
    properties: {
      owner: { type: ['number', 'null'] },
      limit: { type: 'number' },
      tag: { anyOf: [{ type: 'string' }, { type: 'null' }] },
      note: { type: 'string', nullable: true }
    }
  };
  assert.deepEqual(
    stripDisallowedNulls({ id: 262, owner: null, limit: null, tag: null, note: null, extra: null }, schema),
    { id: 262, owner: null, tag: null, note: null }
  );
});

test('stripDisallowedNulls drops every null without a known schema', () => {
  assert.deepEqual(stripDisallowedNulls({ id: 1, owner: null }, undefined), { id: 1 });
  assert.deepEqual(stripDisallowedNulls(undefined, undefined), {});
});

test('schemaAllowsNull recognises the common nullable forms', () => {
  assert.equal(schemaAllowsNull({ type: 'null' }), true);
  assert.equal(schemaAllowsNull({ oneOf: [{ type: 'integer' }, { type: ['null'] }] }), true);
  assert.equal(schemaAllowsNull({ enum: ['a', null] }), true);
  assert.equal(schemaAllowsNull({ type: 'string' }), false);
  assert.equal(schemaAllowsNull(undefined), false);
});

test('runWithConcurrency keeps at most the limit in flight and survives a failure', async () => {
  let inFlight = 0;
  let peak = 0;
  const done: number[] = [];
  await runWithConcurrency([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
    inFlight++;
    peak = Math.max(peak, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 5 + (n % 3)));
    inFlight--;
    if (n === 4) throw new Error('boom');
    done.push(n);
  });
  assert.equal(peak, 3);
  assert.deepEqual(done.sort(), [1, 2, 3, 5, 6, 7]);
});
