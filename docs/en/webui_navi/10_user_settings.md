# User Settings

**Path:** Avatar dropdown → Settings

Tab bar: **General** · **Account** · **Info**

---

## Tab: General

### Interface & Behavior

| Field | Type | Options | Description |
| --- | --- | --- | --- |
| Language | Dropdown | `German`, `English` | Language of the interface and feedback messages. |
| Theme | Dropdown | `Light`, `Dark` | Appearance of the application. |
| Desktop Notifications | Toggle | — | When active, notifies you about new replies, run events, and completions of automated cron jobs. |

### Sidebar Startup State

| Field | Type | Description |
| --- | --- | --- |
| Left sidebar (navigation) | Checkbox | Open when the application starts. |
| Right sidebar (activity) | Checkbox | Open when the application starts. |

### Sidebar History & Limits

Controls how many entries are shown in the sidebar (min. 5, max. 50).

| Field | Type | Description |
| --- | --- | --- |
| Messages (Chats) | Number | Number of newest chats the history and each project folder show in the sidebar; the limit applies to each group separately. If a project has more chats, its folder ends with "N more". A search shows every hit. |
| Status Messages | Number | Maximum number of status messages shown. |
| Warnings | Number | Maximum number of warnings shown. |

### Default Picker

Sets the pre-selection when starting a new chat.

| Field | Type | Description |
| --- | --- | --- |
| Default Provider or Agent | Dropdown | Which provider or agent is pre-selected in the Composer. |
| Default Tool Approval | Dropdown | Pre-set tool approval level (`Ask`, `Full Access`, `Blocked`). |

Button: **[Apply Settings]**

---

## Tab: Push Notifications

| Field | Type | Description |
| --- | --- | --- |
| Topic | Text | Your ntfy topic. **[Suggest a random topic]** fills in a hard-to-guess one; the copy button copies it for the ntfy app. |
| Access token (optional) | Password | Only for ntfy servers with login. Never shown again after saving; **Remove stored token** clears it. |

Which entries send a message is set per cron job and trigger (Automation). Saved with the global **[Apply settings]** button. **[Send test message]** works once the settings are applied. If the admin has not allowed push notifications, the tab says so.

> Details: [Push Notifications](/en/automation/04_push_notifications/).

---

## Tab: Account

### Profile

Updates the display name. The email address is immutable (serves as unique identifier).

| Field | Type | Description |
| --- | --- | --- |
| Display Name | Text | Visible name in the interface. |
| Allow admin access to my memory | Checkbox | Grants admins read access to personal namespaces (e.g. `memory/session/chat`). Access is audited. |

### Avatar

Buttons: **[Choose New Image]** · **[Remove Avatar]**

### Update Password

| Field | Type | Description |
| --- | --- | --- |
| Current Password | Password | Verifies identity. |
| New Password | Password | At least 8 characters. |
| Confirm New Password | Password | Must match the new password. |

### Data & Privacy

| Action | Description |
| --- | --- |
| **[Download Export]** | Downloads all your chats, runs and memory entries as a JSON file (Art. 20 GDPR). |
| **[Delete My Account]** | Permanently deletes your account, all chats, runs and personal memory. With confirmation dialog. Cannot be undone. |

---

## Tab: Info

Read-only page.

**Account Overview** — Shows email, role, and recent runs.

**Admin Session Token** — Displays the current authentication token (masked by default). Buttons: **[Show / Hide Token]** · **[Copy Token]**.
