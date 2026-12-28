# Starting business rules

These rules are enough to begin analysis. The analyst should turn the rules needed for the first story into examples and confirm them with the team.

| ID | Rule |
|---|---|
| BR1 | A week runs Monday through Sunday. A meal's date must belong to the week it is added to. |
| BR2 | A planned meal must refer to a recipe in the supplied catalogue. If the selection is invalid, do not save it; tell the customer what happened. |
| BR3 | Empty days are valid. A customer can start with one meal and fill the rest later. |
| BR4 | A customer can intentionally plan the same recipe on different dates. Each planned meal has its own identity. |
| BR5 | Once a meal is saved, reopening the same week shows it on the saved date. If saving fails, do not show it as saved. |
| BR6 | Moving or removing a planned meal affects only that entry. It does not edit the recipe or other meals. |

**Questions for the analyst:**

1. Can a day contain more than one planned meal? Base the answer on the supplied catalogue, not on habit.
2. Is the same recipe twice on the same day allowed?
3. What should happen if the customer presses Save twice?
4. Check your answers to 2 and 3 against each other. For each, write down exactly what the planner receives and what it should store. If two answers ask for different outcomes from the same input, say how the product tells the cases apart, and who on the team decides.
5. Which of these decisions does the first story need, and which can wait?

Record agreed answers with a worked example on real catalogue data, including the first and last day of a week and the days just outside it. Do not let an agent silently choose a rule.
