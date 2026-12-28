# Campus game

Open `/play`. Without Supabase settings it runs as a practice game saved in the browser. With them it uses real accounts, see `game-accounts.md` and `game-events.md`.

- `src/game/plan.ts` holds every measurement: buildings, rooms, chores, painting walls and notice boards. Comments mark what is a guess.
- `campus.ts` builds the campus from the plan. `kit.ts` and `materials.ts` are its parts.
- `engine.ts` runs movement, the camera, activities, other players and drawing. `sports.ts`, `sky.ts`, `flora.ts`, `people.ts`, `walls.ts` and `sound.ts` each do one job.
- `Game.tsx` draws the menus over the 3D view.
- `npm run build:play` writes the practice game to `dist/play` as plain files.

The game never draws more than 60 frames a second. When a computer falls behind, it steps down through `QUALITY` in `engine.ts` (sharpness, shadows, nearby trees), and it steps back up after a long smooth stretch. Phones start two steps down with half-size pictures. Everything is prepared behind the loading bar, except the campus people, who arrive a moment later.

Browsers keep the files in `public/game` for a year. `next.config.mjs` puts a new version in their address whenever one of them changes.

Blocks A, B and C have stairs and a lift to a gallery on every floor; the rooms up there stay shut. The lift asks which floor to go to.

`stalls.ts` places the 21 clubs of `clubs.ts`: CodeOHolics has all of Block B's courtyard, and Blocks A and C hold ten each. E at a stall opens `ClubStall.tsx` with that club's events, notices and sign-ups. Everybody's place in the courtyards is a guess.

F greets the closest person. Campus people answer at once; another player sees an offer and accepts it with F. The live room passes a greeting on only when both players are in it.

The seating steps drop 1.92 m from the drive to the ground in six steps. Their height is a guess, since the recording is aerial.

`public/game/people/moves.glb` holds the recorded movements. `people.ts` blends them by speed and places the feet on steps. The recording sets the outside colours and the college's public tour sets the interiors.

## Added 28 December, evening

- **Auditorium** above the library (level 3): stairs in Block D's tower, stage, seats. `hall` in `plan.ts`, built in `hall.ts`. Its look follows the college tour; the place in the building is a choice.
- **Remembrance garden** at the south end: one permanent name plate per player (`garden`, `markWalls` in `plan.ts`; `garden.ts`).
- **Look** (L): colours, glasses, cap, bag, pattern and ID card (`looks.ts`, `Wardrobe.tsx`). Three saved changes, enforced by the server once migration 0012 is loaded. `public/game/people/*-parts.png` tell the shader which part of each texture is which.
- **Classroom doors** swing open and walk you in (`classDoors`).

## Cycles

A 50-place stand runs along the west boundary wall by the gate, with a workshop beside it. Its place is a guess. Anyone rides a college cycle from level 1. From level 2 players design their own and keep a numbered place; when all 50 are taken, a place unused for 30 days passes on. `cycling.ts` has the places, levels and riding, `cycles.ts` draws them and seats the rider, `riding.ts` ties them to the game. Cycles can't go indoors or on the seating steps. Saved designs need `202612280014_cycles.sql`; `supabase/cycles_check.sql` tests it. Other players see riders once the live room is updated, and see them running until then.
