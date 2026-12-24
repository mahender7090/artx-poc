# sdd

ArtX proof of concept (POC), built with the BMad Method.

## Facilitator setup

**Per participant:** Git for Windows, Node 18+ and Claude Code.

**Access key.** Create a fine-grained GitHub PAT with Contents and Pull requests read/write and a short expiry. It must cover this repo and every code repo in `.claude/hooks/repos.json`. Give it to each participant out-of-band and never commit it. They run `setx ARTX_GITHUB_TOKEN "<key>"` once and restart Claude Code.

**Code repos.** Fill in the `url` of `bff`, `backend` and `mobile-app` in `.claude/hooks/repos.json`. The session-start hook clones them into this folder; they are gitignored here.

**Recommended:** turn on branch protection for `main` (require a pull request) so the hooks' guardrails are backed by GitHub itself.

## How it works

Hooks in `.claude/hooks/` hide git from participants:

- **Session start:** pulls this repo and every code repo (fast-forward only) and reports problems.
- **Before any git command:** blocks commits and pushes on `main`, force-push, branch deletion and other destructive commands.
- **After each reply:** commits, pushes `epic/<id>` and opens or updates the pull request. You review and merge.

Everything BMad produces except code and tests goes in `initiative-store/`. Code and tests live in the code repos. Rules for the AI agent are in `AGENTS.md`.
