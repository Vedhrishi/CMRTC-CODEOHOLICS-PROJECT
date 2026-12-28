# Player accounts and live play

The game at `/play` keeps accounts, points and graffiti in Supabase, and passes live movement through a small Cloudflare Worker. Both have free plans that fit 40 players.

## What is already live

- **Database:** migrations 0003 to 0007 are loaded in the project `sxtpbrmdhkxneyfokxmb`. Make later changes in new migration files, not by editing those.
- **Website:** https://people-of-cmrtc.vercel.app, on Vercel. It builds one exact commit, so a push does not change it.
- **Live room:** `cmrtc-live` runs at `wss://cmrtc-live.codeoholics-cmrtc.workers.dev`.
- **Still to do:** steps 3 and 4 of section 1, then section 3.

The website needs these values, all public:

```
NEXT_PUBLIC_SUPABASE_URL=https://sxtpbrmdhkxneyfokxmb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_jXcPDOca_W_a8CdFW_LoFg_j4n8584f
NEXT_PUBLIC_LIVE_URL=wss://cmrtc-live.codeoholics-cmrtc.workers.dev
```

The sections below also cover setting it all up again from nothing.

## 1. Supabase (saved data)

1. Create a project at supabase.com. Only the person who should control the game's data should have this login.
2. Open **SQL Editor** and run `supabase/migrations/202612280003_game.sql`. The two earlier migrations and `supabase/seed.sql` are only for the older campus pages, and `/play` doesn't use them.
3. In **Authentication > URL Configuration**, set the site URL and add `https://your-site/**` as a redirect URL.
4. Set up at least one way to sign in:
   - **Google:** switch on the Google provider, then set `NEXT_PUBLIC_GOOGLE_SIGN_IN=yes`.
     The email link stays hidden then. Supabase's own mailer only reaches the project's team, so add a mail service (SMTP) in Supabase before setting `NEXT_PUBLIC_EMAIL_LINKS=yes`.
   - **Email link, for any address:** add an SMTP sender under **Authentication > Emails**. Without one, Supabase only emails members of the project's own team, 2 an hour.
5. Copy the project URL and the anon (publishable) key into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the website. Both are public values.

`/play` does not need the service role key. The older campus pages do: once the Supabase URL is set, they also need `SUPABASE_SERVICE_ROLE_KEY` on the web host. That key is secret. Never commit it.

## 2. Cloudflare (live movement)

1. Put the same project URL and anon key in `live/wrangler.toml`.
2. In `live/`, run `npx wrangler login`, then `npx wrangler deploy`.
3. Set `NEXT_PUBLIC_LIVE_URL` to the printed address, starting with `wss://`.

## 3. Make yourself the owner

Sign in to the game once, then run this in the Supabase SQL editor:

```sql
select game.make_owner('your-email@example.com');
```

Open `/play/admin` to let players in, kick them for 15 minutes, ban them, clean graffiti or choose other admins.

## How rewards stay honest

- Browsers can't read or write the game tables. They call `game_*` functions, which never accept an amount.
- The game checks in every 10 to 15 seconds. The database pays for the time since the last check-in, by its own clock, only if the player gave input, was in the right place and could have got there on foot.
- `game.ledger` records where every point and token came from. The admin page flags a player whose balance doesn't match it.
- Someone who writes a bot that walks around and plays can still earn at the normal rate. The 4-hour daily sport limit caps that, and admins can ban them.
- Whoever holds the Supabase login can change anything. Protect it with two-factor sign-in.

## Changing the rules

Edit rows in `game.places` (areas and entry levels), `game.activities` (pay per minute), `game.chores`, `game.foods`, `game.walls` (where players stand to paint) and `game.settings`. The level formula is on `game.players.level`.

## Limits

- Supabase's free plan pauses a project after a week without use and has no automatic backups.
- Cloudflare's free plan covers about 2 million position updates a day. That is about 3.5 hours with all 40 players moving the whole time.

## Checking it

`psql "$DATABASE_URL" -f supabase/game_check.sql` tests the rules and cheating attempts, then undoes everything it did.
