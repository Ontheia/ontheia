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
import { requireSession } from './security.js';
import type { RouteContext } from './types.js';
import { applyPushUserPatch, normalizeHttpUrl, type PushNotifier } from '../runtime/push-notifier.js';

export function registerNotificationRoutes(server: FastifyInstance, context: RouteContext & { pushNotifier: PushNotifier }) {
  const { db, pushNotifier } = context;

  // --- Admin: server and web UI address ---
  server.get('/admin/notifications', async (request, reply) => {
    const auth = await requireSession(db, request, reply, { requireAdmin: true });
    if (!auth) return;
    return pushNotifier.loadSystem();
  });

  server.put('/admin/notifications', async (request, reply) => {
    const auth = await requireSession(db, request, reply, { requireAdmin: true });
    if (!auth) return;
    const body = (request.body ?? {}) as { enabled?: unknown; serverUrl?: unknown; webUrl?: unknown };
    const serverUrl = normalizeHttpUrl(body.serverUrl);
    if (!serverUrl) {
      reply.code(400);
      return { error: 'invalid_server_url', message: 'serverUrl must be an http(s) address without credentials, query or fragment.' };
    }
    const webUrlRaw = typeof body.webUrl === 'string' ? body.webUrl.trim() : '';
    const webUrl = webUrlRaw ? normalizeHttpUrl(webUrlRaw) : null;
    if (webUrlRaw && !webUrl) {
      reply.code(400);
      return { error: 'invalid_web_url', message: 'webUrl must be an http(s) address without credentials, query or fragment.' };
    }
    const value = { enabled: body.enabled === true, serverUrl, webUrl };
    await pushNotifier.saveSystem(value);
    return value;
  });

  // --- User: own topic and token. The token is never returned. Kinds are set per job and trigger. ---
  const userView = async (userId: string) => {
    const [system, user] = await Promise.all([pushNotifier.loadSystem(), pushNotifier.loadUser(userId)]);
    return {
      available: system.enabled,
      serverUrl: system.serverUrl,
      webUrlSet: Boolean(system.webUrl),
      topic: user.settings.topic,
      tokenSet: Boolean(user.settings.token)
    };
  };

  server.get('/user/notifications', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    return userView(auth.session.userId);
  });

  server.put('/user/notifications', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    const userId = auth.session.userId;
    const current = await pushNotifier.loadUser(userId);
    const result = applyPushUserPatch(current.settings, request.body ?? {});
    if (!result.ok) {
      reply.code(400);
      return { error: result.error };
    }
    await pushNotifier.saveUser(userId, result.value);
    return userView(userId);
  });

  server.post('/user/notifications/test', async (request, reply) => {
    const auth = await requireSession(db, request, reply);
    if (!auth) return;
    return pushNotifier.sendTest(auth.session.userId);
  });
}
