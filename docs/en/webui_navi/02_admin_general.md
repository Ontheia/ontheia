# Admin Console › General

**Path:** Avatar dropdown → Administration → General

---

## Section: Runtime & Interface

| Field | Type | Range / Values | Description |
| --- | --- | --- | --- |
| Tool Loop Timeout (Seconds) | Number | 60 – 3600 | Maximum duration the agent may spend on tool calls. Default: 600 s. |
| Max. Tool Calls per Run | Number | 1 – 1000 | Global cap on the number of tool calls in a single run, for every provider path. Empty = default (50). |
| Inbox approval wait (hours) | Number | 1 – 720 | How long a background run waits in the [inbox](/en/automation/03_inbox/) for a tool approval before it counts as refused. Empty = default (24). |
| Request Rate Limit | Number | 1 – 500 | Limits provider calls per minute to avoid HTTP 429 errors. Default: 10. |
| System Timezone | Text | IANA format, e.g. `Europe/Berlin` | Default timezone for cron jobs and audit logs. |

> These settings apply globally and override individual user settings. Save via **[Apply]**.

---

## Section: Webhook Triggers

| Field | Type | Description |
| --- | --- | --- |
| Accept incoming trigger calls | Switch | Default: on. Off: every call to `/hooks/…` is refused with `404`; the triggers themselves are kept. Saved immediately (no **[Apply]** needed), effective within 30 seconds. |

> Details: [Triggers (Webhook)](/en/automation/02_triggers/).

---

## Section: Response Streaming

| Field | Type | Description |
| --- | --- | --- |
| Stream responses | Switch | Streams agent responses token by token into the chat while the model generates them. Default: on. Takes effect immediately (no **[Apply]** needed). |

> Applies to the Anthropic API path and all OpenAI-compatible providers. CLI providers always respond as a block. Individual providers without SSE support can be excluded via provider metadata (`"stream": false`). Details: [Runtime & UI](/en/admin/general/02_runtime_and_ui/).

---

## Section: Prompt Caching (Anthropic API)

| Field | Type | Description |
| --- | --- | --- |
| Enable prompt caching | Switch | Enables `cache_control` on the Anthropic API path. Default: on. Takes effect immediately (no **[Apply]** needed). |

> Controls **only** the Anthropic API path. Disable for sporadic single-shot usage with no visible cache savings (⚡). Details: [Runtime & UI](/en/admin/general/02_runtime_and_ui/).

---

## Section: Prompt Optimizer

| Field | Type | Description |
| --- | --- | --- |
| Provider | Dropdown | Selects the AI provider for automatic prompt improvement. |
| Model | Dropdown | Selects the model within the chosen provider. Only available after a provider is selected. |

> Save via **[Apply]**.

---

## Section: Summarizer

| Field | Type | Description |
| --- | --- | --- |
| Provider | Dropdown | AI provider for the summarizer LLM call. |
| Model | Dropdown | Model within the chosen provider. Only available after a provider is selected. |
| Token Threshold | Number | Total tokens of all chat messages above which compression triggers. Default: 32,000. |
| Minimum Plaintext Window | Number | Number of most recent messages always kept as full text. Default: 20. |

> Save via **[Apply]**. Without provider and model configured, compression remains inactive and new chats keep their first message as title. With a model, the summarizer names every new chat once after its first successful answer, see [Left sidebar](/en/webui_navi/13_sidebar_left/). See [Context Compression](/en/admin/general/04_rolling_summary/) for details.

---

## Section: Push Notifications

| Field | Type | Description |
| --- | --- | --- |
| Allow push notifications | Switch | Default: off. Lets users receive new inbox entries as ntfy messages. |
| ntfy server | Text | Default: `https://ntfy.sh`. Users cannot choose a different server. |
| Web UI address | Text | Base of the link in a message (`<address>/inbox`). Pre-filled with the address the page was opened under; warns about `localhost`. Empty: no link. |

> Saved with the global **[Apply settings]** button. Details: [Push Notifications](/en/automation/04_push_notifications/).

---

## Section: Message of the Day

| Field | Type | Description |
| --- | --- | --- |
| (text area) | Textarea | Message displayed on the chat start page for all users. Supports Markdown. Leave empty to display the selected agent's description instead. |

> Has its own **[Save Message]** button — independent of the global Apply button.
