# Automation (Cron Jobs)

Ontheia offers an integrated system for automating agent workflows via scheduled jobs. This allows for the execution of regular tasks (e.g., daily briefings, weekly reports, or continuous data processing) without manual interaction.

This page describes runs on a schedule. Runs set off by another system are described in [Triggers (Webhook)](/en/automation/02_triggers/). What background runs put in front of you is collected in the [Inbox](/en/automation/03_inbox/).

## Concepts

### Recurring Schedules (Cron)
Execution is based on the standard cron format (minute hour day month day of week).
Examples:
- `0 9 * * *`: Daily at 09:00.
- `*/15 * * * *`: Every 15 minutes.
- `0 0 * * 0`: Every Sunday at midnight.

### One-Time Jobs (run_at)
In addition to recurring schedules, jobs can be configured for a **single execution time**. After execution, the job is automatically deactivated. One-time jobs are suitable for time-sensitive reminders or scheduled one-off actions.

### After a Restart of the Host
A job that falls due while the MCP servers with auto-start are still starting waits until they are running or have finally failed, then runs. It is postponed, not skipped. If a server hangs, the job runs anyway at the latest after the install plus connect timeout (`MCP_INSTALL_TIMEOUT_MS` + `MCP_CLIENT_CONNECT_TIMEOUT_MS`). If the run then lacks one of the agent's MCP servers, the trace shows the warning `mcp_server_unavailable`.

### Execution Context
Each cron job is executed on behalf of a specific user. The job uses:
1. **An Agent**: Defines the identity and the available MCP tools.
2. **A Task or a Chain**: Defines the specific system prompt or the complex workflow.
3. **A Prompt** (Optional): Either a saved **Prompt Template** or a directly entered **Prompt Text**, sent to the agent as the initial user message. Templates are resolved by scope in the following priority order: `task`-specific → `chain`-specific → `agent`-specific → `global`.

### Chat Continuation
When a job has a **Chat Target** assigned, it loads the existing chat history on execution and continues the conversation in that chat. The chat history is automatically compressed via Rolling Summary if the context becomes too long. Without a chat target, each execution creates a new chat.

What carries over are the messages and the agent's answers from earlier runs, not the individual tool results. The same holds for [triggers](/en/automation/02_triggers/) with a fixed chat.

### Project for New Chats
Jobs and triggers without a chat target create a new chat on every execution. With a **project for new chats** these chats go into the chosen project instead of the general chat list, so all runs of a trigger stay together. If the project is deleted, the automation remains and files its chats in the general list again.

**When a fixed chat fits:** when the runs build on each other, such as a running report or a reminder that should know last time's state. **When it does not:** for uniform one-off jobs, for example "check document N". The model reads the history as one continuous task and can mix up an earlier event with the current one; in practice an agent re-processed the previous run's document that way. For such jobs a new chat per execution is the safe setting, and the cheaper one too, since not every run sends the whole history along.

## Functions

### Concurrency Control
To conserve resources and avoid logic conflicts, the **"Prevent Overlap"** option can be activated. If active, a scheduled run is skipped if the previous execution of the same job has not yet finished.

### Report the Result
If the **"Report the result"** option is active, every run puts its result into the owner's [inbox](/en/automation/03_inbox/). If the user has enabled desktop notifications in their settings, a browser notification with a direct link to the chat is shown as well. A failed run reaches the inbox regardless of this option.

### Tool Approval
By default a job approves every tool call itself, because nobody sits at the screen to be asked. With **"Ask for approvals in the inbox"** every tool call waits in the inbox for an answer instead — except for tools the agent is always allowed to use. Without an answer, the approval counts as refused after the configured waiting time (default 24 hours) and the run carries on with that. Details: [Inbox › Approvals](/en/automation/03_inbox/#approvals).

The option applies to jobs created in the interface or through the API. Jobs an agent creates through `create_schedule` approve their tool calls themselves.

### Manual Execution
Every job can be triggered manually at any time via the play icon in the Admin Console. This is useful for tests or unscheduled executions.

### History & Troubleshooting
In the automation view, an **execution history** can be viewed for each job. This shows:
- Timestamp of execution.
- Status (Success, Running, Error).
- Direct link to the generated chat history.
- Any error messages (e.g., if an MCP server was offline).

## Agent-Controlled Schedules

Agents can independently create and manage schedules via the internal **Scheduler MCP Server**. The following tools are available:

| Tool | Description |
| --- | --- |
| `create_schedule` | Creates a new schedule (recurring or one-time). The job defaults to continuing in the same chat and is created with overlap prevention enabled. |
| `cancel_schedule` | Deactivates a schedule created by the agent itself. Inside a scheduled run, `schedule_id="self"` refers to the schedule that triggered the run. |
| `list_schedules` | Lists all active schedules created by the agent for the current user. |

Agent-created jobs are marked with an **Agent** badge in the automation view.

### Task Context Preservation
When an agent creates a schedule, the system automatically stores the **agent/task combination** of the calling run. When the job fires, that exact configuration is reused — the job runs with the same system prompt (task context) as the run in which it was created.

### Loop Prevention
When a cron job executes, the model automatically receives a **system notice** clarifying that this is an automated execution and that no new schedules should be created. This prevents infinite loops — for example, if the original prompt contained a reminder that the model would otherwise reschedule on every execution.

### Depth Guard
In addition, `create_schedule` is only available in runs directly started by the user (`schedule_depth = 0`). Jobs that are themselves triggered by a schedule cannot create follow-up schedules — recursion is ruled out that way. The remaining scheduler tools stay available in scheduled runs so a job can end its own schedule: `cancel_schedule(schedule_id="self")` deactivates the triggering schedule once the monitored goal is reached (e.g. a finished batch run). The ownership checks (same user + same agent) apply to `"self"` unchanged. Both protection layers operate independently.

## Configuration

### Chat Title Templates
The title of the automatically created chat can be customized using placeholders:
- `{{name}}`: Name of the cron job.
- `{{timestamp}}`: Local timestamp of the execution.

Example: `Daily Report: {{name}} [{{timestamp}}]`

### Time Zones
Execution follows the globally configured **System Time Zone** (adjustable under Administration → General). Changes to the time zone lead to an automatic update of all scheduled jobs in the background scheduler.
