---
name: notify
description: >
  Send high-priority ntfy push notifications while the user is away from the device.
  Use ONLY when the user explicitly requests notifications for the current task
  (for example, leaving the device and asking to be notified on completion or blockers).
---

# Notify

Send push notifications via ntfy only when the user explicitly enables notifications for the current task. When the user is at the device and has not requested notifications, do not send them.

## When to Notify (Once Explicitly Enabled)

Send a notification without asking for confirmation only for:

- decisions requiring user input;
- unresolved blockers you cannot resolve yourself;
- important or unexpected findings;
- completion of the requested or long-running work.

Skip routine progress and issues you can resolve yourself.

## Usage

Run from this skill's directory (or by referencing the script's absolute path):

```bash
node scripts/notify.mjs "<title>" "<message>"
```

- Priority is fixed to `high`.
- Reads the ntfy topic URL from `~/.config/personal-agent-kit/notify-url`.

## Setup

To set or update the ntfy topic URL (for example, `https://ntfy.sh/<random-topic>`):

```bash
node scripts/configure.mjs
# or pass the URL directly:
node scripts/configure.mjs "https://ntfy.sh/<random-topic>"
```

Then subscribe to that topic in the ntfy app.
