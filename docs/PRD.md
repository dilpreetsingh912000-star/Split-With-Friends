# PRD: Split with Friends

## Problem statement
On group trips different friends pay for different things. At the end nobody is sure who owes what, the maths takes long, and asking friends for money feels awkward.

## Target users
Friend groups in India, about 3 to 15 people, on a shared trip, using their phones and paying by UPI (India's instant bank-to-bank payment system).

## User personas
- **Priya, the trip creator.** Books the stay and pays the big bills. Wants her money back without chasing people.
- **Rahul, the casual spender.** Pays for snacks and cabs. Wants to add an expense in seconds, with no sign-up.
- **Sneha, the joiner.** Skips some activities. Wants to pay only for what she was part of.

## User journey
1. Priya creates a trip and shares the link.
2. A friend opens it and picks their name ("That's me"), or adds it.
3. Anyone adds an expense: what, amount in ₹, who paid, who shares it.
4. Everyone sees balances and a short "who pays whom" list.
5. The payer scans a UPI QR code, or taps "Pay" on their own phone.
6. The person who got the money, or the trip creator, taps "Mark as paid".

## Key pain points
- Expenses are forgotten or scattered across chats.
- Not everyone shares every expense.
- Manual maths causes mistakes and arguments.
- Too many small back-and-forth payments.
- Signing up or installing an app puts people off.

## Success metrics
Checked by trying it with a real group, since version 1 does not track usage.
- A new user creates a trip and adds a first expense in under 2 minutes.
- Adding an expense takes under 30 seconds.
- A new expense shows on friends' phones within 5 seconds.
- Balances always add up to zero.
- The group settles with at most one payment fewer than the number of people.
- At least 4 of 5 testers say they would use it on their next trip.

## MVP scope
MVP means the smallest version worth using.

**In version 1:** online shared trips, several trips, no login, equal splits, rupees only, balances, settle-up list, UPI QR, mark as paid.

**Not in version 1:** login, unequal splits, part payments, other currencies, payments inside the app, working without internet.

### Who can do what

| Action | Who |
|---|---|
| View the trip, add friends, add expenses | Anyone with the link |
| Edit or delete an expense | Whoever added it, or the trip creator |
| Add or change a UPI ID | That person, or the trip creator |
| Mark as paid, or undo it | The person receiving, or the trip creator |
| Remove a friend (only if in no expense) | Trip creator |
| Delete the whole trip, after "Are you sure?" | Trip creator |

The app recognises people by their phone and browser, not by a login. Clearing browser data or changing phones loses that recognition. The trip creator can free a name so it can be picked again. If the creator changes phones, creator rights are lost.

## Assumptions
- Friends who have the link are trusted. Anyone with it can see names, expenses and UPI IDs.
- People pick their own name honestly.
- People who want to be paid are willing to add their UPI ID.
- The app cannot tell whether a UPI payment happened, so a person confirms it.
- Everyone has internet when using the app.
- Amounts are whole rupees. If a split is uneven, some people pay ₹1 more.
- Some UPI apps may block a pre-filled amount or a QR payment to a personal ID. This needs a real-phone check.

## Features (must-have vs nice-to-have)

**Must-have**
- Create a trip and share its link
- Home screen listing your trips
- Pick your name, add friends
- Add, edit and delete expenses
- Split equally among chosen people
- Each person's balance
- Short "who pays whom" list
- UPI ID per person, QR code and "Pay" button
- Mark as paid (full amount), with undo
- Delete a trip (creator only)
- Easy to use on a phone

**Nice-to-have**
- Share the summary on WhatsApp
- Expense categories and dates
- Total trip spend
- Change history
- Download expenses as a spreadsheet
- Unequal splits and part payments
- Receipt photos
