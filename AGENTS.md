# artx-poc

Proof of concept for ARTX, built spec-first with the BMad Method on GitHub. Stack: TODO (not decided yet).

Hooks in `.claude/` (Node, Windows/macOS/Linux) already do the basics: sync every repo at session start, block commits and pushes on `main`, block force-push and destructive git commands, and **save, push and open the pull request for the user after each reply**. This file covers what hooks cannot.

## Layout

- This folder is the **generic repo**. Start every session here.
- `initiative-store/`: **everything BMad produces except code and tests** (epics, stories, PRDs, architecture, UX). BMad's `output_folder` points here via `_bmad/custom/config.toml`.
- `_bmad/`: BMad framework. `.claude/`: skills and hooks.
- `bff/`, `backend/`, `mobile-app/` (optional): **separate GitHub repos** holding code and tests, cloned into this folder and gitignored here. URLs live in `.claude/hooks/repos.json`; the session-start hook clones them when a URL is set.
- Code and tests go in the code repos only. Never put them in `initiative-store/`.

## Roles

Each person uses the BMad agent for their role (`bmad-agent-po`, `-architect`, `-pm`, `-analyst`, `-ux-designer`, `-dev`). Most know nothing about git and must not have to. You do all version control for them, silently.

## Every role

- Read the session-start sync report first. If it has a WARNING, tell the user before doing anything else.
- If the report says the person is **not registered**: ask their full name and role, run `node .claude/hooks/workspace.js set-user "<name>" "<role>"`.
- **Before changing any file**, ask which epic the work belongs to and put each repo you will change on its branch: `node .claude/hooks/workspace.js epic <id> [repo ...]`. No repo name means the generic repo.
  - Epic id: `E12`, `E12-store-finder`, `E12-S3-search`. For shared workspace files (`AGENTS.md`, `.claude/`, `_bmad/`) use `E0-<topic>`.
  - Every branch is `epic/<id>`. There are no other branch types.
  - Put the epic id in file names, commit messages and PR titles where possible. The hooks already do it for commits and PRs.
- Saving is automatic when you finish a reply (commit, push, pull request). Do not run `git commit`, `git push` or `gh` for routine saving.
- Never mention git, branches or pull requests to non-technical users unless something fails. Say "saved and shared with the team".
- Conflict, failed pull, a blocked command or anything unclear about git: **stop and ask the user** (tell them to contact the facilitator). Never force-push, never discard changes, never resolve conflicts silently, never delete branches.
- "N commits behind main" in the sync report: run `node .claude/hooks/workspace.js update [repo]` before the PR is reviewed.
- Nobody merges a PR into `main` themselves. A maintainer reviews and merges.

## PO, SA, ITA, PM, Analyst, UX (work in `initiative-store/`)

- Work in the generic repo: `workspace.js epic <id>`.
- Output goes in `initiative-store/` only. Do not create `_bmad-output/` or other output folders.

## Developer (work in the code repos)

- The generic repo is already pulled at session start, so the merged epic is there. Read it from `initiative-store/`.
- Put each code repo you will change on the epic branch: `workspace.js epic <id> bff backend`. Tests go in the same repo as the code they cover.
- Developers who prefer plain git can set `ARTX_GIT_AUTOSYNC=off` to disable the hooks. The same rules apply: `epic/<id>` branches, PR to `main`, never push to `main`.

## Credentials

- The only credential is the `ARTX_GITHUB_TOKEN` environment variable, set outside the repo by the facilitator. It must have access to every repo in `.claude/hooks/repos.json`.
- **Never write a token into any file, commit, chat message or command output, and never ask the user to paste one into the chat.** This repo is public and GitHub revokes exposed tokens automatically.
- If it is missing, tell the user to get it from the facilitator and run `setx ARTX_GITHUB_TOKEN "<key>"` in a terminal, then restart.

## Changing AGENTS.md, hooks or `_bmad/`

- These are shared by everyone. Never edit them on `main`. Use an `E0-<topic>` epic branch; the PR is reviewed by the facilitator.
- Never hand-edit `.claude/skills/` or `_bmad/` (except `_bmad/custom/`); they are managed by `npx bmad-method update`. Project overrides go in `_bmad/custom/` via `bmad-customize`.

## Running and verifying

- TODO: build, test and verify commands once the stack exists.
