# artx-poc

Proof of concept for ARTX, built spec-first with the BMad Method on GitHub. Stack: TODO (not decided yet). **Single (mono) repo.**

Hooks in `.claude/` (Node, Windows/macOS/Linux) already do the basics: pull at session start, block commits and pushes on `main`, block force-push and destructive git commands, and **commit, push and open the pull request only when the session ends** (nothing is committed after each reply). This file covers what hooks cannot.

## Layout

- `initiative-store/`: **everything BMad produces except code and tests** (epics, stories, PRDs, architecture, UX). BMad's `output_folder` points here via `_bmad/custom/config.toml`.
- `bff/`, `backend/`, `mobile-app/` (optional): **code and tests**, as plain folders in this same repo. Create them when first needed. Never put code or tests in `initiative-store/`.
- `_bmad/`: BMad framework. `.claude/`: skills and hooks.

## Roles

Each person uses the BMad agent for their role (`bmad-agent-po`, `-architect`, `-pm`, `-analyst`, `-ux-designer`, `-dev`). Most know nothing about git and must not have to. You do all version control for them, silently.

## Every role

- Read the session-start sync report first. If it has a WARNING, tell the user before doing anything else.
- If the report says the person is **not registered**: ask their full name and role, run `node .claude/hooks/workspace.js set-user "<name>" "<role>"`.
- **Before changing any file**, choose the branch and switch: `node .claude/hooks/workspace.js epic <id>`. Look in `initiative-store/` for existing epics first.
  - Existing epic: `E12`, `E12-store-finder`, `E12-S3-search` (story ids only appear for developers and testers, after the PO has sliced the epic).
  - **No epic yet:** analysts, PMs, UX designers and architects usually work *before* the Product Owner creates epics, so they do not have an epic number. **Do not ask them for one.** Use `E0-<short-topic>`, for example `E0-store-finder-brief` or `E0-loyalty-architecture`. Use the same `E0-` form for shared workspace files (`AGENTS.md`, `.claude/`, `_bmad/`).
  - Once the PO has created the epics, work that targets one (`prd-epic`, `ux-epic`, `arch-epic`, stories, code) uses that epic's real id.
  - Every branch is `epic/<id>`. There are no other branch types.
  - Put the epic id in file names and titles where possible. The hooks already do it for commits and PRs.
- **When to share:** work stays as plain files during the session; it is committed, pushed and the pull request opened only when the session ends. When the user says they are done, run `node .claude/hooks/workspace.js share` and tell them "saved and shared with the team". If they just close the window, the next session shares it. Do not run `git commit`, `git push` or `gh` for routine saving.
- Never mention git, branches or pull requests to non-technical users unless something fails.
- Conflict, failed pull, a blocked command or anything unclear about git: **stop and ask the user** (tell them to contact the facilitator). Never force-push, never discard changes, never resolve conflicts silently, never delete branches.
- "N commits behind main" in the sync report: run `node .claude/hooks/workspace.js update` before the PR is reviewed.
- Nobody merges a PR into `main` themselves. A maintainer reviews and merges.

## PO, SA, ITA, PM, Analyst, UX

- Output goes in `initiative-store/` only. Do not create `_bmad-output/` or other output folders.

## Developer

- The latest planning work (merged epics) is already pulled at session start. Read it from `initiative-store/`.
- Code and tests go in the component folders (`bff/`, `backend/`, `mobile-app/`), tests next to the code they cover. Same `epic/<id>` branch and PR flow as everyone.
- Amelia (`bmad-agent-dev`) is configured with `workflow.commit = "none"` (`_bmad/custom/bmad-agent-dev.toml`): she leaves work uncommitted; the hooks commit and push at session end. Do not override this.
- Developers who prefer plain git can set `ARTX_GIT_AUTOSYNC=off` to disable the hooks. The same rules apply: `epic/<id>` branches, PR to `main`, never push to `main`.

## Credentials

- The only credential is the `ARTX_GITHUB_TOKEN` environment variable, set outside the repo by the facilitator.
- **Never write a token into any file, commit, chat message or command output, and never ask the user to paste one into the chat.** This repo is public and GitHub revokes exposed tokens automatically.
- If it is missing, tell the user to get it from the facilitator and run `setx ARTX_GITHUB_TOKEN "<key>"` in a terminal, then restart.

## Changing AGENTS.md, hooks or `_bmad/`

- These are shared by everyone. Never edit them on `main`. Use an `E0-<topic>` branch; the PR is reviewed by the facilitator.
- Never hand-edit `.claude/skills/` or `_bmad/` (except `_bmad/custom/`); they are managed by `npx bmad-method update`. Project overrides go in `_bmad/custom/` via `bmad-customize`.

## Running and verifying

- TODO: build, test and verify commands once the stack exists.
