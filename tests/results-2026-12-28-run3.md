# Acceptance test, 2026-12-28

Checks are listed in docs/ACCEPTANCE.md. Screenshots: screenshots/2026-12-28-run3/

1. PASS - Who pays whom: Meera pays Asha 1200 and Ravi pays Asha 600, nothing else.
2. PASS - Empty trip: Shows a total of 0, No expenses yet and Add expense.
3. PASS - Only some friends: Ravi pays Asha 450 and Meera is Settled.
4. PASS - Leftover rupee: Shows 33-34 each; Asha is owed 66, Ravi and Meera owe 33.
5. PASS - Mark as paid: Payment moved to Paid, and came back after Undo.
6. PASS - Fix a mistake: Amounts updated after editing and after deleting the dinner.
7. PASS - Come back later: All four trips and totals were still there.
8. PASS - Wrong input: Both mistakes showed a message and nothing was saved.

Test trips removed.
