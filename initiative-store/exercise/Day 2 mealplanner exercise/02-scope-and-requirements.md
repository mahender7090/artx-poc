# Scope and high-level business requirements

**Customer:** Someone who wants to decide what to cook on several days this week. Use one simulated customer for the exercise.

| ID | The customer needs to be able to... | Product result |
|---|---|---|
| R1 | See the days of a selected week and what is planned on each day. | KR1, KR2 |
| R2 | Browse the supplied recipes and schedule a chosen recipe on a day in that week. | KR1 |
| R3 | Leave the planner, return to the same week and see their saved meals on the correct days. | KR2, KR3 |
| R5 | Open a planned meal and see its recipe details: name, category, yield, ingredients and preparation steps. | KR1, KR2 |
| R4 | Change their mind by moving or removing a planned meal without changing the original recipe. | Supports continued use, KR3 |

**First slice to build:** R1 to R3 and R5 for one recipe on one date, including persistence across a page reload or app restart, and opening that planned meal to see its recipe details. Demonstrate a second planned meal if time permits. The full product requirement supports several meals; the first demo need not cover every case.

**About R5:** the details are read from the catalogue at the moment they are shown, using the planned meal's recipe `@id`. They are never copied into the plan. The catalogue has no recipe images, so the details are text only. Showing a recipe's source (`isBasedOn`) as text is allowed; following or fetching that link is not.

**Next slice to refine:** R4. Write the story and discuss its acceptance criteria. Build it only after the first slice is verified.

**Working assumptions** (settled for the exercise, so nobody has to rediscover them):

- **Today.** The planner's "today" is the device clock, read in the Europe/Brussels time zone. The planner opens on the week that contains today.
- **Weeks.** A week is identified by its ISO year-week, Monday to Sunday. Around New Year that matters: 1, 2 and 3 January 2027 belong to week 2026-W53, not to 2027-W01.
- **Reaching the demo week.** The demo week of 4 January 2027 is usually not the current week, so R1 includes a simple way to step to the previous or next week. Do not hard-code the demo week.
- **Restart.** For R3, a restart means fully quitting the browser or app and opening it again in a normal window at the same address. A private or incognito window does not count, because it discards stored data when it closes.
- **Language.** Screen text is in English for the workshop. Recipe names and recipe content stay exactly as they are in the catalogue, in Dutch.
- **Workstation.** Assume a locked-down work laptop where installing packages or unsigned tools may be blocked. Prefer a solution that needs no installs beyond what is already present.

**Out of scope:** recipe authoring, generated meal plans, recommendations, allergy or nutrition advice, real login, household sharing, shopping lists, checkout, live recipe services and production deployment. Teams choose the UI and local storage approach during design and architecture.
