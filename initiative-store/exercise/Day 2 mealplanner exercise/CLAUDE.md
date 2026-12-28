# Instructions for Claude Code and BMAD agents

- Read `README.md` and the numbered Markdown files before proposing changes. They are the exercise inputs, not finished BMAD deliverables.
- Start with **Sofia (Product Owner)** using the workflow available in this BMAD installation. Ask Sofia to propose the first slice, exclusions and demo outcome from the supplied brief. Wait for the team to confirm the decision before handing off to **Mary (Business Analyst)**. Do not write application code before the team approves a story and its acceptance criteria.
- Use the roles in `06-team-assignment.md`: Mary for research and the business case, John for the PRD and requirements, Sofia for slicing and the board, Sally for UX, Winston for architecture, and Amelia for build and code review. Sofia returns after design and architecture to prepare the first story. Agents propose; participants confirm decisions.
- Treat scope and starting rules as the workshop brief. Put unresolved business questions and proposed answers in a shared decision log. Do not silently turn a suggestion into a rule.
- Use only the bundled `data/recipes/*.recipe.jsonld` catalogue. Read recipe data locally, treat it as read-only, and use `@id` to reference a recipe. Do not fetch recipe URLs or load `data/pending/`.
- Keep the implementation local. Do not add real authentication, customer data or external integrations.
- Write and run acceptance tests before implementation. Show the failing check, the passing check, and any unverified behaviour. Ask someone other than the builder to review the result.
