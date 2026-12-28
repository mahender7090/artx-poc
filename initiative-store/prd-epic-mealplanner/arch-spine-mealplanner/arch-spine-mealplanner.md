---
title: "Xtra Mealplanner: architecture spine (lean, standalone)"
template: arch-spine
label: "Architecture Spine"
version: 1.0.0
category: delivery
status: draft
created: 2026-12-28
updated: 2026-12-28
author: Winston (Architect), for Vijay Kumar, team lunchbox
sources:
  - initiative-store/prd-epic-mealplanner/prd-epic-mealplanner.md
  - initiative-store/exercise/Day 2 mealplanner exercise/02-scope-and-requirements.md
  - initiative-store/exercise/Day 2 mealplanner exercise/03-information-model.md
  - initiative-store/exercise/Day 2 mealplanner exercise/04-business-rules.md
  - initiative-store/exercise/Day 2 mealplanner exercise/06-team-assignment.md
  - initiative-store/exercise/Day 2 mealplanner exercise/data/recipes/
---

# Xtra Mealplanner: architecture spine (lean, standalone)

Written headless: the user asked Winston to decide. Every call not confirmed by a person is tagged `[ASSUMPTION]` and listed in [Open questions](#open-questions). This is a lean spine for one small standalone app, so it fixes only what two builders could get incompatibly wrong. Field lists and screen detail belong to the stories.

## Table of Contents

- [Context and inherited invariants](#context-and-inherited-invariants)
- [Design paradigm and boundaries](#design-paradigm-and-boundaries)
- [Invariants and decisions](#invariants-and-decisions)
- [Consistency conventions](#consistency-conventions)
- [Stack](#stack)
- [Structural seed and operations](#structural-seed-and-operations)
- [How to test persistence](#how-to-test-persistence)
- [Capability map](#capability-map)
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)
- [Assumptions](#assumptions)

## Context and inherited invariants

Source: [Epic PRD](../prd-epic-mealplanner.md) (draft 1.2.0). No parent `arch-enterprise`, no initiative, no existing code (greenfield). No coupling radar: one epic, no cross-epic notes.

| Handle | ID | Bound or rule this spine must clear |
|---|---|---|
| First-use task | OKR-1 | Passable 6/10, Good 8/10 schedule 3 meals in 3 min. Local reads and writes only; no network latency in the path. |
| Retrieval task | OKR-2 | Passable 7/10, Good 9/10 name a day's meal within 30 s. Week shows all meals on open (REQ-20). |
| Week-2 return | OKR-3 | Passable 3/10, Good 4/10. Needs meals kept until removed (REQ-21) and readable by the PM. |
| Catalogue read-only | INV-1 | No code path writes a recipe. |
| Reference, never copy | INV-2 | A planned meal stores the recipe `@id` only. |
| ISO week Mon–Sun | INV-3 | 1–3 Jan 2027 are in 2026-W53. |
| Local only | INV-4 | No external call, including `isBasedOn`. |
| Last saved plan intact | INV-5 | A failed save leaves the stored plan unchanged. |

Brief constraints also binding: locked-down laptop, install nothing beyond what is present (Node 22.23.4 and npm 10.9.9 are present, checked on this machine); fully quitting and reopening a normal browser window at the same address must keep the plan; English screen text, Dutch recipe content.

## Design paradigm and boundaries

**Paradigm:** a local-first single-page web app with ports and adapters. Pure domain logic (weeks, validation) sits in the middle. Two adapters sit outside it: a read-only catalogue adapter and a plan-store adapter. The UI calls only the domain and the two ports.

```mermaid
flowchart LR
  UI[UI: week view, picker, details] --> DOM[Domain: weeks, validation, plan service]
  DOM --> CP[[CatalogueReader port]]
  DOM --> PP[[PlanStore port]]
  CP --> CA[HTTP adapter: GET /catalogue]
  PP --> IDB[IndexedDB adapter]
  CA --> SRV[Local Node server, read-only]
  SRV --> FILES[(data/recipes/*.recipe.jsonld)]
  IDB --> BR[(Browser profile storage)]
```

**Entity ownership**

| Entity | Owner | Stored where | Mutable by the app |
|---|---|---|---|
| Recipe | Exercise brief (fixed) | The JSON-LD files, never copied | No (INV-1) |
| Planned meal | Mealplanner | IndexedDB | Yes (create in slice 1; move and remove in slice 2) |
| Meal plan (one ISO week) | Mealplanner | Not stored: derived as "planned meals whose date falls in the week" | n/a |

The brief's "meal plan" has no persisted record. With one simulated customer, a week row would hold only data already implied by the dates. This avoids a second thing that could disagree with the meals. [ASSUMPTION: A-S1]

**Auth, tenancy, audit:** none (single simulated customer, no login; out of scope in the PRD).

**Telemetry hooks for OKR measurement:** `createdAt` on every planned meal (REQ-19) and a JSON export of the plan (AD-8). Nothing leaves the device.

## Invariants and decisions

### AD-1 — Browser IndexedDB is the plan store
- **Binds:** all
- **Prevents:** one builder persisting in localStorage and another in a server file, so reloads and tests disagree.
- **Rule:** The plan-store adapter shall persist planned meals in one IndexedDB database, `mealplanner`, in the page's own origin. No other persistence mechanism shall hold plan data.
- **Why:** Meets REQ-13, REQ-14 and INV-4 with no install and no network. Alternatives rejected: localStorage (whole-blob rewrite weakens INV-5), server-side file or SQLite (a second runtime to keep up for restart; not needed for one device).
- **Trade-off recorded (exercise stage 4):** The plan lives in browser storage. Clearing site data, using a private window or switching browser loses the plan, and the PM cannot read it from disk. Accepted for the proof of concept, and mitigated by AD-8. A server-side file would remove both limits but adds a component to run and secure for no OKR gain. [ASSUMPTION: A-S2]

### AD-2 — One fixed local origin
- **Binds:** all
- **Prevents:** a plan saved at one address being invisible at another (the browser scopes storage per origin; `file://` and changing ports both break REQ-13).
- **Rule:** The app shall be served by the local server at `http://localhost:4173` (port set by `PORT`, default 4173, documented in the run instructions). The app shall not be opened from `file://`.
- **Why:** The brief requires "the same address" after restart.

### AD-3 — Catalogue is read through one read-only port, from the original files
- **Binds:** all
- **Prevents:** recipe content being copied into the plan, the code base or a build artefact; `data/pending/` being loaded; writes to recipes.
- **Rule:** The local server shall expose exactly `GET /catalogue` (list of `{@id, name}`) and `GET /catalogue/recipe?id=<@id>` (the full JSON-LD record), both GET only, answering from `data/recipes/*.recipe.jsonld` at the path in `CATALOGUE_DIR`. The server shall not read `data/pending/`, shall return 405 for any non-GET method, and shall make no outbound request. The client shall read recipes only through the `CatalogueReader` port and shall not cache recipe fields in IndexedDB.
- **Why:** Enforces INV-1, INV-2, INV-4 and REQ-15 (details read live by `@id`). The server reads the catalogue folder where it already lives; nothing is duplicated.

### AD-4 — A planned meal is `{id, recipeId, date, createdAt}` and nothing else
- **Binds:** all
- **Prevents:** stories adding recipe name, ingredients or week keys to the record.
- **Rule:** The IndexedDB object store `plannedMeals` shall use keyPath `id` and hold records with exactly these fields: `id` (UUID v4 string), `recipeId` (catalogue `@id`), `date` (`YYYY-MM-DD` calendar date, no time or zone), `createdAt` (ISO-8601 UTC instant). The store shall have a non-unique index on `date`. The week of a meal shall be derived from `date` and never stored.
- **Why:** INV-2, INV-3. Dropping a stored week avoids a value that can disagree with the date.
- **Resolves:** REQ-19 / A-4 is kept (OQ-8): `createdAt` is one field and gives the OKR-1 cross-check. [ASSUMPTION: A-S3]

### AD-5 — Week and "today" are pure functions on calendar dates in Europe/Brussels
- **Binds:** all
- **Prevents:** off-by-one weeks from UTC conversion; 1–3 Jan 2027 landing in 2027-W01.
- **Rule:** The domain shall represent dates as `YYYY-MM-DD` strings. It shall compute "today" once per page load with `Intl.DateTimeFormat('en-CA', {timeZone: 'Europe/Brussels'})`, and compute ISO year-week and Monday–Sunday ranges with a pure function that takes a date string and uses no clock and no local time zone. Nothing in the app shall hard-code the demo week.
- **Why:** INV-3, REQ-01, REQ-02. Pure functions are unit-testable at the year boundary.

### AD-6 — All validation lives in one pure function; every save goes through the plan service
- **Binds:** all (slice 1 story S1; slice 2 story S3 reuses it)
- **Prevents:** a screen validating differently from the demonstration-only invalid-submit path (UJ-2), or a rule being enforced in two places.
- **Rule:** `validatePlannedMeal({recipeId, date, openWeek}, catalogueIds)` shall return a list of named errors (`UNKNOWN_RECIPE`, `DATE_OUTSIDE_WEEK`) and shall be the only place that decides validity. The plan service shall call it before any write. The UI, the demonstration-only invalid path and the tests shall all call the plan service.
- **Why:** REQ-09, REQ-10; keeps the open rules (OQ-1, OQ-2, OQ-6) changeable in one function.

### AD-7 — A save is one IndexedDB transaction, and the UI shows "saved" only after it completes
- **Binds:** all
- **Prevents:** showing a meal as saved before the write is durable (REQ-12); partial writes (INV-5); double-click creating two meals.
- **Rule:** The plan store shall write each change in a single `readwrite` transaction and shall resolve only on the transaction's `complete` event. On `error` or `abort` it shall reject and write nothing. The UI shall re-read the week from the store after a resolved save and shall render from that read, not from the submitted values. The UI shall generate the planned-meal `id` when the customer opens the confirmation step, so that submitting the same confirmation twice writes the same record (`put` on the same key).
- **Why:** INV-5, REQ-11, REQ-12. Idempotent id is my lean for OQ-3 (one meal per confirmation); a deliberate second meal needs a new confirmation. [ASSUMPTION: A-S4]

### AD-8 — The plan can be exported as JSON for the pilot
- **Binds:** S2 (or the story Sofia assigns)
- **Prevents:** OKR-3 being unmeasurable because the plan is hidden in browser storage.
- **Rule:** The UI shall offer an "Export plan" action that downloads the array of planned-meal records exactly as stored (AD-4 fields, no recipe content) as a `.json` file, using a client-side download with no network call.
- **Why:** Answers OQ-8: the pilot reads exported data (REQ-19, REQ-21). Costs one small action; leaves AD-1 intact. [ASSUMPTION: A-S5]

### AD-9 — Missing recipe at display keeps the meal
- **Binds:** S2
- **Prevents:** deleting or hiding a planned meal whose recipe disappeared.
- **Rule:** When `GET /catalogue/recipe` returns 404 for a stored `recipeId`, the details screen shall show "Recipe details are unavailable" and the week view shall still list the meal, using the text "Recipe unavailable" in place of the name. The code shall not remove the planned meal.
- **Why:** REQ-22, REQ-05. [ASSUMPTION: A-3 from the PRD]

## Consistency conventions

| Concern | Convention |
|---|---|
| Language | UI text English; recipe names and content shown exactly as in the catalogue (no translation, no trimming); `lang="nl-BE"` on recipe content elements. |
| IDs | Recipe reference is the catalogue `@id` string. Planned-meal id is UUID v4. |
| Dates | `YYYY-MM-DD` for calendar dates; ISO-8601 UTC for instants; week label `YYYY-Www` (for example `2026-W53`). |
| Errors | The domain returns named error codes; only the UI turns them into English messages. Messages name the cause ("Recipe is unknown", "Date is outside the open week"). |
| Mutation | Only the plan service writes planned meals. Nothing writes to recipes. |
| Source link | `isBasedOn` is rendered as text, not an `<a>`, and never fetched (INV-4). |
| Network | No `fetch` to anything but the same origin. No CDN scripts or web fonts. |
| Logging and config | `console` only, no personal data. Config only through environment variables `PORT` and `CATALOGUE_DIR`. |
| Tests | Next to the code they cover; test names carry the REQ ID they prove. |

## Stack

| Name | Version |
|---|---|
| Node.js (local server and tests) | 22.23.4 (read from this machine) |
| Server | Node built-in `node:http` and `node:fs`; zero npm dependencies |
| Client | Plain HTML, CSS and ES modules; zero build step; zero npm dependencies |
| Browser storage | IndexedDB (a browser standard, no package) |
| Unit and integration tests | Node built-in `node:test` with `node:assert` |
| Persistence restart test | A locally installed Chromium-based browser (Edge or Chrome) driven by command line with a fixed `--user-data-dir`; see below |

Versions of Node were verified on the machine; browser versions were not checked. No web check was run for this spine. [ASSUMPTION: A-S6] Rejected: a framework, a bundler or SQLite. Each needs an install the locked-down laptop may block and adds nothing to any OKR.

## Structural seed and operations

**Deployment:** none beyond the developer's machine. Start with `node bff/server.js`, then open `http://localhost:4173`. The server binds `127.0.0.1` only.

**Operational envelope:** one user, one browser, 11 recipes, tens of planned meals. No SLO, scaling, backup or spend cap applies. OKR timings (3 min, 30 s) are bounded by local reads that complete in milliseconds. No metered dependency, no AI component, so no eval or probabilistic boundary applies.

**Pre-ship verification gates:** the tests below must pass, and the demo script from the brief (6 steps and one invalid selection) must be run once by someone other than the builder.

**Directory scaffold** (folders follow [AGENTS.md](../../../AGENTS.md); created by the developer when first needed). [ASSUMPTION: A-S7]

```
bff/                      local read-only catalogue server (+ static file serving)
  server.js
  server.test.js
mobile-app/               the browser client (named after the AGENTS.md slot; it is a web app)
  index.html
  src/
    domain/               weeks.js, validate.js, planService.js  (+ *.test.js beside each)
    ports/                catalogueReader.js, planStore.js
    adapters/             httpCatalogue.js, indexedDbPlanStore.js, memoryPlanStore.js
    ui/
```

**Core entities** (names and relationships only)

```mermaid
erDiagram
  RECIPE ||--o{ PLANNED_MEAL : "referenced by @id"
  PLANNED_MEAL }o--|| ISO_WEEK : "derived from date"
```

## How to test persistence

| Level | What it proves | How |
|---|---|---|
| Unit | Week maths, including 3 Jan 2027 in 2026-W53; validation errors | `node --test` on pure functions, no browser |
| Contract | Both plan-store adapters obey one test suite: save, read by week, failed write leaves prior data (INV-5), same id twice gives one record | One shared test file run against `memoryPlanStore` in Node; the same file loaded in the browser against `indexedDbPlanStore` |
| Server | Catalogue is GET only, never lists `pending/`, makes no outbound call, returns 404 for an unknown id | `node --test` against `bff/server.js` on an ephemeral port |
| Restart (REQ-13) | A saved meal survives a full browser quit | Start a Chromium-based browser with a fixed `--user-data-dir` in a normal (non-private) profile, save a meal, quit the browser process, start it again with the same profile and the same URL, read the week. Run by script where the browser allows it, otherwise by hand from the demo script |

A private or incognito window is never a valid restart test (PRD, edge cases).

## Capability map

| PRD story (proposed by John, owned by Sofia) | Where it lives | Governing decisions |
|---|---|---|
| S1 — Schedule a recipe in a week | `domain/`, `ui/`, `adapters/indexedDbPlanStore.js`, `bff/` list endpoint | AD-1, AD-3, AD-4, AD-5, AD-6, AD-7 |
| S2 — Come back and cook | `ui/` details view, `bff/` recipe endpoint, export | AD-2, AD-3, AD-8, AD-9 |
| S3 — Change plans (slice 2) | Plan service `move` and `remove`, same transaction rule | AD-4, AD-6, AD-7 |

## Explicitly deferred decisions

| Deferred | Owner | Trigger to revisit |
|---|---|---|
| Several meals on one day; same recipe twice on one day (OQ-1, OQ-2) | Mary and team, then Sofia in story S1 | Before S1 is approved. The model allows any answer; the rule changes in `validatePlannedMeal` only. My lean: allow several meals per day, allow the same recipe twice on different days only (REQ-17), reject the same recipe twice on one day. |
| Past dates (OQ-6, A-2) | Team | Before S1 is approved. Lean: allow, no flag. One-line change in `validatePlannedMeal`. |
| Visual design, layout, copy | Sally (UX) | Before S1 is approved |
| How the demonstration-only invalid submit is exposed (UJ-2) | Sofia and Amelia | Story preparation. It shall call the plan service (AD-6), for example a query-string or a hidden dev panel. |
| Slice 2 move/remove detail (REQ-23 to REQ-25) | Sofia and Winston | After S1 and S2 are verified |

## Open questions

| ID | Question | Who can answer | Needed by |
|---|---|---|---|
| OQ-A1 | Does the team accept browser-only storage with JSON export (AD-1, AD-8), or want a server-side file? | Vijay and team | Before story S1 starts |
| OQ-A2 | Is a locally installed Chromium-based browser available on the workstation for the scripted restart test? | Vijay | Before S2 is built |
| OQ-A3 | Is the folder split `bff/` + `mobile-app/` acceptable for a web app, or should this be one folder? | Vijay and facilitator | Before the first code is written |
| OQ-A4 | Need to confirm OQ-3 lean (idempotent confirmation id) alongside Mary's OQ-2/OQ-4 answer. | Mary and team | Before S1 is approved |

## Assumptions

- **A-S1 — No stored meal-plan record:** The plan for a week is derived from planned meals. Departs from the information model's "meal plan" entity, which says it is business information, not a schema.
- **A-S2 — Browser-local storage:** Chosen over a server file because it needs no second runtime.
- **A-S3 — Keep REQ-19:** `createdAt` stays (A-4 in the PRD accepted).
- **A-S4 — Double-save idempotent by confirmation id:** My lean for OQ-3.
- **A-S5 — JSON export answers OQ-8:** The pilot reads exported plan data.
- **A-S6 — No web version check:** Browser versions and web docs were not looked up; Node version was read locally.
- **A-S7 — Folder names:** `bff/` and `mobile-app/` follow the AGENTS.md slots, so teammates do not need to invent new ones.
- **Inherited from the PRD:** A-1 (bands), A-2 (past dates), A-3 (missing recipe and empty catalogue).
