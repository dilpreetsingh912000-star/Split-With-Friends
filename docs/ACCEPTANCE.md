# Acceptance checks: Split with friends, version 1

The app passes only if all of these are true.

1. **Who pays whom.** Trip "Goa", friends Asha, Ravi, Meera. Asha pays 3000 for the hotel and Ravi pays 600 for dinner, both split between all three. I should see: Meera pays Asha 1200, Ravi pays Asha 600.
2. **Empty trip.** When I create a trip and add no expenses, I should see a total of ₹0, "No expenses yet" and an "Add expense" button.
3. **Only some friends.** When Asha pays 900 for a cab split between only Asha and Ravi, I should see: Ravi pays Asha 450, and Meera shown as "Settled".
4. **Leftover rupee.** When Asha pays 100 split between all three, I should see "₹33–₹34 each", then Asha owed ₹66, and Ravi and Meera owing ₹33 each.
5. **Mark as paid.** When I mark Meera's payment as paid, I should see it move to "Paid". When I tap "Undo", I should see it come back.
6. **Fix a mistake.** When I change Goa's dinner from 600 to 900, I should see Meera owing ₹1,300 and Ravi ₹400. When I delete the dinner, I should see each of them owing ₹1,000.
7. **Come back later.** When I reload the app and open "My trips", I should see my trips and their totals still there.
8. **Wrong input.** When I leave the trip name blank, or type 10.5 as an amount, I should see a message telling me what to fix, and nothing should be saved.
