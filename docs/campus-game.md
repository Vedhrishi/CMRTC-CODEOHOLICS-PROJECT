# Campus game

Open `/play`. Without Supabase settings it runs as a practice game saved in the browser. With them it uses real accounts, see `game-accounts.md` and `game-events.md`.

- `src/game/plan.ts` holds every measurement: buildings, rooms, chores, painting walls and notice boards. Comments mark what is a guess.
- `campus.ts` builds the campus from the plan. `kit.ts` and `materials.ts` are its parts.
- `engine.ts` runs movement, the camera, activities, other players and drawing. `sports.ts`, `sky.ts`, `flora.ts`, `people.ts`, `walls.ts` and `sound.ts` each do one job.
- `Game.tsx` draws the menus over the 3D view.
- `npm run build:play` writes the practice game to `dist/play` as plain files.

The game never draws more than 60 frames a second. When a computer falls behind, it lowers sharpness, shadow detail and nearby tree detail before it lets the rate drop.

Blocks A, B and C have stairs to a gallery on every floor; the rooms up there stay shut. The recording sets the outside colours and the college's public tour sets the interiors.
