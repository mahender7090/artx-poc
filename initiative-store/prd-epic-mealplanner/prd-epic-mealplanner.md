---
title: "Xtra Mealplanner: plan my week (Epic PRD)"
template: prd-epic
label: "Epic PRD"
version: 1.2.0
status: draft
created: 2026-12-28
updated: 2026-12-28
author: Vijay Kumar (Product Manager, Team lunchbox)
sources:
  - initiative-store/exercise/Day 2 mealplanner exercise/01-lean-business-case.md
  - initiative-store/exercise/Day 2 mealplanner exercise/02-scope-and-requirements.md
  - initiative-store/exercise/Day 2 mealplanner exercise/03-information-model.md
  - initiative-store/exercise/Day 2 mealplanner exercise/04-business-rules.md
  - initiative-store/exercise/Day 2 mealplanner exercise/05-customer-journey.md
  - initiative-store/exercise/Day 2 mealplanner exercise/06-team-assignment.md
  - initiative-store/exercise/Day 2 mealplanner exercise/CLAUDE.md
---

# Xtra Mealplanner: plan my week (Epic PRD)

## Table of Contents

- [Context](#context)
- [Invariants](#invariants)
- [Journeys and flows](#journeys-and-flows)
- [Requirements](#requirements)
- [Rules, edge cases and failure modes](#rules-edge-cases-and-failure-modes)
- [Instrumentation](#instrumentation)
- [Seams](#seams)
- [Chunky story slice map](#chunky-story-slice-map)
- [Open questions](#open-questions)
- [Assumptions](#assumptions)

## Context

No parent PRD exists. This is a standalone epic, and the Xtra workshop brief is its source.

**Problem.** A customer can find a recipe on Xtra, but cannot record "Tuesday we eat this". They keep notes elsewhere and lose the plan. Planning must prove useful on its own, before shopping lists or checkout.

**Who.** One simulated customer who wants to decide what to cook on several days this week.

**Hypothesis.** A simple weekly view, where the customer schedules recipes and returns to them, makes deciding what to cook easier.

**Key results.** The brief sets one target per result. It calls them proposed validation targets, not current results.

| ID | Key result | Passable | Good (brief target) | Excellent | How measured |
|---|---|---|---|---|---|
| OKR-1 | Participants schedule three meals on different days within three minutes, unaided | 6 of 10 [ASSUMPTION: A-1] | 8 of 10 | 10 of 10 [ASSUMPTION: A-1] | Observed first-use task from the weekly view |
| OKR-2 | Participants reopen the plan and name what is planned on a given day within 30 seconds | 7 of 10 [ASSUMPTION: A-1] | 9 of 10 | 10 of 10 [ASSUMPTION: A-1] | Separate retrieval task after closing the planner |
| OKR-3 | Week-one planners who also schedule a meal for the following week | 3 of 10 [ASSUMPTION: A-1] | 4 of 10 | 6 of 10 [ASSUMPTION: A-1] | Two-week pilot count; early signal only |

The exercise demo shows the behavior behind OKR-1 and OKR-2. It does not prove the targets or measure OKR-3.

**Nouns.** *Meal plan*: one customer's plan for one ISO week. *Planned meal*: a decision to cook one recipe on one date; it has its own identity and refers to one recipe by `@id`. *Recipe*: a read-only catalogue item with `@id`, name, category, yield, ingredients and preparation steps.

**In scope.** Slice 1 (first demo): R1, R2, R3, R5. Slice 2 (later): R4.

**Out of scope.** Recipe authoring, generated plans, recommendations, allergy or nutrition advice, real login, household sharing, shopping lists, checkout, live recipe services, production deployment, recipe images, following the recipe source link. [ASSUMPTION: A-2] Dates in the past are not blocked or flagged by this PRD (see OQ-6).

**Traceability to the brief.**

| Brief requirement | Customer need | Requirements here | Slice |
|---|---|---|---|
| R1 | See the days of a week and what is planned | REQ-01 to REQ-05, REQ-20 | 1 |
| R2 | Browse recipes and schedule one on a day | REQ-06 to REQ-12, REQ-17, REQ-18 | 1 |
| R3 | Return to the same week and see saved meals | REQ-13, REQ-14, REQ-21 | 1 |
| R5 | Open a planned meal and see recipe details | REQ-15, REQ-16, REQ-22 | 1 |
| R4 | Move or remove a planned meal | REQ-23 to REQ-25 | 2 (after slice 1 is verified) |

## Invariants

- **INV-1 — Catalogue is read-only:** The Mealplanner shall not change any recipe record.
- **INV-2 — Reference, never copy:** The Mealplanner shall store only the recipe `@id` with each planned meal and no recipe content.
- **INV-3 — ISO week, Monday to Sunday:** The Mealplanner shall identify a week by its ISO year-week, running Monday to Sunday (BR1). Example: 1, 2 and 3 January 2027 belong to week 2026-W53.
- **INV-4 — Local only:** The Mealplanner shall not call any external service, including recipe source links.
- **INV-5 — Last saved plan stays intact:** IF a save fails, THEN the Mealplanner shall leave the last saved plan unchanged (BR5).

## Journeys and flows

**UJ-1 — Plan Tuesday's dinner and find it again.** Demo journey. *Anna* (simulated customer) wants to decide what to cook on a few days before the weekly shop.

1. Anna opens the planner on 28 December 2026. It shows the current week with seven empty days; she steps forward to the week of Monday 4 January 2027 (REQ-01, REQ-02, REQ-03, REQ-04).
2. She browses the recipes and chooses *Pompoenrisotto met pecorino* (REQ-06).
3. She picks Tuesday 5 January. The planner shows the chosen recipe and date before she confirms (REQ-08).
4. She confirms. The planner shows *Pompoenrisotto met pecorino* on Tuesday 5 January in the open week (REQ-07, REQ-11, REQ-05).
5. She opens the planned meal and sees category, yield, ingredients and steps, read from the catalogue (REQ-15).
6. She quits the browser, reopens it at the same address, steps to the week of 4 January, and the meal is still on Tuesday (REQ-13, REQ-14).

**Value moment:** Step 6. The choice made earlier is on the right day without any note-keeping.

**UJ-2 — An invalid selection changes nothing.** Anna submits a date outside the open week, or a recipe `@id` that is not in the catalogue. The planner saves nothing, says what went wrong, and the week still shows the same saved meals (REQ-09, REQ-10, REQ-12). In the demo, a demonstration-only way to submit such a selection exists if the normal screen cannot produce one.

**UJ-3 — Plans change (slice 2, later).** Anna moves a meal from Tuesday to Wednesday, or removes it. Only that entry changes (REQ-23 to REQ-25).

**Alternate flows.** An empty day is valid; Anna can plan one meal and fill the rest later (REQ-03). She can plan the same recipe on two different dates (REQ-17). There are no role or permission differences.

```mermaid
flowchart LR
  A[Open week] --> B[Choose recipe]
  B --> C[Choose date]
  C --> D{Valid?}
  D -- yes --> E[Save]
  E --> F{Saved?}
  F -- yes --> G[Show updated week]
  F -- no --> H[Message, plan unchanged]
  D -- no --> H
  G --> I[Open planned meal: recipe details from catalogue]
  G --> J[Reopen week later: same meals, same days]
```

## Requirements

Slice 1 unless marked. IDs `REQ-nn`; the brief requirement or rule each one comes from is in brackets.

**See the week (R1)**

- **REQ-01 — Opens on current week:** WHEN the customer opens the Mealplanner, the Mealplanner shall display the week that contains today, taken from the device clock in the Europe/Brussels time zone. [R1]
- **REQ-02 — Seven days labelled:** The Mealplanner shall display the seven days of the open week, Monday to Sunday, each with its date, and the ISO year-week of the open week. [R1, BR1]
- **REQ-03 — Empty day valid:** WHILE a day has no planned meal, the Mealplanner shall display that day as empty. [R1, BR3]
- **REQ-04 — Step between weeks:** WHEN the customer selects previous week or next week, the Mealplanner shall display the adjacent ISO week. [R1]
- **REQ-05 — Meals on their days:** The Mealplanner shall display each planned meal of the open week on its date, with the recipe name from the catalogue. [R1, R3]

**Schedule a recipe (R2)**

- **REQ-06 — Recipe list:** The Mealplanner shall list every recipe in the catalogue by name. [R2]
- **REQ-07 — Save planned meal:** WHEN the customer confirms a selected recipe and a selected date inside the open week, the Mealplanner shall save a planned meal with its own identity, the recipe `@id` and the date. [R2, BR4, INV-2]
- **REQ-08 — Show selection before saving:** WHILE the customer has selected a recipe and a date, the Mealplanner shall display the selected recipe name and the selected date before confirmation. [R2]
- **REQ-09 — Unknown recipe rejected:** IF the selected recipe `@id` is not in the catalogue, THEN the Mealplanner shall not save the meal and shall display a message that names the recipe as unknown. [BR2]
- **REQ-10 — Date outside week rejected:** IF the selected date is outside the open week, THEN the Mealplanner shall not save the meal and shall display a message that names the date as outside the week. [BR1]
- **REQ-11 — Show saved meal:** WHEN a save succeeds, the Mealplanner shall display the planned meal on its saved date in the open week. [BR5]
- **REQ-12 — Failed save not shown as saved:** IF a save fails, THEN the Mealplanner shall display a failure message and shall not display the meal as saved. [BR5, INV-5]
- **REQ-17 — Same recipe on different dates:** The Mealplanner shall allow the customer to save the same recipe on different dates, each as a separate planned meal. [BR4]
- **REQ-18 — Language:** The Mealplanner shall display screen text in English and recipe names and content exactly as written in the catalogue. [brief assumptions]

**Return later (R3)**

- **REQ-13 — Saved meals survive restart:** WHEN the customer reopens a week after a page reload or after fully quitting and reopening the browser at the same address in a normal window, the Mealplanner shall display every saved planned meal of that week on its saved date. [R3, BR5]
- **REQ-14 — Works offline:** The Mealplanner shall keep and read the plan on the device without a network connection. [R3, INV-4]

**Open a planned meal (R5)**

- **REQ-15 — Recipe details live:** WHEN the customer opens a planned meal, the Mealplanner shall display the recipe name, category, yield, ingredients and preparation steps, read from the catalogue by the stored `@id` at that moment. [R5, INV-1, INV-2]
- **REQ-16 — Source as text:** WHERE the recipe has a source (`isBasedOn`), the Mealplanner shall display the source as plain text. [R5, INV-4]
- **REQ-22 — Recipe missing at display:** IF the stored `@id` of a planned meal is not found in the catalogue when the customer opens it, THEN the Mealplanner shall display a message that the recipe details are unavailable and shall keep the planned meal in the plan. [R5, BR2] [ASSUMPTION: A-3]

**Measurement (slice 1)**

- **REQ-19 (OKR-1) — Record creation time:** WHEN the Mealplanner saves a planned meal, the Mealplanner shall store the time of saving with that planned meal. [ASSUMPTION: A-4]
- **REQ-20 (OKR-2) — Plan visible without extra steps:** WHEN the customer opens a week, the Mealplanner shall display all planned meals of that week without further selection. [R1]
- **REQ-21 (OKR-3) — Keep meals for the pilot:** The Mealplanner shall keep every saved planned meal until the customer removes it. [R3]

**Change plans (R4, slice 2, built only after slice 1 is verified)**

- **REQ-23 — Move a meal:** WHEN the customer moves a planned meal to another date inside the same week, the Mealplanner shall change only the date of that planned meal. [R4, BR6]
- **REQ-24 — Remove a meal:** WHEN the customer removes a planned meal, the Mealplanner shall delete only that planned meal. [R4, BR6]
- **REQ-25 — Recipe and other meals untouched:** WHEN the customer moves or removes a planned meal, the Mealplanner shall leave the recipe record and all other planned meals unchanged. [BR6, INV-1]

## Rules, edge cases and failure modes

| Case | What the product does | Requirement |
|---|---|---|
| New week, no meals | Seven empty days shown | REQ-03 |
| Date is Monday or Sunday of the open week | Accepted | REQ-07 |
| Date is the day before Monday or after Sunday | Rejected, message, nothing saved | REQ-10 |
| 1 to 3 January 2027 | Shown in week 2026-W53, not 2027-W01 | INV-3, REQ-02 |
| Recipe `@id` unknown | Rejected, message, nothing saved | REQ-09 |
| Storage unavailable or write fails | Failure message, meal not shown as saved, last saved plan intact | REQ-12, INV-5 |
| Private or incognito window | Not a valid restart test; data is discarded on close | REQ-13 |
| Same recipe on different dates | Two planned meals | REQ-17 |
| More than one meal on one day | **Open**, not decided | OQ-1 |
| Same recipe twice on the same day | **Open**, not decided | OQ-2 |
| Save pressed twice | **Open**, not decided | OQ-3 |
| Stored recipe no longer in catalogue | Message, meal kept | REQ-22 |

## Instrumentation

How the hypothesis could be tested with customers. The exercise runs only the demonstration of the behavior; the pilot below is how a team would test it.

| Key result | Signal | Read by | Where read |
|---|---|---|---|
| OKR-1 | Observer times the first-use task; saved-meal times (REQ-19) cross-check it | Product manager, from sessions with 10 participants | Moderated session notes and stored times |
| OKR-2 | Observer times the retrieval task after the planner is closed; REQ-20 and REQ-13 make the answer visible on opening | Product manager | Moderated session notes |
| OKR-3 | Count of pilot participants with planned meals in two consecutive ISO weeks (REQ-21) | Product manager | Plan data after two weeks |

A hypothesis test passes when OKR-1 and OKR-2 reach at least Good in one session round, and OKR-3 reaches at least Passable in the two-week pilot. [ASSUMPTION: A-1]

## Seams

| Other side | What this epic needs or offers | Owner | If unavailable |
|---|---|---|---|
| Bundled recipe catalogue (`data/recipes/*.recipe.jsonld`) | Needs read access to recipe `@id`, name, category, yield, ingredients, steps, `isBasedOn`. Offers nothing back; read-only. | Exercise brief (fixed) | REQ-22 for a single missing recipe; REQ-06 shows an empty list message if the whole catalogue cannot be read [ASSUMPTION: A-3] |
| Pending recipes (`data/pending/`) | Not used; not loaded | Exercise brief | Not applicable |
| Device storage | Needs durable local storage that survives a browser restart | Architect to decide | REQ-12 |

## Chunky story slice map

Proposed for Sofia (Product Owner) to confirm; she owns the final slicing.

| Story | Outcome | Journey beats | Slice |
|---|---|---|---|
| S1 — Schedule a recipe in a week | The customer sees a week, chooses a recipe and date, saves it and sees it on that day; invalid or failed saves change nothing | UJ-1 steps 1 to 4, UJ-2 | 1 |
| S2 — Come back and cook | The customer reopens the week after a restart, sees the same meal on the same day, and opens it to read ingredients and steps | UJ-1 steps 5 and 6 | 1 |
| S3 — Change plans | The customer moves or removes a meal; nothing else changes | UJ-3 | 2 |

**100% REQ coverage matrix**

| Story | Requirements, measurements and invariants owned |
|---|---|
| S1 | REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-08, REQ-09, REQ-10, REQ-11, REQ-12, REQ-17, REQ-18, REQ-19 (OKR-1), REQ-20 (OKR-2); INV-2, INV-3, INV-5 |
| S2 | REQ-13, REQ-14, REQ-15, REQ-16, REQ-21 (OKR-3), REQ-22; INV-1, INV-4 |
| S3 | REQ-23, REQ-24, REQ-25 |

Uncovered items: none. Each of the 25 requirements and 5 invariants appears once as an owner. Stories S1 and S2 may split further if Sofia finds S1 too large to verify in one pass; the brief's rule "a verified small slice beats a larger unverified app" applies.

## Open questions

| ID | Question | Owner | Needed by | Blocks |
|---|---|---|---|---|
| OQ-1 | Can one day hold more than one planned meal? Base the answer on the catalogue (categories such as starter, main, dessert), not habit. | Mary (analyst), team confirms | Before story S1 is approved | REQ-05, REQ-07, REQ-11 |
| OQ-2 | Is the same recipe twice on the same day allowed? | Mary, team confirms | Before S1 is approved | REQ-07, REQ-17 |
| OQ-3 | What happens when Save is pressed twice (one meal or two)? | Mary, team confirms | Before S1 is approved | REQ-07, REQ-12 |
| OQ-4 | Check OQ-2 and OQ-3 against each other: if the same input arrives twice, how does the product tell a double-click from a deliberate second meal, and who decides? | Mary, team decides | Before S1 is approved | REQ-07 |
| OQ-5 | Which of these decisions does the first story need, and which can wait? | Sofia and Mary | Story preparation | S1 scope |
| OQ-6 | May a customer plan a meal on a date earlier than today? The brief is silent. | Team | Before S1 is approved | REQ-07, REQ-10 |
| OQ-7 | Should key-result bands (Passable, Good, Excellent) be kept as proposed in A-1, or reduced to the brief's single targets? | Vijay (PM) | Before the pilot design | OKR-1 to OKR-3 |
| OQ-8 | Does the pilot read the plan data directly (REQ-19, REQ-21) or does the team measure by observation only? | Vijay and Winston (architect) | Before architecture is agreed | REQ-19, REQ-21 |

## Assumptions

Decisions taken by the PM agent without the person confirming; each stays open until Vijay confirms it.

- **A-1 — Bands and pass rule:** The brief gives one target per key result. Passable and Excellent values, and the rule that the hypothesis passes at Good for OKR-1 and OKR-2 and at Passable for OKR-3, are proposed here. See OQ-7.
- **A-2 — Past dates:** The PRD does not block or flag past dates because the brief says nothing. See OQ-6.
- **A-3 — Missing-recipe and empty-catalogue handling:** REQ-22 and the empty-list message are inferred from BR2 and the "show a clear message" journey rule.
- **A-4 — Stored save time:** REQ-19 adds one attribute to a planned meal so a pilot can cross-check the first-use timing. It goes beyond the brief's information model and the architect may reject it. See OQ-8.
- **A-5 — Template and location:** The Epic PRD template was chosen because the brief describes one capability. The file sits in a standalone folder because no initiative existed; Sofia may move it into an initiative.
