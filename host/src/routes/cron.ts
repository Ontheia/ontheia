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
import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'crypto';
import { CronExpressionParser } from 'cron-parser';
import { requireSession } from './security.js';
import { withRls, isUuid } from './utils.js';
import { RouteContext } from './types.js';
import { CronService } from '../runtime/CronService.js';
import { DEFAULT_PUSH_KINDS, parsePushKinds } from '../runtime/push-notifier.js';
import { loadGlobalRuntime } from './settings-utils.js';

/**
 * The project a job files its chats under, or null. A project that is not the
 * user's own is dropped rather than refused, like the other optional job
 * fields here.
 */
async function ownProjectOrNull(
  client: { query: (text: string, values?: unknown[]) => Promise<{ rowCount: number | null }> },
  userId: string,
  projectId: unknown
): Promise<string | null> {
  if (typeof projectId !== 'string' || !isUuid(projectId)) return null;
  const res = await client.query('SELECT 1 FROM app.projects WHERE id = $1 AND user_id = $2', [projectId, userId]);
  return (res.rowCount ?? 0) > 0 ? projectId : null;
}

export function registerCronRoutes(server: FastifyInstance, context: RouteContext & { cronService: CronService }) {
  const { db, cronService } = context;

  server.get('/api/cron', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    return withRls(db, auth.session.userId, auth.session.role, async (client) => {
      const res = await client.query('SELECT * FROM app.cron_jobs WHERE user_id = $1 ORDER BY created_at DESC', [auth.session.userId]);
      const globalRuntime = await loadGlobalRuntime(db, client);
      const timezone = globalRuntime.timezone || process.env.APP_TIMEZONE || 'Europe/Berlin';
      return res.rows.map(row => {
        let next_run_at: string | null = null;
        if (row.active && row.schedule) {
          try {
            const interval = CronExpressionParser.parse(row.schedule, { tz: timezone });
            next_run_at = interval.next().toDate().toISOString();
          } catch {
            // invalid schedule — leave next_run_at null
          }
        }
        return { ...row, next_run_at };
      });
    });
  });

  server.get('/api/cron/:id/runs', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    
    return withRls(db, auth.session.userId, auth.session.role, async (client) => {
      const res = await client.query(
        `SELECT run_id, events, created_at, input->'options'->'metadata'->'chat_id' as chat_id
         FROM app.run_logs
         WHERE trigger_id = $1 AND trigger_type = 'cron' AND user_id = $2
         ORDER BY created_at DESC
         LIMIT 20`,
        [id, auth.session.userId]
      );
      
      return res.rows.map(row => {
        const events = Array.isArray(row.events) ? row.events : [];
        const status = events.some((e: any) => e.type === 'error') ? 'error' : (events.some((e: any) => e.type === 'complete') ? 'success' : 'running');
        return {
          run_id: row.run_id,
          status,
          created_at: row.created_at,
          chat_id: row.chat_id
        };
      });
    });
  });

  server.post('/api/cron', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const body = request.body as any;
    const pushKinds = 'push_kinds' in (body ?? {}) ? parsePushKinds(body.push_kinds) : [...DEFAULT_PUSH_KINDS];
    if (!pushKinds) {
      reply.code(400);
      return { error: 'invalid_push_kinds' };
    }
    try {
      const job = await withRls(db, auth.session.userId, auth.session.role, async (client) => {
        const res = await client.query(
          `INSERT INTO app.cron_jobs (user_id, name, schedule, run_at, chat_title_template, agent_id, task_id, chain_id, prompt_template_id, prompt_text, chat_id, notify, active, prevent_overlap, approval_mode, project_id, push_kinds)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
           RETURNING *`,
          [
            auth.session.userId, body.name,
            body.schedule || null, body.run_at || null,
            body.chat_title_template || 'Auto-Run: {{name}} [{{timestamp}}]',
            body.agent_id || null, body.task_id || null, body.chain_id || null,
            body.prompt_template_id || null, body.prompt_text || null,
            body.chat_id || null, body.notify === true,
            body.active !== false, body.prevent_overlap !== false,
            body.approval_mode === 'inbox' ? 'inbox' : 'granted',
            await ownProjectOrNull(client, auth.session.userId, body.project_id),
            pushKinds
          ]
        );
        return res.rows[0];
      });
      await cronService.rescheduleAll();
      return job;
    } catch {
      reply.code(500);
      return { error: 'cron_create_failed' };
    }
  });

  server.patch('/api/cron/:id', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    const body = request.body as any;
    const pushKinds = body && 'push_kinds' in body ? parsePushKinds(body.push_kinds) : undefined;
    if (pushKinds === null) {
      reply.code(400);
      return { error: 'invalid_push_kinds' };
    }
    try {
      const job = await withRls(db, auth.session.userId, auth.session.role, async (client) => {
        const updates: string[] = [];
        const values: any[] = [id, auth.session.userId];
        let idx = 3;
        if (body.name) { updates.push(`name = $${idx++}`); values.push(body.name); }
        if ('schedule' in body) { updates.push(`schedule = $${idx++}`); values.push(body.schedule || null); }
        if ('run_at' in body) { updates.push(`run_at = $${idx++}`); values.push(body.run_at || null); }
        if (body.chat_title_template) { updates.push(`chat_title_template = $${idx++}`); values.push(body.chat_title_template); }
        if (body.active !== undefined) { updates.push(`active = $${idx++}`); values.push(body.active); }
        if (body.prevent_overlap !== undefined) { updates.push(`prevent_overlap = $${idx++}`); values.push(body.prevent_overlap); }
        if ('agent_id' in body) { updates.push(`agent_id = $${idx++}`); values.push(body.agent_id); }
        if ('task_id' in body) { updates.push(`task_id = $${idx++}`); values.push(body.task_id); }
        if ('chain_id' in body) { updates.push(`chain_id = $${idx++}`); values.push(body.chain_id); }
        if ('prompt_template_id' in body) { updates.push(`prompt_template_id = $${idx++}`); values.push(body.prompt_template_id); }
        if ('prompt_text' in body) { updates.push(`prompt_text = $${idx++}`); values.push(body.prompt_text || null); }
        if ('chat_id' in body) { updates.push(`chat_id = $${idx++}`); values.push(body.chat_id || null); }
        if ('notify' in body) { updates.push(`notify = $${idx++}`); values.push(body.notify === true); }
        if (pushKinds) { updates.push(`push_kinds = $${idx++}`); values.push(pushKinds); }
        if ('project_id' in body) { updates.push(`project_id = $${idx++}`); values.push(await ownProjectOrNull(client, auth.session.userId, body.project_id)); }
        // eslint-disable-next-line no-useless-assignment -- uniform $${idx++} pattern; a field added below must not reuse the number
        if ('approval_mode' in body) { updates.push(`approval_mode = $${idx++}`); values.push(body.approval_mode === 'inbox' ? 'inbox' : 'granted'); }

        if (updates.length === 0) {
          reply.code(400);
          throw Object.assign(new Error('no_fields_to_update'), { handled: true });
        }

        const res = await client.query(`UPDATE app.cron_jobs SET ${updates.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING *`, values);
        return res.rows[0];
      });
      await cronService.rescheduleAll();
      return job;
    } catch (error: any) {
      if (error?.handled) return { error: error.message };
      reply.code(500);
      return { error: 'cron_update_failed' };
    }
  });

  server.post('/api/cron/:id/run', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    
    try {
      const job = await withRls(db, auth.session.userId, auth.session.role, async (client) => {
        const res = await client.query('SELECT * FROM app.cron_jobs WHERE id = $1 AND user_id = $2', [id, auth.session.userId]);
        if (res.rowCount === 0) throw new Error('not_found');
        return res.rows[0];
      });

      // Trigger the job immediately
      const runId = randomUUID();
      // We don't await the full run here to respond quickly to the user
      cronService.triggerJobManually(job, runId).catch(err => {
        request.log.error({ err, jobId: id }, 'Manual cron trigger failed in background');
      });

      return { status: 'triggered', run_id: runId };
    } catch (error: any) {
      reply.code(error.message === 'not_found' ? 404 : 500);
      return { error: error.message === 'not_found' ? 'not_found' : 'trigger_failed' };
    }
  });

  server.delete('/api/cron/:id', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const { id } = request.params as { id: string };
    await withRls(db, auth.session.userId, auth.session.role, async (client) => {
      const res = await client.query('DELETE FROM app.cron_jobs WHERE id = $1 AND user_id = $2', [id, auth.session.userId]);
      if (res.rowCount === 0) throw new Error('not_found');
    });
    cronService.stopJob(id);
    reply.code(204);
    return null;
  });
}
