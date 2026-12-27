# How Split with Friends stores data online

The agreed design, using Supabase (an online database). The project `split-with-friends` (Mumbai) is set up with these tables and rules, from `docs/database-setup.sql`. The app saves its trips there.

- Project URL: `https://qksyudyjbrhbnftvpzqg.supabase.co`
- Tested on 28 December 2026: 48 of 48 allow and refuse checks passed.

## The link is not privacy
- Each trip link ends in a long random code. It stops strangers **guessing** it.
- It is **not** a password. Anyone who gets the link (a forward, a screenshot) can see every name, expense and UPI ID, and can add to the trip.
- There is no login, so the app cannot prove who anyone is. It only recognises **this phone and browser**, using a hidden automatic sign-in.
- The owner of the Supabase account can see all trips.

## The tables

**Trips**: one row per trip
| Column | Holds |
|---|---|
| Trip code | The long random code in the link |
| Name | "Goa" |
| Creator | Hidden ID of the phone that made it |
| Created on | Date and time |

**Friends**: one row per person in a trip
| Column | Holds |
|---|---|
| Friend ID | A behind-the-scenes number |
| Trip code | Which trip |
| Name | "Asha" (no repeats within a trip) |
| UPI ID | Optional, for getting paid |
| Picked by | Which phone tapped "That's me" (may be empty) |

**Expenses**: one row per expense
| Column | Holds |
|---|---|
| Expense ID | Behind-the-scenes number |
| Trip code | Which trip |
| What for | "Hotel" |
| Amount | Whole rupees |
| Paid by | One friend |
| Split between | List of friends |
| Leftover turn | Decides who pays the extra ₹1 |
| Added by | Which phone added it |
| Added on | Date and time |

**Payments**: one row per "Mark as paid"
| Column | Holds |
|---|---|
| Payment ID | Behind-the-scenes number |
| Trip code | Which trip |
| From, To | Who paid whom |
| Amount | Whole rupees |
| Marked by | Which phone tapped it |
| Marked on | Date and time |

**Visitors**: one row per phone that has opened a trip link
| Column | Holds |
|---|---|
| Trip code | Which trip |
| Phone | Hidden ID |
| First opened | Date and time |

The Visitors table is how the database knows to show a phone only the trips whose link it has opened. Nobody can browse a list of all trips. It also fills "My trips".

Balances and "who pays whom" are not stored. The app works them out each time.

## Who can do what
"Anyone" means anyone who has opened the trip link. "Creator" is the phone that made the trip.

| Table | See | Add | Change | Delete |
|---|---|---|---|---|
| Trips | Anyone | Any new visitor to the app | Creator | Creator (erases everything in it) |
| Friends: name | Anyone | Anyone | Nobody | Creator, only if in no expense or payment |
| Friends: UPI ID | Anyone | That person or creator | That person or creator | That person or creator |
| Expenses | Anyone | Anyone | Who added it, or creator | Who added it, or creator |
| Payments | Anyone | Receiver or creator | Nobody | Receiver or creator (this is "Undo") |
| Visitors | Own rows only | Automatic on opening the link | Nobody | Removed with the trip |

**"That's me":** anyone can pick a name nobody has picked, one name per phone per trip. The creator can free a name. The creator's own name is picked automatically.

**The database itself refuses:** amounts that are not whole rupees from ₹1 to ₹1,00,00,000, an expense split between nobody, and people from a different trip.

## Accepted risks
- Someone with the link could pick a friend's free name and put in their own UPI ID. **Check the name shown in your UPI app before paying.**
- Anyone with the link can add junk friends or expenses. The creator can delete expenses, and remove friends who are in none.
- Clearing browser data or changing phone loses your rights. If that is the creator, only the Supabase account owner can delete the trip or free names.
- A leaked link cannot be changed in this version.
- A free Supabase project can pause after about a week without use, and must then be woken by hand.

## Other decisions
- Trips already saved in a browser are not moved online.
- Deleting a trip asks "Are you sure?" first.
