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
import Fastify from 'fastify';
// Set default timezone for the process from environment or fallback
process.env.TZ = process.env.APP_TIMEZONE || 'Europe/Berlin';
import helmet from '@fastify/helmet';
import type { Logger } from 'pino';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { FastifySSEPlugin } from 'fastify-sse-v2';
import { Pool } from 'pg';
import { execFileSync } from 'child_process';
import { timingSafeEqual } from 'crypto';
import { loadConfig } from './config.js';
import { registerRoutes } from './routes.js';
import { OrchestratorService } from './orchestrator/service.js';
import { registry } from './metrics.js';
import { updateServerStatus } from './orchestrator/server-config.repository.js';
import { logger } from './logger.js';
import { MemoryAdapter } from './memory/adapter.js';
import { loadEmbeddingRuntime } from './memory/runtime.js';
import { NullEmbeddingProvider } from './memory/provider.js';
import { RunService } from './runtime/RunService.js';
import { CronService } from './runtime/CronService.js';
import { InboxService } from './runtime/InboxService.js';
import { PushNotifier } from './runtime/push-notifier.js';
import { closeOrphanedRuns } from './runtime/run-registry.js';
import { TriggerService } from './runtime/TriggerService.js';
import { StartupGate } from './runtime/startup-gate.js';
import { SkillService } from './runtime/SkillService.js';

const config = loadConfig();

function ensureRootlessDocker(logger: Logger): boolean | null {
  const dockerBin = process.env.DOCKER_BIN || 'docker';
  const dockerHostEnv = process.env.ROOTLESS_DOCKER_HOST || process.env.DOCKER_HOST;
  const socketPath =
    dockerHostEnv && dockerHostEnv.startsWith('unix://') ? dockerHostEnv.replace('unix://', '') : null;

  const parseRootless = (obj: any): boolean => {
    if (!obj) return false;
    if (Array.isArray(obj.SecurityOptions)) {
      if (obj.SecurityOptions.some((opt: string) => opt.includes('rootless'))) return true;
    }
    if (Array.isArray(obj.Components)) {
      if (obj.Components.some((c: any) => (c?.Name || '').includes('rootless'))) return true;
    }
    return false;
  };

  try {
    const output = execFileSync(
      dockerBin,
      ['info', '--format', '{{json .SecurityOptions}}'],
      {
        encoding: 'utf-8',
        env: {
          ...process.env,
          DOCKER_HOST: dockerHostEnv
        }
      }
    );
    const opts = JSON.parse(output || '[]');
    const isRootless = Array.isArray(opts) && opts.some((opt: string) => opt.includes('rootless'));
    if (!isRootless) {
      logger.error({ securityOptions: opts }, 'Rootless Docker required (docker info: rootless=false)');
      return false;
    }
    logger.info('Rootless Docker detected (docker info: rootless=true)');
    return true;
  } catch (error: any) {
    logger.warn({ err: error }, 'docker info not executable; trying HTTP fallback.');
  }

  if (!socketPath) {
    logger.warn('No Docker socket configured (ROOTLESS_DOCKER_HOST/DOCKER_HOST).');
    return null;
  }
  try {
    const output = execFileSync('curl', ['-s', '--unix-socket', socketPath, 'http:/v1.44/info'], {
      encoding: 'utf-8'
    });
    const info = JSON.parse(output || '{}');
    const isRootless = parseRootless(info);
    logger.info(
      { rootless: isRootless, socket: socketPath, securityOptions: info?.SecurityOptions },
      'Rootless check executed via HTTP socket.'
    );
    return isRootless;
  } catch (error: any) {
    logger.warn(
      { err: error, socket: socketPath },
      'Rootless check not executable (HTTP fallback failed).'
    );
    return null;
  }
}

const rootlessCheckOk = ensureRootlessDocker(logger);
const dbPool = new Pool({ connectionString: config.databaseUrl });

const memoryAdapter = await (async () => {
  try {
    const { provider: embeddingProvider, config: embeddingConfig } = await loadEmbeddingRuntime(dbPool);
    const adapter = new MemoryAdapter(dbPool, embeddingProvider, embeddingConfig);
    if (embeddingConfig.mode === 'disabled') {
      logger.warn('Memory features are disabled. Configure an embedding provider in the Admin UI to enable them.');
    }
    return adapter;
  } catch (error) {
    logger.warn({ err: error }, 'MemoryAdapter could not be initialized — memory features disabled.');
    const disabledConfig = { mode: 'disabled' as const, tables: {} };
    return new MemoryAdapter(dbPool, new NullEmbeddingProvider(), disabledConfig);
  }
})();

const server = Fastify({
  loggerInstance: logger as any
});

// An empty body sent as application/json (e.g. a POST without payload from a
// script) was refused with 400 FST_ERR_CTP_EMPTY_JSON_BODY. It now counts as
// no body; everything else goes through Fastify's own (poisoning-safe) parser.
{
  const defaultJsonParser = server.getDefaultJsonParser('error', 'error');
  server.removeContentTypeParser('application/json');
  server.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    if (typeof body === 'string' && body.trim() === '') {
      done(null, undefined);
      return;
    }
    defaultJsonParser(request, body as string, done);
  });
}

server.addHook('onSend', async (request, reply, payload) => {
  const contentType = reply.getHeader('content-type') as string | undefined;
  if (contentType?.includes('application/json')) {
    // Ensure charset is ALWAYS set to utf-8 for JSON responses to fix refresh artifacts
    if (!contentType.toLowerCase().includes('charset')) {
      reply.header('content-type', 'application/json; charset=utf-8');
    }
  }
  return payload;
});

await server.register(helmet, {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: [
        "'self'",
        "ws:",
        "wss:",
        ...config.allowedOrigins,
        "https://api.openai.com",
        "https://*.anthropic.com",
        "https://*.google.com",
        "https://api.x.ai",
        "http://localhost:11434"
      ],
      fontSrc: ["'self'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  }
});

const orchestrator = new OrchestratorService(
  {
    allowlistImages: config.allowlistImagesPath,
    allowlistUrls: config.allowlistUrlsPath,
    allowlistPackages: config.allowlistPackages,
    hardening: config.orchestratorHardeningPath
  },
  {
    dockerHost: config.rootlessDockerHost,
    dockerNetworkName: config.dockerNetworkName,
    requireRootlessDocker: config.requireRootlessDocker,
    // Install phase only where it is needed: no successful start since the
    // configuration last changed (new servers too), or the last start failed.
    installCheck: async (name) => {
      const result = await dbPool.query(
        `SELECT
           NOT EXISTS (SELECT 1 FROM app.mcp_server_events e
                        WHERE e.name = c.name AND e.kind = 'start_ok' AND e.at >= c.updated_at)
           OR COALESCE((SELECT e.kind FROM app.mcp_server_events e
                         WHERE e.name = c.name ORDER BY e.at DESC, e.id DESC LIMIT 1) = 'start_failed', false)
           AS needed
         FROM app.mcp_server_configs c WHERE c.name = $1`,
        [name]
      );
      return result.rows.length === 0 ? true : Boolean(result.rows[0].needed);
    },
    statusUpdater: async (update) => {
      try {
        await updateServerStatus(dbPool, update);
      } catch (error) {
        server.log.error({ err: error, server: update.name }, 'Status update in DB failed');
      }
    },
    logger: server.log,
    memoryAdapter
  }
);

await server.register(cors, { 
  origin: (origin, cb) => {
    if (!origin) {
      cb(null, true);
      return;
    }
    const isAllowed = config.allowedOrigins.some(allowed => {
      if (allowed.includes('*')) {
        // Subdomain wildcard: "https://*.example.com" → only matches one subdomain level
        // Suffix wildcard:    "https://myapp.com*"   → matches "https://myapp.com" or with port, but NOT "https://myapp.com.evil.com"
        // * is replaced by [^./]* (zero or more chars, but no dots or slashes to prevent cross-domain matching)
        const escaped = allowed.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^./]*(?::\\d+)?');
        return new RegExp(`^${escaped}$`).test(origin);
      }
      return allowed === origin;
    });
    if (isAllowed) {
      cb(null, true);
    } else {
      cb(new Error("Not allowed by CORS"), false);
    }
  },
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
  exposedHeaders: ['X-Run-Id']
});

await server.register(websocket);
await server.register(FastifySSEPlugin);

const skillService = new SkillService(dbPool, server.log);
await skillService.start();

const runService = new RunService(dbPool, orchestrator, memoryAdapter, skillService);
// Before anything can start a run: close the logs of runs the previous process left open.
try {
  const closed = await closeOrphanedRuns(dbPool);
  if (closed > 0) server.log.info({ closed }, 'Closed run logs left open by the previous process');
} catch (err) {
  server.log.error({ err }, 'Failed to close orphaned run logs');
}
const pushNotifier = new PushNotifier(dbPool, server.log);
const inboxService = new InboxService(dbPool, server.log, pushNotifier);
await inboxService.expireOrphanedApprovals();
// Opens when the MCP auto-start below is done. Until then trigger calls are
// queued and due cron jobs wait, so no unattended run starts without the tools
// of a server that is still coming up.
const mcpAutostartGate = new StartupGate();
const triggerService = new TriggerService(dbPool, runService, inboxService, server.log);
await triggerService.start(mcpAutostartGate);
const cronService = new CronService(dbPool, runService, server.log, inboxService);
await cronService.start(mcpAutostartGate);

// The metric labels carry agent and task IDs, so /metrics is not public data.
// It is guarded by a shared token because Prometheus cannot hold a session:
// scrape with `authorization: Bearer <METRICS_TOKEN>`.
// Without METRICS_TOKEN the endpoint stays open for backwards compatibility —
// the warning below is logged once at startup so this is never silent.
if (!config.metricsToken) {
  logger.warn(
    'METRICS_TOKEN is not set — /metrics is reachable without authentication. ' +
      'Set METRICS_TOKEN in .env or block the endpoint in your reverse proxy.'
  );
}

const metricsTokenBuffer = config.metricsToken ? Buffer.from(config.metricsToken) : null;

server.get('/metrics', async (request, reply) => {
  if (metricsTokenBuffer) {
    const header = request.headers.authorization;
    const presented = typeof header === 'string' && header.startsWith('Bearer ')
      ? Buffer.from(header.slice(7))
      : null;
    // timingSafeEqual requires equal lengths, so compare the length first.
    const ok =
      presented !== null &&
      presented.length === metricsTokenBuffer.length &&
      timingSafeEqual(presented, metricsTokenBuffer);
    if (!ok) {
      reply.code(401);
      return { error: 'unauthorized' };
    }
  }
  reply.header('content-type', registry.contentType);
  return registry.metrics();
});

server.get('/health', async () => ({ status: 'ok', rootless: rootlessCheckOk }));

await registerRoutes(server, orchestrator, dbPool, memoryAdapter, cronService, runService, config, skillService, inboxService, triggerService, pushNotifier);

/** Runs the MCP auto-start, retrying on errors; resolves once it is finally done or given up. */
async function runAutoStart(maxAttempts = 5) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const failed = await bootstrapAutoStartServers(attempt);
    if (!failed) return;
    if (attempt < maxAttempts) {
      const delay = attempt * 2000;
      server.log.warn({ err: failed, attempt, delay }, `Auto-start MCP failed — retrying in ${delay}ms.`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    } else {
      server.log.error({ err: failed, attempt }, 'Auto-start MCP configurations failed after all retries.');
    }
  }
}

/** One auto-start attempt. Returns the error when it should be retried, otherwise null. */
async function bootstrapAutoStartServers(attempt: number): Promise<unknown> {
  try {
    if (attempt === 1) {
      // A restart ends every server process. A stored "running" (or an
      // interrupted "installing"/"pending") would otherwise stay on display
      // for servers without auto-start, which nothing starts again.
      await dbPool.query(
        `UPDATE app.mcp_server_status SET status = 'stopped', updated_at = now()
          WHERE status IN ('running', 'pending', 'installing')`
      );
    }
    const result = await dbPool.query(
      `SELECT name, config FROM app.mcp_server_configs WHERE auto_start = true ORDER BY name ASC`
    );
    if (!result.rows || result.rows.length === 0) {
      server.log.info('No MCP auto-start configurations found.');
      return null;
    }
    // Each configuration is checked on its own. Validated as one payload, a
    // single rejected server stopped the start of every other one.
    const payload: Record<string, any> = { mcpServers: {} };
    for (const row of result.rows) {
      const single = { mcpServers: { [row.name]: row.config ?? {} } };
      const check = orchestrator.validate(single);
      if (check.valid) {
        payload.mcpServers[row.name] = row.config ?? {};
        continue;
      }
      const reason = check.errors.map((err) => err.message).join(' ');
      server.log.error({ server: row.name, errors: check.errors }, 'Auto-start skipped this MCP configuration (validation).');
      try {
        await updateServerStatus(dbPool, {
          name: row.name,
          status: 'failed',
          logExcerpt: `Configuration rejected: ${reason}`,
          event: { kind: 'start_failed', message: `Configuration rejected: ${reason}`.slice(0, 200) }
        });
      } catch (err) {
        server.log.warn({ err, server: row.name }, 'Could not record the rejected configuration');
      }
    }
    if (Object.keys(payload.mcpServers).length === 0) {
      server.log.warn('No valid MCP auto-start configuration left to start.');
      return null;
    }
    const startResult = await orchestrator.start(payload);
    if (startResult.status === 'validation_failed') {
      server.log.error(
        { validation: startResult.validation },
        'Auto-start MCP configurations failed (validation).'
      );
      return null;
    }
    server.log.info(
      { launch: startResult.launch, warnings: startResult.warnings },
      'Auto-start MCP configurations executed.'
    );
    return null;
  } catch (error) {
    return error ?? new Error('Auto-start failed');
  }
}

const port = Number(process.env.PORT ?? 8080);

try {
  await server.listen({ port, host: '0.0.0.0' });
  server.log.info({ port }, 'Host service listening');
  if (process.env.DEBUG_CHATS === 'true') server.log.warn('DEBUG_CHATS is enabled — disable in production!');
  if (process.env.DEBUG_TOOLS === 'true') server.log.warn('DEBUG_TOOLS is enabled — disable in production!');
} catch (err) {
  server.log.error({ err }, 'Failed to start host service');
  process.exit(1);
}

runAutoStart()
  .catch((error) => {
    server.log.error({ err: error }, 'Auto-start MCP configurations failed.');
  })
  .finally(() => {
    mcpAutostartGate.open();
    server.log.info('MCP auto-start finished — trigger and cron runs may start');
  });

process.on('unhandledRejection', (reason) => {
  server.log.error({ err: reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  server.log.error({ err: error }, 'Uncaught exception — shutting down');
  process.exit(1);
});
