# artx-poc

Proof of concept for ARTX, built spec-first with the BMad Method on GitHub. Stack: TODO (not decided yet). **One repo for everyone; several teams work in it at the same time, each team on its own branch.**

Hooks in `.claude/` (Node, Windows/macOS/Linux) already do the basics: put each team on its own branch at session start, bring in their teammates' work, block commits and pushes on `main`, block force-push and destructive git commands, and **commit, combine with teammates' commits and push the branch only when the session ends** (nothing is committed or pushed after each reply). This file covers what hooks cannot.

## Layout

- `initiative-store/`: **everything BMad produces except code and tests** (epics, stories, PRDs, architecture, UX). BMad's `output_folder` points here via `_bmad/custom/config.toml`. The exercise brief goes in `initiative-store/exercise/`.
- `bff/`, `backend/`, `mobile-app/` (optional): **code and tests**, as plain folders in this same repo. Create them when first needed. Never put code or tests in `initiative-store/`.
- `_bmad/`: BMad framework. `.claude/`: skills and hooks.

## Branches and teams (handled by the hooks, not by you)

- Branches are named `feature/<team>/<user>`. The **first person in a team creates the team's branch** (named after them, for example `feature/team-1/jane-doe`). **Teammates join that same branch and keep working on it.** An own branch is optional (`own` as the 4th argument of `set-user`).
- The hooks create or join the branch when the person registers and switch to it at every session start.
- **Never create, switch, merge, rebase or delete branches yourself. Never push.** There are no epic branches and no pull requests.
- **Nobody pushes to `main`.** It holds only the starter kit.
- Several people can share one branch. The hooks combine teammates' commits before pushing and at session start. Teammates who chose their own branch are merged in the same way. Other teams' branches are never merged.
- The Product Owner starts first. Everyone else sees the PO's output at their next session start, once the PO has shared it.

## Roles

Each person uses the BMad agent for their role (`bmad-agent-po`, `-architect`, `-pm`, `-analyst`, `-ux-designer`, `-dev`). Most know nothing about git and must not have to. You do all version control for them, silently.

## Every role

- Read the session-start sync report first. If it has a WARNING, tell the user before doing anything else.
- If the report says the person is **not registered**: ask their full name, role and **team name**, then run `node .claude/hooks/workspace.js set-user "<name>" "<role>" "<team>"`. Use the team name exactly as the user gives it. The script puts them on the team's branch. If it says several team branches exist (exit code 3), ask the user which one their team uses (or whether they want their own) and rerun with that branch name, or `own`, as the 4th argument.
- **When to share:** work stays as plain files during the session; it is committed and pushed to the person's work branch only when the session ends. When the user says they are done (or wants teammates to see their work), run `node .claude/hooks/workspace.js share` and tell them "saved and shared with your team". If they just close the window, the next session shares it.
- **Teammates' new work:** if the user says a teammate has shared something (for example "the PO is done"), run `node .claude/hooks/workspace.js update`.
- Do not run `git commit`, `git push`, `git checkout`, `git merge` or `gh`. Use `node .claude/hooks/workspace.js status` to check state.
- Never mention git, branches or sharing mechanics to non-technical users unless something fails. Say "saved and shared with your team".
- Conflict, failed pull, a blocked command or anything unclear about git: **stop and ask the user** (tell them to contact the facilitator). Never force-push, never discard changes, never resolve conflicts silently, never delete branches.

## PO, SA, ITA, PM, Analyst, UX

- Output goes in `initiative-store/` only. Do not create `_bmad-output/` or other output folders.
- The **Product Owner goes first**: copy the exercise zip contents into `initiative-store/exercise/`, then create the initiative and epics with `bmad-agent-po`. The others start after the PO has shared.

## Developer

- The PO's epics and stories are already in your branch at session start (merged from your team). Read them from `initiative-store/`.
- Code and tests go in the component folders (`bff/`, `backend/`, `mobile-app/`), tests next to the code they cover.
- Amelia (`bmad-agent-dev`) is configured with `workflow.commit = "none"` (`_bmad/custom/bmad-agent-dev.toml`): she leaves work uncommitted; the hooks commit and push at session end. Do not override this.
- Developers who prefer plain git can set `ARTX_GIT_AUTOSYNC=off` to disable the hooks. The same rules apply: only your team's `feature/<team>/<user>` branch, never push to `main`.

## Credentials

- The only credential is the `ARTX_GITHUB_TOKEN` environment variable, set outside the repo by the facilitator.
- **Never write a token into any file, commit, chat message or command output, and never ask the user to paste one into the chat.** This repo is public and GitHub revokes exposed tokens automatically.
- If it is missing, tell the user to get it from the facilitator and run `setx ARTX_GITHUB_TOKEN "<key>"` in a terminal, then restart.

## Changing AGENTS.md, hooks or `_bmad/`

- These are shared by everyone and live on `main`, which participants cannot change. Do not edit `AGENTS.md` or `.claude/`. If the user asks for a change there, tell them to ask the facilitator.
- Never hand-edit `.claude/skills/` or `_bmad/` (except `_bmad/custom/`); they are managed by `npx bmad-method update`. Project overrides go in `_bmad/custom/` via `bmad-customize`.

## Running and verifying

- TODO: build, test and verify commands once the stack exists.
