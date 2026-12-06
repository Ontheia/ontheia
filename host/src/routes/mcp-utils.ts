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
import type { OrchestratorService } from '../orchestrator/service.js';
import type { RunToolDefinition } from '../runtime/types.js';
import type { TaskToolBinding } from './types.js';
import { buildMemoryRunTools } from '../mcp/plugins/memory-tools.js';
import { buildDelegationRunTools } from '../mcp/plugins/delegation-tools.js';
import { SKILLS_ASSIGNMENT_TOOLS } from '../mcp/plugins/skills.js';
import { isPlainObject } from './utils.js';

export const sanitizeFunctionSegment = (value: string, fallback: string) => {
  const normalized = typeof value === 'string' ? value.toLowerCase() : '';
  const cleaned = normalized.replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+|_+$/g, '');
  return cleaned.length > 0 ? cleaned : fallback;
};

export const buildFunctionAlias = (
  serverName: string,
  toolName: string,
  used: Set<string>
) => {
  const serverSegment = sanitizeFunctionSegment(serverName, 'server');
  const toolSegment = sanitizeFunctionSegment(toolName, 'tool');
  const base = `${serverSegment}__${toolSegment}`;
  const limit = 64;
  let alias = base.slice(0, limit);
  let counter = 1;
  while (used.has(alias)) {
    const suffix = `_v${counter++}`;
    const prefix = base.slice(0, Math.max(limit - suffix.length, 1));
    alias = `${prefix}${suffix}`;
  }
  used.add(alias);
  return alias;
};

/**
 * Applies the agent's tool selection to the loaded run toolset.
 *
 * - With a non-empty selection, every tool must be explicitly bound — except
 *   the assignment-driven skills tools (SKILLS_ASSIGNMENT_TOOLS), whose
 *   availability is governed by app.agent_skills (Admin → Skills). The skills
 *   write tools (create_skill, write_skill_resource) are capability tools and
 *   do NOT bypass: without an explicit default_tools entry they stay out of
 *   the run toolset entirely.
 * - With an empty selection the agent keeps the all-tools semantics
 *   (unchanged historical behavior).
 * - Scheduled runs (scheduleDepth > 0) never get create_schedule — the
 *   recursion guard.
 */
export const filterRunTools = (
  tools: RunToolDefinition[],
  agentToolSelection: TaskToolBinding[],
  scheduleDepth: number
): RunToolDefinition[] =>
  (agentToolSelection.length > 0
    ? tools.filter(t =>
        (t.server === 'skills' && SKILLS_ASSIGNMENT_TOOLS.has(t.name)) ||
        agentToolSelection.some(s => s.server === t.server && s.tool === t.name))
    : tools
  ).filter(t => !(scheduleDepth > 0 && t.server === 'scheduler' && t.name === 'create_schedule'));

/**
 * Assigned MCP servers whose tools the model never sees: once any tool is bound
 * (non-empty `default_tools`), only bound tools reach the model, so a server
 * without a single binding is connected but invisible. An empty list means
 * "all tools", and `skills` is exempt (its read tools follow the skill
 * assignment, see SKILLS_ASSIGNMENT_TOOLS).
 */
export const findServersWithoutTools = (
  servers: readonly string[],
  tools: readonly TaskToolBinding[]
): string[] =>
  tools.length === 0
    ? []
    : servers.filter((server) => server !== 'skills' && !tools.some((binding) => binding.server === server));

export const loadServerTools = async (
  orchestrator: OrchestratorService,
  serverNames: string[],
  forceRefresh = false,
  logger?: any,
  userId?: string,
  agentSkills?: import('../runtime/SkillService.js').SkillRecord[],
  /** Resolved write namespaces from the agent's memory policy, for the tool hint. */
  memoryWriteNamespaces?: string[],
  /** Told about each MCP server whose tools could not be listed (e.g. not running). */
  onServerUnavailable?: (server: string, error: unknown) => void
): Promise<RunToolDefinition[]> => {
  if (!Array.isArray(serverNames) || serverNames.length === 0) {
    return [];
  }
  const uniqueServers = Array.from(new Set(serverNames));
  const seenTools = new Set<string>();
  const usedFunctionNames = new Set<string>();
  const resolved: RunToolDefinition[] = [];
  
  for (const serverName of uniqueServers) {
    if (serverName === 'memory') {
      resolved.push(
        ...buildMemoryRunTools({
          userId,
          writeNamespaces: memoryWriteNamespaces,
          resolveClass: (ns) => orchestrator.resolveMemoryClass(ns)
        })
      );
      continue;
    }

    if (serverName === 'skills') {
      if (agentSkills && agentSkills.length > 0) {
        // Agent-specific: build tools with skill-name enum from assigned skills
        const { buildSkillsToolList } = await import('../mcp/plugins/skills.js');
        const skillTools = buildSkillsToolList(agentSkills);
        for (const t of skillTools) {
          resolved.push({
            name: t.name,
            server: 'skills',
            description: t.description,
            parameters: t.inputSchema as Record<string, unknown>,
          });
        }
      } else {
        // Generic context (admin UI, no agent): use orchestrator.listTools for generic definitions
        try {
          const tools = await orchestrator.listTools(serverName, { force: forceRefresh });
          for (const tool of tools ?? []) {
            if (!tool?.name) continue;
            resolved.push({
              name: tool.name,
              server: 'skills',
              description: tool.description || undefined,
              parameters: (tool.inputSchema as Record<string, unknown>) ?? { type: 'object', properties: {} },
            });
          }
        } catch (error) {
          if (logger) logger.warn({ err: error, server: serverName }, 'listTools failed');
        }
      }
      continue;
    }

    if (serverName === 'delegation') {
      resolved.push(...buildDelegationRunTools());
      continue;
    }
    
    try {
      const tools = await orchestrator.listTools(serverName, { force: forceRefresh });
      for (const tool of tools ?? []) {
        if (!tool?.name || typeof tool.name !== 'string') continue;
        const key = `${serverName}::${tool.name}`;
        if (seenTools.has(key)) continue;
        seenTools.add(key);
        
        const description = tool.description || tool.title || undefined;
        const parameters = (tool.inputSchema && isPlainObject(tool.inputSchema))
          ? (tool.inputSchema as Record<string, unknown>)
          : { type: 'object', properties: {} };
          
        const callName = buildFunctionAlias(serverName, tool.name, usedFunctionNames);
        resolved.push({
          name: tool.name,
          call_name: callName,
          server: serverName,
          title: typeof tool.title === 'string' ? tool.title.trim() : undefined,
          description,
          parameters
        });
      }
    } catch (error) {
      if (logger) logger.warn({ err: error, server: serverName }, 'listTools failed');
      onServerUnavailable?.(serverName, error);
    }
  }
  return resolved;
};
