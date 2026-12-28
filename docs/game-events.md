# Events, notices and people

Built on the accounts in [game-accounts.md](game-accounts.md). Players press N in the game, or walk up to a notice board.

## Setting up

Run `supabase/migrations/202612280004_events.sql` in the Supabase SQL editor, after `202612280003_game.sql`. Then run `202612280005_cricket_distance.sql`, which lets cricket partners stand a pitch length apart. Nothing else needs a key or a setting.

## Who can do what

| Person | Can do |
| --- | --- |
| Player | See events and notices, sign up, add friends, block and report |
| Club lead | Write events and notices for their club. An admin publishes them |
| Department or college staff | Publish events and notices for their own group at once |
| Admin | Everything, including editing, cancelling and choosing who can post |

Admins choose club leads and staff at `/play/admin`, under **Who can post**. Those people use the same address and see only the events and notices tab.

## How it behaves

- Extra sign-ups go on a waitlist. When someone drops out, the next person gets the place and sees it marked as new. A ban gives up the player's places for good.
- A cancelled event stays visible, with the reason, to the people who signed up. Notices come down by themselves.
- The panel tells only friends where a player is and which events they are going to. Everyone still sees players who are near them on the live campus. Only the organisers see the full sign-up list. No player sees an email address.
- Events say whether they happen in the game, at the real college, or both.
- Blocking hides both profiles from each other. Someone who was blocked can still find the other player by typing their whole name, or by clicking them on campus, to report them or block them back. The game page drops chat from blocked players.
- What club leads and staff post is listed under **Who can post**, apart from the admin history.
- An approval fails if the post changed after the admin opened it.
- Messages appear only in the game. Nothing is sent by email or phone.

## Changing the lists

Edit rows in `game.groups` (college, departments, clubs) and `game.venues` (event places). A venue without x and z is not built in the game yet, so only events at the real college can use it. Give it x and z once it is built.

## The older campus pages

The `/admin` and `/Events` pages from the first version keep their own, separate events. Use `/play/admin` for the game.

## Checking it

`psql "$DATABASE_URL" -f supabase/events_check.sql` tests the rules and undoes everything it did.
