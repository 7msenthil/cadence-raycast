# Cadence Raycast Extension

Menu bar timer and quick task actions for [Cadence](https://github.com/7msenthil/cadence), reading and writing the same Firebase Firestore document the web app uses.

## Commands

- **Cadence Timer** (menu bar) — shows elapsed time when a session is running. Click to pause/resume/end, start a new session from a pinned task, or jump to Add Task / View Tasks.
- **Add Cadence Task** — quick form to create a task, optionally pinned to Today.
- **View Cadence Tasks** — browse pending tasks, pin/unpin to Today, mark done, or start a focus session directly.

## How it connects to the web app

Both this extension and the [web app](https://github.com/7msenthil/cadence) read/write the same fixed Firestore document (`cadence/cadence-senthil-focus`). No login or per-device setup needed — it just works once installed.

**Important**: the live timer here (start/pause/stop) is independent of the web app's own timer. Only run one or the other at a time — if you start a session on the web app, control it from there; if you start one in Raycast, control it from the menu bar. Completed sessions from either side land in the same Calendar/Insights data.

## Development

```bash
npm install
npm run dev    # opens in Raycast for local testing
npm run build   # production build
```
