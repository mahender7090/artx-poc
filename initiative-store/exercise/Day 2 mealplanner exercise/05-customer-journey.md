# Customer journey | Decide what to cook this week

**Situation:** A customer wants to decide what to cook on a few days before doing the weekly shop. They have not decided every meal yet.

**Actors:** The customer chooses and schedules meals. The Mealplanner shows the week and keeps the choices. The bundled recipe catalogue supplies recipes; it does not own the plan.

| Moment | What the customer does | What the planner needs to make clear |
|---|---|---|
| See the week | Opens the planner and checks which days still need a meal. | Which week is open and what is already planned. |
| Choose a meal | Browses recipes and chooses one that looks suitable. | Which recipe is selected and which day it will go on. |
| Save it | Confirms the date and adds the meal. | Whether the meal was saved, and where it appears. |
| Check the recipe | Opens a planned meal to see what it takes to cook. | Which recipe it is, how many it serves, the ingredients and the steps. |
| Return later | Reopens the week to check what to cook. | The same meal is still on the same day. |
| Change plans | Moves or removes a meal when plans change. | What changed and which other meals were left alone. |

**High-level process:** Open week, choose recipe, choose date, validate, save, show updated week. Opening a planned meal shows its recipe details from the catalogue. On return, retrieve the saved plan. If a date or recipe is invalid, or the save fails, show a clear message and leave the last saved plan intact. The team designs the screens and decides the order of selection.
