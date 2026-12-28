# Team assignment | Work through BMAD together

**Outcome:** One team, one set of decisions and one verified Mealplanner slice. Use the agent names and workflow commands from your installed BMAD version; the stages below describe the work, not commands to paste.

| Stage | BMAD agent and responsibility | Team checkpoint |
|---|---|---|
| 0. Kick off | **Sofia, Product Owner:** Use the supplied Epic and scope to propose the first slice, what is out of scope and what the demo must show. Start the shared board. | Confirm the first slice: choose a recipe, schedule it and find it after reopening the week. Moving or removing a meal comes later. |
| 1. Analyse | **Mary, Business Analyst:** Review the supplied Lean Business Case and hypothesis. Identify research questions and refine the business rules into examples. Do not rewrite the case unless a gap matters to the exercise. | Agree which questions need answers before the first story. Record decisions and assumptions. |
| 2. Define the product | **John, Product Manager:** Turn the brief and Mary's findings into a concise PRD and requirements, showing which brief requirement (R1-R5) each new requirement comes from. Distinguish the first slice from later work and describe how the product hypothesis could be tested. | Confirm the requirements still serve the customer outcome and key results. |
| 3. Design the experience | **Sally, UX Designer:** Sketch the empty week, recipe and date selection, save confirmation, the recipe details of a planned meal, return to the plan and one error state. | Walk through it as a customer. Check that the selected date and recipe are unambiguous. |
| 4. Design the solution | **Winston, Architect:** Propose how to read the local catalogue, reference recipes, show a planned meal's recipe details without copying them, and persist the plan. Record one trade-off and how to test persistence. | Keep recipes separate from planned meals. Do not add live integrations. |
| 5. Slice and refine | **Sofia, Product Owner:** Slice the Epic into stories, order them on the board and prepare the first story with traceable acceptance criteria. Include a happy path and a negative case. | Approve the story and criteria before coding. Keep move/remove as a separate story. |
| 6. Build and review | **Amelia, Developer:** Write failing tests first, build the approved slice and run the tests. Use a fresh review session for code review and have a teammate who did not drive the build check the evidence. | Review the demo against the agreed criteria, update Sofia's board and record anything not verified. |

**How to collaborate:** Use one shared workspace. Rotate the person driving Claude Code between stages. Have someone else review each output against the brief. Keep a single decision log with the question, decision and reason. Hand the approved output to the next agent rather than restarting from scratch.

**Model and effort:** Use the most capable model you have for the stages that make decisions, and keep effort at medium or higher there. Lighter settings are fine for mechanical work. Names are by role, not version, because model lineups change.

| Stage | Suggested setting | Why |
|---|---|---|
| 1 Analyse, 2 Define the product, 4 Design the solution | Most capable model, high effort | Finding gaps and rule collisions is the work |
| 5 Slice and refine | Most capable model, high effort | Acceptance criteria that a wrong build can still pass are the costliest defect |
| 6 Review | A fresh session, high effort, ideally a different model from the builder's | An independent reader catches what the builder cannot see |
| 0 Kick off, 3 Design the experience, 6 Build | A capable model, medium effort | Mostly following decisions already settled |

Record the model and effort used for each stage in the decision log, so the debrief can compare like with like.

**Demo:** Open the week of 4 January 2027, schedule *Pompoenrisotto met pecorino* for Tuesday 5 January, open it to show its ingredients and steps, reload or restart, and show that the meal is still there. Also show one invalid selection that does not change the saved plan. If the design makes an invalid selection impossible to click, which is a good design outcome, the team adds a demonstration-only way to submit one rather than dropping this step. The dates and recipe are sample inputs, not hard-coded app behaviour.

**Bring to the debrief:** The brief or PRD, journey sketch, architecture decision, approved story, test evidence, and one example of a team decision that changed an agent's proposal. A verified small slice is better than a larger unverified app.

**First prompt:** Read `README.md`, `CLAUDE.md` and the numbered exercise files. Start with Sofia, the BMAD Product Owner. Ask her to propose the first slice, exclusions and what the demo must show. Wait for the team to confirm. Then hand off to Mary to refine the business rules and examples needed for the first story. Use the bundled catalogue. Do not design or code the app yet.
