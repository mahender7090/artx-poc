# Information model

A **meal plan** is one customer's plan for one calendar week. It can be empty or contain several **planned meals**. A planned meal is a decision to cook one recipe on one date in that week. A **recipe** is a reusable catalogue item; it is not itself a meal on the calendar.

| Item | What it needs to know | Relationship |
|---|---|---|
| Meal plan | Which week it covers, and whose plan it is. Use one simulated customer. | Contains zero or more planned meals. |
| Planned meal | Its own identity, its date and the chosen recipe reference. | Belongs to one plan and refers to one recipe. |
| Recipe | Its stable `@id`, name, category, yield, ingredients and preparation steps. | One recipe can be referenced by multiple planned meals. |

The recipe records are the JSON-LD files in `data/recipes/`. Use `@id` to look up the recipe and `name` to display it. Store the recipe reference with the planned meal; do not copy the ingredient list into the plan or edit the recipe when a meal moves.

**Storing is not showing.** When the customer opens a planned meal, the planner looks up its recipe by `@id` and shows the catalogue's name, category, yield, ingredients and preparation steps. That display reads the catalogue; it does not copy anything into the plan. The recipe files carry no image field, so there is no picture to show.

**Example:** In the week starting Monday 4 January 2027, a customer plans *Pompoenrisotto met pecorino* for Tuesday 5 January. The Tuesday entry points to `urn:xtra:mealplanner:fixture:libelle-lekker-1991`. If they also plan it for Thursday, that is a second planned meal with the same recipe reference. The recipe remains one record.

This describes the business information, not a database schema. The team decides how to store and retrieve it.
