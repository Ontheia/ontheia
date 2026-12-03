# Push Notifications (ntfy)

A background run that needs you should not wait unnoticed. When a run from a [schedule](/en/automation/01_overview/) or a [trigger](/en/automation/02_triggers/) writes an entry to your [inbox](/en/automation/03_inbox/), Ontheia can send a message to your phone. Tapping it opens the inbox.

Ontheia uses [ntfy](https://ntfy.sh) for this: an open-source push service with apps for Android and iOS. You can use the public server `ntfy.sh` or run your own.

## Flow

```
Background run writes an inbox entry
  │
  ▼
Ontheia posts a short message to the ntfy server (topic of the entry's owner)
  │
  ▼
ntfy app on the phone shows it  →  tap  →  <web UI address>/inbox
```

The message is sent after the entry is stored. If the ntfy server is unreachable, the entry stays in the inbox as usual; the run is not affected.

## Setup by the Admin

**Path:** Avatar dropdown → Admin → General → **Push notifications**

| Field | Description |
| --- | --- |
| Allow push notifications | Default: off. Without it no messages are sent, and users see a note in their settings. |
| ntfy server | Default: `https://ntfy.sh`. Your own ntfy server is possible. Users cannot choose a different server, so nobody can make the host send requests to other addresses. |
| Web UI address | The link in a message is this address followed by `/inbox`. Pre-filled with the address you opened the page under, for example `http://192.0.2.10:5173` or `https://ontheia.example.com` behind a reverse proxy. A phone cannot open `localhost`; the page points this out. Empty: messages go out without a link. |

The section is saved with the global **[Apply settings]** button.

## Setup by Each User

1. Install the ntfy app ([Android](https://play.google.com/store/apps/details?id=io.heckel.ntfy), [iOS](https://apps.apple.com/app/ntfy/id1625396347)).
2. In Ontheia: Avatar dropdown → Settings → **Push notifications**.
3. Click **[Suggest a random topic]**, copy the topic and click **[Apply settings]**.
4. In the ntfy app: subscribe to the same topic on the same server.
5. **[Send test message]**. It should arrive within seconds.

| Field | Description |
| --- | --- |
| Topic | Your channel on the ntfy server. Letters, digits, `-` and `_`, at most 64 characters. |
| Access token | Only if the ntfy server requires a login. Stored and never shown again; it can be replaced or removed. |

## Which Entries Send a Message

Set per cron job and per trigger in its dialog (Automation), under **Push notification on**:

| Kind | Default | Only possible when the job … |
| --- | --- | --- |
| Approval | on | asks for approvals in the inbox |
| Error | on | reports errors to the inbox (triggers: not with **Nothing**) |
| Result | off | reports results to the inbox (cron: **Report the result**; triggers: **Every result**) |

This way a busy job, for example one that files every scanned document, stays quiet, while an important nightly report can announce its result. Entries that belong to no job, such as the notice about runs interrupted by a host restart, use the default.

## What a Message Contains

| Kind | Title | Text | Priority |
| --- | --- | --- | --- |
| Approval | Ontheia: approval needed | Entry title and tool name (`server › tool`) | high |
| Error | Ontheia: run failed | Entry title | normal |
| Result | Ontheia: run finished | Entry title | low |

Tool arguments, result texts and the data a trigger received are **never** sent. You see them after tapping, in Ontheia, behind your sign-in. The entry title is the name of the trigger or schedule.

Messages use the language set in your settings.

## Privacy and Security

- **On `ntfy.sh` the topic is the protection.** Anyone who knows it can read your messages and send you messages. Use the suggested random topic, or run your own ntfy server with access control and an access token.
- **No approval from the notification.** A message only opens the inbox. Approving or denying always happens in Ontheia, signed in.
- **Storage:** Topic and token are stored in your user settings in the database, in plain text, separated from other users by Row Level Security. The token is never returned by the API.
- **Limit:** at most 20 messages per user and minute. Further messages are dropped (the entries stay in the inbox) and logged once.

## Monitoring

The Prometheus metric `ontheia_push_notifications_total` counts messages by `status`: `sent`, `failed`, `dropped`. Failures are logged without topic or token.
