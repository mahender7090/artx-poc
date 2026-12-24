# sdd

ArtX proof of concept (POC), built with the BMad Method. Single (mono) repo.

## Facilitator setup

**Per participant:** Git for Windows, Node 18+ and Claude Code.

**Access key.** Create a fine-grained GitHub PAT for this repo with Contents and Pull requests read/write and a short expiry. Give it to each participant out-of-band and never commit it. They run `setx ARTX_GITHUB_TOKEN "<key>"` once and restart Claude Code.

**Recommended:** turn on branch protection for `main` (require a pull request) so the hooks' guardrails are backed by GitHub itself.

## Layout

- `initiative-store/`: everything BMad produces except code and tests (epics, stories, PRDs, architecture, UX).
- `bff/`, `backend/`, `mobile-app/`: code and tests, as plain folders in this repo (created when needed).
- `_bmad/`, `.claude/`: framework and hooks. Rules for the AI agent are in `AGENTS.md`.

## How the hooks hide git from participants

- **Session start:** pulls the latest `main` work (fast-forward only), reports problems, and shares any work left over from a session that ended abruptly.
- **Before any git command:** blocks commits and pushes on `main`, force-push, branch deletion and other destructive commands.
- **After each reply:** a local commit on the person's `epic/<id>` branch. Nothing is pushed.
- **Session end** (or when the agent runs `workspace.js share` because the user says they are done): pushes the branch and opens or updates the pull request. You review and merge.
