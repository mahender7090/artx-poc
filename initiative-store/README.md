# initiative-store

The single home for everything the team produces **except code and tests**.

BMad is configured (`_bmad/custom/config.toml`) to write all its output here, so each role finds and extends the same material:

| Role | Typical content |
|---|---|
| Product Owner | programs, initiatives, epics, stories (the ticket tree), backlog items |
| Solution Architect / IT Architect | architecture and design docs, ADRs, epic tech designs |
| Product Manager / Analyst | briefs, PRDs, research, requirements |
| UX Designer | `DESIGN.md`, `EXPERIENCE.md`, mockups |

BMad creates the structure as people work (`program-*/`, `initiative-*/`, `epic-*/`, `backlog/`). Do not reorganise it by hand.

## Rules
- **Code and tests do not go here.** This is a single (mono) repo: code and tests live in the component folders at the repo root (`bff/`, `backend/`, `mobile-app/`).
- You work on your team's branch (`feature/<team>/<user>`, joined or created automatically). Work stays as plain files during the session and is committed and shared with your team only when the session ends. See `AGENTS.md`.
- The exercise brief goes in `initiative-store/exercise/`.
