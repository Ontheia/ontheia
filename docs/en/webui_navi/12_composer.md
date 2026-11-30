# Composer

The Composer is the input bar at the bottom of the chat view. It consists of three areas.

---

## Text Input

Multi-line textarea for the message. Grows automatically with content.

- **Enter** → Send message (desktop)
- **Shift + Enter** → Line break
- **Button ↑ (Send)** → Submit message
- **Button ■ (Stop)** → Abort active run (appears during execution)

### Commands with "/"

A **"/"** at the start of the input or after a space opens a command menu above the textarea. Typing on filters it: "/se" leaves only the search.

| Command | Effect |
| --- | --- |
| **/template** | The menu lists the [prompt templates](#prompt-templates-popover) of the selected task or chain, of the agent and the global ones. Typing filters them by title and content. The chosen template is inserted where the "/word" stood. |
| **/optimize** | Rewrites the prompt in the composer with additional context (prompt optimizer). The text next to the "/word" is replaced; the input is locked meanwhile. Only offered when an optimizer is set up (`VITE_PROMPT_OPTIMIZER_CHAIN_ID`). |
| **/search** | Turns the textarea into the field for [searching within the chat](/en/user/chat/04_interactions/). |
| **/copy** | Copies the agent's last answer to the clipboard. |
| **/rename** | Shows the chat's title, selected, in the textarea. **Enter** saves the new title, **Esc** cancels. |
| **/new** | Opens a new chat without a project, like "New chat" in the sidebar. Text next to the "/word" is waiting in the new chat's composer. |
| **/trace** | Shows or hides the [Trace Panel](/en/user/chat/05_trace_panel/). |

- **Keys:** arrow keys choose, **Enter** or **Tab** runs the command, **Esc** closes the menu and keeps the text. Clicking an entry works too.
- **Within text:** only the "/word" is consumed and removed from the input. The rest of the text stays.
- **No match:** once no command matches, the menu closes and the text is sent as typed, such as a path like `/home/user/file.txt`. "and/or" or a URL never open the menu.
- **Modes:** `/template`, `/search` and `/rename` use the textarea for their own input for a while, headed by a label with **✕**. **Esc** or **✕** end the mode, and the text written before is back.
- **Empty chat:** as long as a chat has no messages, the menu offers only `/template` and `/optimize`.
- **During a run** the textarea is locked, and the menu with it.

---

## Tool Approval Banner

When an agent wants to call a tool and the tool approval mode is set to "Ask", an approval banner appears above the textarea:

| Action | Description |
| --- | --- |
| **Approve once** | Tool is allowed for this single call. |
| **Always allow** | Tool is permanently allowed for the entire session. |
| **Deny** | Tool call is rejected. |

Tool name, MCP server, and call arguments are shown in the banner.

---

## Bottom Bar (Composer Bar)

Left side: **Provider/Agent selection** — right side: **Action buttons**.

### Provider/Agent Selection (left)

Two coupled dropdowns:

| Dropdown | Content |
| --- | --- |
| **Primary** | Provider (e.g. "OpenAI") or Agent (e.g. "Personal Assistant") |
| **Secondary** | For provider: model · For agent: task or chain |

Only entries with "Show in Composer" enabled appear in the selection.

The selection is saved per chat (persists across chat switches and reloads). Switching to an agent adopts that agent's administrator-configured tool approval mode for this chat; selecting a provider leaves the current tool approval mode unchanged.

### Action Buttons (right)

| Button | Description |
| --- | --- |
| **Context size (e.g. "8.9k T")** | Shows the token count of the last request's prompt (context utilization). Hover for the exact value. |
| **Shield / ShieldCheck** | Toggle tool approval mode: "Ask" ↔ "Full access". Only visible when an agent is selected. |
| **Bookmark+** | Open prompt templates (see below). |

---

## Prompt Templates (Popover)

Opens via the bookmark button. Allows saving and reusing frequent inputs.

**Scope selection:** Templates can be assigned to a scope:

| Scope | Description |
| --- | --- |
| **Task** | Specific to the currently selected task. |
| **Agent** | Specific to the currently selected agent. |
| **Chain** | Specific to the currently selected chain. |
| **Global** | Available across all contexts. |

**Actions:** Insert template at the cursor · Save template · Delete template. The `/template` command inserts a template faster.

---

## Warnings & Errors

Warning notices and error messages are shown as toast notifications above the Composer. Each can be dismissed individually via the **×** button.
