ArtX proof of concept (POC), built with the BMad Method. Single (mono) repo. You do not need to know git: the AI agent and the hooks in this repo handle it for you.

## Contents

- [Set up your PC (once)](#set-up-your-pc-once)
- [Quick start (every session)](#quick-start-every-session)
- [Which BMad agent do I use?](#which-bmad-agent-do-i-use)
- [Role guides](#role-guides): [Analyst](#analyst--mary) · [Product Manager](#product-manager--john) · [UX Designer](#ux-designer--sally) · [Architect](#architect--winston) · [Product Owner](#product-owner--sofia) · [Developer](#developer--amelia) · [Tester](#tester--amelia--reviews)
- [Where things live](#where-things-live)
- [Facilitator setup](#facilitator-setup)
- [How the hooks hide git](#how-the-hooks-hide-git)

## Set up your PC (once)

Your facilitator has already installed the tools and set your access key. Do these steps in order. You only need this README.

1. **Download the project.** Press the Windows key, type `cmd`, press Enter, then run these two commands:

   ```
   cd %USERPROFILE%
   git clone https://github.com/mahender7090/artx-poc.git
   ```

   This creates the folder `artx-poc` inside your user folder (for example `C:\Users\yourname\artx-poc`). Everyone uses the same repository. You only do this once.
2. **Open the project in Claude Desktop:** open Claude Desktop, go to the **Code** tab, choose **New session** and select the `artx-poc` folder. If it asks whether you trust the folder, choose **Yes**.
3. **Check the setup.** In the new session, the AI should greet you and ask for your full name, role and team. If it says the access key is missing, tell the facilitator and do not continue.

From now on, follow the [Quick start](#quick-start-every-session) each time you work.

## Quick start (every session)

Non-technical roles use **Claude Desktop**; developers may use Desktop, an IDE with the Claude Code extension, or a terminal (`claude`). It works the same way.

1. Open **Claude Desktop**, go to the **Code** tab and start a new session in the `artx-poc` folder.
2. **First time only:** the AI asks for your **full name, role and team name**. Use the team name exactly as the facilitator gave it. The AI then puts you on your **team's branch** automatically. The first person in a team creates it (named after them, for example `feature/team-1/jane-doe`); everyone else in the team joins and keeps working on the same branch. If you prefer a branch of your own, just tell the AI. You never create or switch branches.
3. **The Product Owner goes first.**
   - **Product Owner:** copy the contents of the exercise zip into `initiative-store/exercise/`, start Sofia and create the initiative and epics. When finished, say "I'm done, share my work".
   - **Everyone else:** start after the Product Owner has shared. Your session start brings the PO's work (and your other teammates' work) in automatically. If the PO shares while your session is already open, say "get my teammates' latest work".
4. Start your BMad agent: type `/` and pick it (for example `/bmad-agent-analyst`), or just say "talk to Mary". Then describe what you want in normal language.
5. When you are finished, say **"I'm done, share my work"**. The AI saves your work and shares it with your team on the team's branch. Teammates see it the next time they start a session or ask for the latest work. Then you can close the session.

Good to know:
- Nothing is saved to GitHub while you work, only when you say you are done or the session ends. If you close the window without doing either, the next session shares the leftovers automatically.
- Your team works on one shared branch, so your work and your teammates' work come together automatically. If two people change the very same text, the AI tells you to ask the facilitator instead of overwriting anything. Other teams' work is never mixed in.
- Nobody can change `main`, and there are no pull requests in this exercise.
- You never type git commands. If the AI mentions a conflict or an error, stop and tell the facilitator.
- Never paste passwords or access keys into the chat.
- Not sure what to do next? Type `/bmad` and ask "what should I do next?".

## Which BMad agent do I use?

| Role | Agent (type this) | Name | Main output |
|---|---|---|---|
| Business Analyst | `/bmad-agent-analyst` | Mary | briefs, research, business requirements |
| Product Manager | `/bmad-agent-pm` | John | PRDs, epic requirements, pitches |
| UX Designer | `/bmad-agent-ux-designer` | Sally | UX design, `DESIGN.md`, `EXPERIENCE.md` |
| Architect (SA / ITA) | `/bmad-agent-architect` | Winston | architecture, epic tech design, ADRs |
| Product Owner | `/bmad-agent-po` | Sofia | initiatives, epics, stories, backlog |
| Developer | `/bmad-agent-dev` | Amelia | working code with tests |
| Tester | `/bmad-agent-dev` (TEST) plus `/bmad-code-review` | Amelia | automated E2E/API tests, review findings |

In this exercise the **Product Owner goes first**. The others follow once the PO has shared. A typical order after that: Analyst and Product Manager (requirements), UX and Architect (design), Developer, Tester.

## Role guides

Say your goals in plain language. The example prompts below are starting points, not exact commands.

### Analyst — Mary
**Agent:** `/bmad-agent-analyst`. **Writes to:** `initiative-store/`.
- Use it to: research the market or competitors, analyse a problem, write a short brief on whether and why to build something, state business requirements.
- Try: "Research how competitors handle meal planning apps", "Write a brief for the Meal Planner", "Review this business case".
- Hand over to: Product Manager (brief → PRD) or Product Owner (brief → epics).
- Helpful extras: `/bmad-deep-recon` for cited research, `/bmad-distill` to turn a transcript or long document into notes.

### Product Manager — John
**Agent:** `/bmad-agent-pm`. **Writes to:** `initiative-store/`.
- Use it to: write a PRD (program, product or epic level), requirements, a pitch, a prototype plan or a launch plan.
- Try: "Create a PRD for the Meal Planner", "Write the PRD for epic E12", "Review this PRD".
- Skip it for a single small story; go to the Product Owner or Developer instead.
- Hand over to: Product Owner (slices the PRD) and, for design and technical decisions, UX and Architect.

### UX Designer — Sally
**Agent:** `/bmad-agent-ux-designer`. **Writes to:** `initiative-store/`.
- Use it to: define the user experience for an epic, create `DESIGN.md` / `EXPERIENCE.md`, explore visual directions, design a landing page, or audit an existing UI. Skip it when the epic has no UI.
- Try: "Design the UX for epic E12", "Create a design system for the app", "Audit this screen".
- Hand over to: Product Owner and Developer, who read your documents when refining and building.

### Architect — Winston
**Agent:** `/bmad-agent-architect` (for SA and ITA). **Writes to:** `initiative-store/`.
- Use it to: create the architecture, an epic tech design, RFCs and decision records, tech or build-vs-buy evaluations, API design, security and production-readiness reviews.
- Try: "Create the architecture for the ARTX platform", "Write the tech design for epic E12", "Record a decision: REST vs GraphQL", "Do a security review of this design".
- Hand over to: Product Owner (shapes stories) and Developer (implements to your design).

### Product Owner — Sofia
**Agent:** `/bmad-agent-po`. **Writes to:** `initiative-store/` (the ticket tree of programs, initiatives, epics, stories and `backlog/`).
- Use it to: turn any input (idea, brief, PRD, notes) into an initiative or epic, slice it into epics and stories, refine stories with acceptance criteria, check what is ready, and replan when something changes.
- Try: "Create an initiative from this PRD", "Split this initiative into epics", "Refine the meal-planner epic", "Plan the first epic's stories", "Refine story 1.2", "File a bug: ...", "What's ready?", "This changed, what now?".
- First time only: say "Set up the ticket store". The store lives in `initiative-store/`.
- Hand over to: Developer ("build story 1.2").

### Developer — Amelia
**Agent:** `/bmad-agent-dev`. **Writes to:** the code folders `bff/`, `backend/`, `mobile-app/` (tests next to the code). Her build notes and result files stay with the ticket in `initiative-store/`.
- Use it to: build a story or spec, fix bugs, refactor, simplify a change, address pull request comments.
- Try: "Build story 1.2", "Orchestrate this epic", "Debug: the recipe search returns nothing for "pasta"", "Refactor the search module".
- Start a fresh chat for each story. The code and the ticket updates are shared together when you finish.
- Amelia does not commit on her own in this workspace; the hooks commit and push when you finish. Developers who prefer plain git can set `ARTX_GIT_AUTOSYNC=off`; the rules still apply (only your own `feature/<team>/<user>` branch, never push to `main`).

### Tester — Amelia + reviews
There is no separate tester agent. Testers use:
- `/bmad-agent-dev` with **TEST**: writes black-box end-to-end, API and browser tests for features that already work. Try: "TEST the Meal Planner: add a meal, empty week, invalid input".
- `/bmad-code-review`: review a branch or PR for defects, test gaps and security risks. Try: "Review this branch at high depth".
- `/bmad-review`: review a document (PRD, story, design) for gaps and contradictions. Only use it when you want a review.
- Read the acceptance criteria in the story under `initiative-store/` first, and test against those. Report a defect by telling the Product Owner agent: "File a bug: ...".
- Tests go in the code folder next to the code they cover.

## Where things live

| What | Where |
|---|---|
| Everything BMad produces except code and tests (epics, stories, PRDs, architecture, UX) | `initiative-store/` |
| Code and tests | `bff/`, `backend/`, `mobile-app/` (plain folders in this repo, created when needed) |
| Framework and hooks | `_bmad/`, `.claude/` (do not edit by hand) |
| Rules for the AI agent | `AGENTS.md` |

## Facilitator setup

Do this **before** participants start, for every participant PC.

1. **Create the access key.** Create a fine-grained GitHub PAT for this repo with **Contents: read and write** only. Do **not** give it Administration or Pull requests permission. Never commit it or put it in a chat or a file in this repo (GitHub revokes exposed keys automatically).
2. **Set it on each PC** as a user environment variable. In Command Prompt on the participant's PC:

   ```
   setx ARTX_GITHUB_TOKEN "<the key>"
   ```

   Then restart Claude Desktop (a restart of the PC is safest). To check it is set without showing it, in PowerShell: `if ($env:ARTX_GITHUB_TOKEN) { "set" } else { "MISSING" }`.
3. **Check prerequisites:** Git for Windows, Node 18+ and Claude Desktop (Code tab), or an IDE with the Claude Code extension, or Claude Code in a terminal for developers.
4. **Lock `main` with a GitHub ruleset** (Settings, Rules, Rulesets, New branch ruleset). Target the default branch, add **no bypass actors**, and enable "Restrict updates", "Restrict deletions" and "Block force pushes". The shared key can then never change `main`, even though it can push other branches. Because of this you must disable the ruleset yourself (as the owner, in the browser) when you want to update the starter kit on `main`.
5. **Team names (optional):** list the allowed team names in `.claude/hooks/config.json` (`"teams": ["team-1", "team-2"]`, lowercase) so a typo cannot create a stray team. Give each team its exact name.
6. After the exercise, revoke the key. To see a team's results, open its branch on GitHub (`feature/<team>/...`).

## How the hooks hide git

Scripts in `.claude/hooks/` (Node, work on Windows) do this for participants:

- **Session start:** puts the person on their team's branch `feature/<team>/<user>` (the first person creates it, teammates join it; an own branch is optional), shares leftovers from a session that ended abruptly, and merges in teammates' new commits, the latest `main` and any other branches of the **same team** (conflicts are never forced; the AI is told to stop and ask).
- **Before any git command:** blocks commits and pushes on `main`, force-push, branch deletion and other destructive commands.
- **While you work:** nothing is committed or pushed.
- **Session end** (or when the agent runs `workspace.js share` because the user says they are done): commits, combines with teammates' commits on the same branch, and pushes it. No pull request.
