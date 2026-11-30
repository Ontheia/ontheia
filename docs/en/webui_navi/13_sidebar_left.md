# Left Sidebar

The left sidebar is the primary navigation of the chat view.

---

## Structure

```
Logo / Header
────────────────────
[+ New Chat]
Inbox (counter)
Search field
────────────────────
── Projects ──
  Project name
    Chat entries
── History ──
  Chat entries (without project)
────────────────────
User menu (Avatar)
```

---

## Elements

### New Chat
Button at the top left — opens an empty chat without project assignment.

### Inbox
Opens the [inbox](/en/webui_navi/16_inbox/) with the approvals, results and errors of background runs. The number next to it is the count of open entries; with the sidebar collapsed, a dot on the icon shows that something is open.

### Search Field
Typing filters the chat list by title, locally over the loaded entries.

**Enter** or the **↵** button at the right of the field searches the **content** of all your chats (from 3 characters). The hits appear in the chat area at `/search?q=…`; on a phone the sidebar closes.

- The search covers your own messages, the agents' answers and the chat titles, including chats in projects and chats from triggers and schedules. Tool results, system messages and deleted messages are not included.
- Every word also matches as a word beginning: "invoice" finds "invoices". With several words, each must occur in the same message.
- The list is grouped by chat and sorted by relevance; a match in the title counts most. Each chat shows its title, project, date and up to three hits with an excerpt, the search term highlighted. "+ n more hits" opens the chat.
- Clicking the title opens the chat; clicking a hit jumps to that message in the chat and highlights it briefly.
- The first 20 chats are shown, **Load more chats** fetches the next. The browser's Back button returns from a chat to the hit list.
- Moving from the hit list into a chat clears the search field, so the sidebar does not stay filtered by the search term. On the hit list the term is back in the field.

### Projects
Groups chats under a freely chosen project name. A chat can be assigned to a project. Projects are user-specific (only visible to the own account).

### History
Shows all chats without project assignment, sorted chronologically descending.

### Chat titles
A new chat is first named after its first message. If a summarizer model is set in the administration ([General › Summarizer](/en/webui_navi/02_admin_general/)), it names the chat once after the first successful answer, with 3 to 6 words in the language of the conversation. The new title appears after a few seconds without reloading.

- A title you set yourself (Rename) is never overwritten, not even when you rename while the title is being created.
- Chats from triggers and schedules keep the title from their template.
- If creating the title fails or no model is set, the first message stays the title.

### Chat Entry (Context Menu)
Right-click or ⋯-menu on a chat entry:

| Action | Description |
| --- | --- |
| Rename | Change chat title. |
| Move to project | Assign chat to a project or remove from one. |
| Delete | Permanently delete chat (with confirmation). |

### Chat Entry (active run)
While a run is active in a chat, a **stop button** (square icon, red on hover) replaces the three-dot menu at the action position. One click sends `POST /runs/:id/stop` and ends the run; the menu only becomes reachable again once the server has reported the final state and the button has disappeared. In the mobile view this makes the button the only way to stop a running run without opening the chat (see also [Right Sidebar — Run Status](/en/webui_navi/14_sidebar_right/)).

---

## User Menu (Avatar Dropdown)

At the bottom of the left sidebar. Opens a dropdown menu with:

| Entry | Target |
| --- | --- |
| **Administration** | Admin console (only visible to admins) |
| **Settings** | User settings |
| **Automation** | Schedules and triggers |
| **Documentation** | Opens [docs.ontheia.ai](https://docs.ontheia.ai) in a new tab — in the interface language |
| **Sign out** | End session |

> **Documentation** is set apart by a separator and carries an arrow icon: the entries above it lead within the installation, this one leaves it.
