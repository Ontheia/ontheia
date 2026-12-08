---
title: "How Ontheia compares"
---

*As of December 2026. The projects named here move fast; their own documentation is authoritative.*

There are several good self-hostable tools around AI agents. This page is meant to help you pick the right one. It describes what each project does well, where Ontheia takes a different approach, and when another project is the better choice.

## Where Ontheia fits

Ontheia is an agent platform for chatting with AI agents and delegating work to them. The agents work with tools connected via MCP and skills. They get their tasks in two ways: from a user in the chat, or as an automation triggered by a schedule or a webhook. In the second case they work on their own, with nobody watching. Everything else is built around that.

**Control**

- **Approvals per agent and tool:** Every MCP tool is allowed, requires approval, or is blocked for a given agent. This also holds when one agent delegates to another: the sub-agent pauses the whole chain, and the request names it.
- **Inbox:** Results, errors and pending approvals from unattended runs end up in one place; optionally a push notification goes to your phone (ntfy).
- **Trace:** For every run, a panel shows which memory entries went into the answer and how relevant they were, every tool call with arguments and result, the reasoning per agent and sub-agent, and the technical events. It is built in and needs no extra service.

**Agents that work together**

- **Delegation:** An agent hands subtasks to another agent, a specific task or a specific chain. Each sub-agent works with its own instructions and its own memory.
- **Chains:** Multi-step workflows of agents, tools, memory and HTTP calls, with branches, loops, parallel steps and retries, versioned. An agent can be a chain internally without anything changing for the caller.
- **Skills:** The open SKILL.md standard, with scripts that can run in the background for hours. A bundled skill creator builds skills and tests whether they trigger.

**Working with documents and knowledge**

- **Artifacts are files:** What an agent writes is a real file on the server that you can view and safely edit in the side panel; PDFs and images open in a reader view. The file stays usable beyond the chat, including for automations.
- **Knowledge import:** A directory tree becomes a hierarchy of knowledge namespaces in one pass; PDFs are first converted to Markdown that you can review. Agents read only the namespaces assigned to them.

**Operations**

- **Multi-user down to the database:** Roles, teams and projects; PostgreSQL Row Level Security separates users' data, memory (pgvector) included.
- **Everything via API:** The host runs on its own, and the web UI uses only its API. Chats, agents, runs and approvals can be driven from scripts and other applications.
- **From your own machine to a team server:** Installed with Docker, on Linux, on Windows with WSL2 (tested) and on macOS via Docker. One person can run it on their own machine, a team on a server.
- **License:** AGPL-3.0, with a commercial license available for companies.

Each of these building blocks exists elsewhere too. Ontheia combines them in one package.

## Open WebUI

**What it is:** The most widely used self-hosted chat interface, originally for local models via Ollama, now for many providers.

**What it does well:** A very mature chat interface with a large community and many extensions, good RAG and fine-grained permissions for groups.

**Where Ontheia differs:** Open WebUI is designed around the chat; multi-step workflows are built there as Python extensions. Ontheia puts unattended runs with approvals, inbox, delegation and chains at the center.

**Better fit if** you mainly need a mature chat interface for many users, with a large ecosystem of extensions.

**License:** Open WebUI License, BSD-3-Clause with a branding clause ([LICENSE](https://github.com/open-webui/open-webui/blob/main/LICENSE)). **Docs:** [docs.openwebui.com](https://docs.openwebui.com/)

## LibreChat

**What it is:** A self-hosted chat platform for many providers that has grown into an agent platform.

**What it does well:** Versatile agents in the chat that work together and can run code, strong enterprise sign-in (OAuth2, LDAP) and an OpenAI-compatible Agents API.

**Where Ontheia differs:** LibreChat is the closest to Ontheia and grew out of the chat, where it has considerably more features. Ontheia has webhook triggers with their own address, token and queue, one inbox for all unattended runs, chains with branches and loops, and a built-in trace.

**Better fit if** a versatile chat platform with agents, enterprise sign-in and a large community comes first.

**License:** MIT ([LICENSE](https://github.com/danny-avila/LibreChat/blob/main/LICENSE)). **Docs:** [librechat.ai/docs](https://www.librechat.ai/docs)

## Dify

**What it is:** A platform for building and running LLM applications: workflows, RAG pipelines and agents on a visual canvas.

**What it does well:** A mature visual workflow editor with run history per node, a strong RAG pipeline, and publishing finished applications as a web app, API or MCP server.

**Where Ontheia differs:** Dify targets teams that build and publish LLM applications for others; you chat with each published app. Ontheia is a workspace for an organization's own agents: chat, unattended runs, delegation and approvals for the same agents, with user separation in the database.

**Better fit if** you want to build, test and publish LLM applications as an app or API.

**License:** Apache 2.0 with additional conditions ([LICENSE](https://github.com/langgenius/dify/blob/main/LICENSE)). **Docs:** [docs.dify.ai](https://docs.dify.ai/)

## n8n

**What it is:** A workflow automation platform with a very large number of integrations that adds AI agents as building blocks in workflows.

**What it does well:** Over 1,500 integrations and thousands of templates, a visual editor with code where needed, and human approval for individual tool calls via chat, Slack, email and other channels.

**Where Ontheia differs:** n8n thinks in workflows in which an agent is one step. Ontheia thinks in agents that you also chat with and that run unattended when needed, with their own memory per agent and user. For many fixed integrations between systems, n8n is the more mature choice.

**Better fit if** the focus is automation across many services and an agent is one building block in it.

**License:** Sustainable Use License, fair-code ([LICENSE.md](https://github.com/n8n-io/n8n/blob/master/LICENSE.md)). **Docs:** [docs.n8n.io](https://docs.n8n.io/)

## AnythingLLM

**What it is:** An application for chatting with your own documents and agents, as a desktop app or Docker install.

**What it does well:** A very easy start, especially as a desktop app with local models, and good document processing with many vector databases and data sources.

**Where Ontheia differs:** AnythingLLM is strong for the individual and their documents. Ontheia is built for multiple users and unattended runs with approvals, with delegation between agents. It is installed with Docker; there is no desktop app with its own installer.

**Better fit if** you want to work quickly and locally with your own documents, for example on your own computer.

**License:** MIT ([LICENSE](https://github.com/Mintplex-Labs/anything-llm/blob/master/LICENSE)). **Docs:** [docs.anythingllm.com](https://docs.anythingllm.com/)

## Where Ontheia is weaker

**Project**

- **One maintainer.** The other projects have teams or large communities, broader testing and faster responses.
- **Smaller ecosystem.** There are fewer ready-made integrations, templates and extensions. Tools come through MCP servers that you choose and set up yourself.
- **Younger.** Some parts are less battle-tested. The known limits of the security model are described in the [security concept](/en/security/01_security_concept/#11-known-limitations), including that skill scripts and package MCP servers run in the host container.

**Features**

- **No visual workflow editor.** Chains are built as a list of steps with form fields and JSON parameters. n8n and Dify offer a canvas with nodes and test runs per step.
- **Files go through the server.** Documents for knowledge import and new skills are placed on the server; there is no browser upload yet.
- **No API keys and no OpenAI-compatible endpoint.** Scripts sign in with a user account. Third-party applications with an OpenAI integration cannot be pointed at Ontheia agents directly.
- **Sequential delegation.** If an agent assigns several sub-agents in one step, they run one after another. Sub-agents run at the same time only through a chain's parallel step.
- **Limited sharing.** Prompt templates are private, skills either global or private. Finer-grained sharing with groups is still missing.
- **No interactive artifacts.** HTML and SVG are not rendered live.

---

*Something outdated or misrepresented? Corrections are welcome as an [issue](https://github.com/Ontheia/ontheia/issues) or pull request.*
