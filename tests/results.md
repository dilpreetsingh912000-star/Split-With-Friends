# Test results, version 1 (28 December 2026)

Run automatically in Microsoft Edge at phone size (390 px wide). All 23 checks passed.

- Create a trip: name required, duplicate friend names refused, friends can be added later.
- Expenses: add, edit, delete; paise refused; ₹100 among 3 shows ₹33–₹34 each.
- Balances: whole rupees and always add up to zero.
- Settle up: at most one transfer fewer than the number of people; mark as paid and undo work.
- 3,000 random groups all settled exactly to zero.
- Trips are still there after reloading; an unknown trip shows "Trip not found".
- No page errors and no sideways scrolling.

Screens were also compared by eye with `design/`.

## Not tested yet
- A real phone.
- Safari (iPhone).
