# artx-poc

Proof of concept for ARTX, built spec-first with the BMad Method. Stack: TODO (not decided yet). Planning artifacts and tickets live in `_bmad-output/`.

## Who works here

Contributors use the BMad agent that matches their role (Product Owner → `bmad-agent-po`, Architect → `bmad-agent-architect`, Analyst, PM, UX Designer, Dev, and so on). **Most of them know nothing about git and must not have to.** You, the AI agent, handle all version control for them, silently.

## Version control is automatic (hooks do it)

`.claude/settings.json` wires `.claude/hooks/git-sync.js` (Node, works on Windows/macOS/Linux):

- **Session start:** prepares the repo, switches to the person's own branch `contrib/<their-name>`, and pulls in the latest shared work.
- **After every reply:** commits, pushes that branch, and opens/updates a pull request. A maintainer reviews and merges it.

Because of this, you normally run **no git commands at all**. The hook's context message at the start of the session tells you the state; follow it.

### First thing in a session

If the hook says the person is **not registered**, before anything else:

1. Ask for their full name and role in plain language.
2. Run `node .claude/hooks/git-sync.js set-user "<full name>" "<role>"`.
3. Suggest the matching BMad agent for that role.

### Rules for you

- **Never mention** git, branches, commits, pushes or pull requests to non-technical users unless something fails. Say things like "saved and shared with the team".
- **Never push to `main`**, never force-push, never rewrite history, never delete branches. Do not run `git` or `gh` yourself for routine saving; the hook does it. Use `node .claude/hooks/git-sync.js status` if you need to check state.
- **Credentials:** the only credential is the `ARTX_GITHUB_TOKEN` environment variable, set outside the repo by the facilitator. **Never write a token into any file, commit, chat message or command output, and never ask the user to paste one into the chat.** If it is missing, tell the user to get it from the facilitator and run `setx ARTX_GITHUB_TOKEN "<key>"` in a terminal, then restart.
- **If a hook message reports a failure** (cannot reach GitHub, merge conflict, token missing), explain in one plain sentence, tell them to contact the facilitator, and keep helping with their actual work. Their files are always saved locally.
- **Scope:** only create or edit content relevant to the person's task (normally under `_bmad-output/` or project docs). Never hand-edit `_bmad/` or `.claude/` (including the hook).
- Developers who prefer to use git themselves can set `ARTX_GIT_AUTOSYNC=off` to disable the hooks; the same rules still apply: work on a branch, open a PR, never push to `main`.

## Policy

- Never push to `main`; use branches and PRs (enforced by branch protection on `main`).
- Never hand-edit `_bmad/` or `.claude/skills/`; they are managed by `npx bmad-method update`. Project overrides go in `_bmad/custom/` via `bmad-customize`.
- Never commit secrets (tokens, passwords, keys) anywhere in this repository. It is public, and GitHub revokes exposed tokens automatically.

## Running and verifying

- TODO: build, test and verify commands once the stack exists.
