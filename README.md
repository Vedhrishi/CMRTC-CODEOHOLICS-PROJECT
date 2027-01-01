# People of CMRTC

**A multiplayer 3D campus of CMR Technical Campus that you can walk, play and meet in.**

[**Play it live**](https://people-of-cmrtc.vercel.app/play) · Built by the CodeOHolics Community

![People of CMRTC title screen](./docs/readme/title.jpg)

- Live multiplayer with friends, voice chat and handshakes
- College events, notices and clubs
- Sports, cycles, parkour and a leaderboard
- Campus map that opens up as you explore

The game is built with Next.js, TypeScript, WebGL and Supabase.

---

## The original 3D campus

An interactive **3D virtual campus** for **CMR Technical Campus (Kandlakoya, Hyderabad)**, built with Next.js, TypeScript, Tailwind CSS, a custom WebGL 2 / Canvas 3D engine, and optional Supabase + PostgreSQL persistence.

Start at the main gate, tap the quadcopter to walk to the auditorium, explore **67 classrooms** across Blocks A–D, visit **19 campus clubs** in Club Square, register for events, pick seats virtually, and manage clubs or campus-wide operations with role-based permissions.

---

## Preview

Renders captured directly from the 3D engine (`docs/3d/`, 1440×900 desktop frames; 390×844 mobile frames are also stored in the same folder):

| Main Gate | Campus Overview |
| --- | --- |
| ![Main gate 3D render](./docs/3d/Main-gate-1440.png) | ![Campus aerial overview](./docs/3d/Overview-1440.png) |

| Classroom A102 | Auditorium |
| --- | --- |
| ![Classroom A102 3D render](./docs/3d/A102-1440.png) | ![Auditorium 3D render](./docs/3d/Auditorium-1440.png) |

Additional scenes in [`docs/3d/`](./docs/3d) include `Auditorium-foyer`, `Central-library`, `Club-square`, `Booth`, `Indoor-sports`, `Driveway`, `Ground`, `Wings`, and `Aerial`. Earlier 2D canvas milestone renders remain in [`docs/frames/`](./docs/frames).

---

## Key Features

### Interactive 3D Campus
- **Custom 3D engine** (`src/world/`): Reusable triangle mesh builder, perspective follow camera, WebGL 2 renderer with software rasterizer fallback, baked orthographic sun depth map for shadows, and articulated student avatars.
- **Satellite-traced layout** (`src/world/survey.ts`): Aligned to the main driveway with metric footprints and multiple entrances across campus landmarks:
  - **Academic & Admin**: Block A (Administration, Exam section, Dispensary), Block B (Computer centre, Labs), Block C (Staff room, Research centres, Training lab, Placement office), Block D (Auditorium, Central library, Seminar halls), and Block K (with Guest house exterior).
  - **Campus Life & Amenities**: Cafeteria, Club Square (19 club booths + CodeOHolics community room), Indoor Sports, Basketball Court, Outdoor Grounds, Main Gate, Back Gate exterior, plus contextual exteriors for Girls Hostel, Boys Hostel, CMR Hospital, and CMR Medical.
- **67 classroom interiors** (`src/rooms.ts`): Full inventory matching published room codes (`A102`–`A314`, `B119`–`B322`, `C29`–`C345`, `D002`–`D204`) with maroon bench desks, tall divided windows, podium, tiled ceiling, ceiling fans, and projector.
- **A* pathfinding & seamless transitions**: Click/tap to walk outdoors or indoors, route between rooms, or use manual steering to cancel an active trip. Includes a live mini-map and directory plan view.

### Community, Profiles & Verification
- **19 club records** (`src/catalogue.ts`) organized into 4 groups:
  - *Technical & innovation*: CodeOHolics Club, Intel Club, Idea Genesis Club, Robotics Club, Innovative Club
  - *Culture, literature & media*: Akriti, The Lexis Club, Film & Photography Club (FAP), Luminous Club
  - *Service, sports & campus units*: Sahaya, NSS Unit, NCC, Sports Club, Parivartana
  - *Professional & departmental*: ACSE, IEEE, CSI, ISTE, AIMERS
- **Profiles & privacy**: Customizable avatar colors/appearance, display preferences, explicit public/private membership (private by default), blocking, and identity review workflows.
- **Application review**: Student and alumni verification flow (email confirmation, optional domain & roll-number regex validation). No verification documents are requested or stored.

### Events, Attendance & Moderation
- **Full event lifecycle**: Draft, submit, review, publish, feature, edit, and cancel events with priority-based notices and drone banner promotion.
- **Registration & waitlists**: Capacity enforcement with atomic oldest-eligible waitlist promotion on cancellation.
- **Separate attendance tracking**: Virtual joins, exclusive seat reservations (with a 30-second grace period), opaque QR check-in (compatible with keyboard-mode USB/mobile scanners — no camera permission required), roster lookup, and corrective audit entries.
- **Club Lead & Admin consoles**: `/manage` for assigned club leads (edit club details, submit events, inspect minimal rosters, check in attendees, export minimal CSV) and `/admin` for administrators (review applications, manage leads, handle reports, schedules, venues, notices, and audit logs).

### Presence, Accessibility & Performance
- **Scene-scoped multiplayer presence**: Bounded server heartbeats with interpolated peer movement, opt-out controls, stale cleanup, and mutual block filtering.
- **Accessibility & controls**: Full keyboard discovery, modal focus handling, reduced motion mode, low-detail quality setting, and an indoor toolbar for room actions.

> [!NOTE]
> Quiet study and gathering rooms are virtual spaces and do **not** establish attendance in real classes. All coordinates, heights, and interior furniture are illustrative approximations — this map is not intended for physical wayfinding.

---

## Controls

| Action | Input |
| --- | --- |
| Move / steer | `Arrow` keys or `WASD` (manual steering cancels an A* trip) |
| Walk to destination | Click / tap ground or select a place in **Places** |
| Orbit camera | Click-drag horizontally |
| Pitch camera | Click-drag vertically |
| Zoom | Mouse wheel or pinch gesture |
| Interact near object | `E` |
| Search / directory | `/` |
| Close modal / cancel | `Escape` |
| Recenter camera | Target icon |
| Discovery, seats & attendance | List icon (keyboard accessible) |

---

## Getting Started

### Option 1: Standalone Offline Demo (Zero Setup)
Open [`Demo.html`](./Demo.html) directly in a modern desktop browser with local storage enabled.

- Bundles the compiled app, fictional seed data, and fallback renderer with **no server required**.
- Uses browser storage (some browsers restrict storage on `file://` URLs).
- Rebuild anytime with `npm run demo`.

> [!WARNING]
> **Never deploy `Demo.html` or expose the local dev server publicly.** Both are intended strictly for local testing with fictional data.

### Option 2: Local Networked Demo (SQLite)
Requires **Node.js 24+** and `npm`.

```sh
npm ci
npm run dev
```

Visit [http://127.0.0.1:3000](http://127.0.0.1:3000).

- With all Supabase environment variables left unset on loopback (`127.0.0.1` / `localhost`) in development mode, the server persists shared state in `.data/demo.db` using SQLite (`BEGIN IMMEDIATE` transactions).
- Use multiple browser tabs to test real-time multiplayer presence, seat exclusion, and event competition.
- You can also run `./scripts/setup.sh` to install dependencies and rebuild `Demo.html`.
- Note: `Demo.html` and the dev server keep separate state.

### Option 3: Production / Local Supabase (PostgreSQL)
The production build disables the interactive role switch and fixture imports, and **fails closed** if Supabase configuration is missing.

1. **Install prerequisites**: Node 24+, `npm`, Docker, Supabase CLI, and `psql`.
2. **Start local Supabase** (or create a remote project):
   ```sh
   ./scripts/setup.sh --supabase
   supabase status
   ```
   On a fresh local stack, the CLI applies `supabase/migrations/` in order and `supabase/seed.sql` (which seeds only the 19 clubs and 3 venues). For existing databases, apply migrations and `seed.sql` explicitly.
3. **Configure environment**:
   Copy [`.env.example`](./.env.example) to `.env.local` and fill in:
   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   STUDENT_EMAIL_DOMAIN=        # optional, without @
   ROLL_PATTERN=^[A-Z0-9-]{4,32}$
   ```
   Enable email confirmations, configure the approved application origin and Auth redirect allowlist (`/Account` and `/Events/*`), and set up transactional email for hosting. Never set `NEXT_PUBLIC_OFFLINE` when building Next.js.
4. **Bootstrap the first admin** (exactly once, from a trusted database-owner terminal):
   Sign in with an independent administrative email and verify it first. Retrieve its Auth UUID, then run:
   ```sh
   psql "$DATABASE_URL" -v first_admin="$ADMIN_USER_UUID" -f supabase/bootstrap.sql
   psql "$DATABASE_URL" -f supabase/check.sql
   ```
   The bootstrap takes an exclusive lock, confirms email verification, and refuses to add a second admin. Keep database credentials outside the repository.
5. **Verify and build**:
   ```sh
   npm run build
   npm start
   ```
   Deploy behind a TLS reverse proxy (or a Node host) with server secrets kept strictly server-side, request-size limits, and distributed rate limiting configured at the proxy.

---

## Try the Demo Roles

In local demo mode, the top-right avatar opens the role switch (default: **Guest**). Each browser tab stores its own role independently. All seeded people, companies, and sessions are fictional.

| Role | What to try |
| --- | --- |
| **Guest** | Browse explicitly public profiles, visit `A102` in **Places**, and open the same event from both the drone and **Notices**. |
| **Member** / **Member 2** | Register for *Project Doomsday*, enter virtually, pick a chair, and wave. Compare *My Events*. Compete for the one remaining cricket spot and cancel to verify waitlist promotion. |
| **Applicant** | Inspect the pending verification inbox. Approve *Aditya Nair* as **Admin**, then return here to see the decision. |
| **New applicant** | Enter fictional details, customize the avatar, and submit an application (private membership is the default). |
| **Club lead** | Open **Club management** (`/manage`). Edit *CodeOHolics*, submit *Algorithm clinic*, inspect rosters, check in attendees, or export a minimal CSV. |
| **Admin** | Open **Admin dashboard** (`/admin`). Review applications, leads, reports, schedules, and audit history. Publish *Design sprint*, create a high-priority notice (`> 9`) with a display window, and enable the drone banner. |

If demo events expire, use **Admin → Account → Reset demo data** to regenerate relative timestamps and reset fictional state.

---

## Architecture & Security

### Layer Overview
- **UI & Routing (`app/`, `src/*.tsx`)**: Next.js 14 App Router, strict TypeScript, Tailwind CSS, Lucide icons, and client-side views for `Account`, `Campus`, `Directory`, `Events`, `Management`, and `Plan`.
- **3D World Engine (`src/world/`)**:
  - `mesh.ts`, `render.ts` — interleaved triangle mesh batching, perspective camera, WebGL 2 shader pipeline, software rasterizer, baked sun depth map.
  - `campus3d.ts`, `room3d.ts`, `survey.ts` — exterior architecture, indoor room templates (classroom, auditorium, foyer, library, labs, club booths), satellite-traced footprints & obstacles.
  - `engine.ts`, `mount.ts`, `routes.ts`, `map.ts`, `overview.ts` — simulation loop, camera orbit/pitch/zoom, ground picking, A* pathfinding, hit testing, labels, and optional Phaser host wrapper.
  - `student.ts`, `avatar.ts`, `pixels.ts`, `outside.ts`, `inside.ts` — articulated 3D student model, layered portraits, bitmap glyphs, and legacy/fallback drawing routines.
- **Domain & Authorization (`src/`)**:
  - `model.ts` — Zod validation and schema definitions for fields and links.
  - `actions.ts` — Role checks and state transitions for all mutations.
  - `access.ts` — Field-level projection so callers only receive permitted properties.
  - `server.ts` — Request validation, rate limiting, Supabase bearer token verification, optimistic revision retry loop (up to 6 retries).
  - `localStore.ts` — SQLite demo adapter using `BEGIN IMMEDIATE` transactions.
- **API Routes (`app/api/`)**:
  - `POST /api/campus` — Validates origin/content-type/size (≤ 32 KB), dispatches queries, presence heartbeats, and commands.
  - `POST /api/poster` — Validated PNG poster uploads (≤ 2 MB) to private Supabase Storage with magic-byte checks and expiring links for published events.

### Database Schema (`supabase/`)
Canonical tables live in the private `campus` schema with RLS enabled; service RPCs are revoked from browser roles:
- Core: `campus.version`, `campus.admins`, `campus.members`, `campus.clubs`, `campus.leads`, `campus.venues`
- Events & Attendance: `campus.events`, `campus.passes`, `campus.seats`, `campus.notices`
- Governance & Activity: `campus.messages`, `campus.credits`, `campus.reports`, `campus.audit`
- Presence RPC: `campus_move` (updated in `202612280002_3d_bounds.sql` for 3D coordinate bounds, seat grace renewal, 6s peer freshness, mutual block filtering)
- **Privacy guarantees**: Club leads receive only assigned rosters (never private roll numbers or emails). Members cannot self-approve or grant roles. Account deletion removes reservations, memberships, and the auth account while retaining restricted historical audit records.

---

## Project Structure

```text
.
├── app/
│   ├── [[...path]]/page.tsx      # Catch-all App Router entry
│   ├── api/campus/route.ts       # Main campus RPC & presence endpoint
│   ├── api/poster/route.ts       # Authenticated PNG poster upload endpoint
│   ├── layout.tsx & style.css    # Root layout and Tailwind styles
├── src/
│   ├── world/                    # 3D engine, meshes, camera, rooms, survey & A*
│   ├── Account.tsx, Campus.tsx, Directory.tsx, Events.tsx, Management.tsx, Plan.tsx
│   ├── access.ts, actions.ts, model.ts, server.ts, localStore.ts, poster.ts
│   ├── rooms.ts                  # 67 classroom identifiers
│   ├── catalogue.ts              # 19 clubs across 4 groups
│   └── demo.ts, offline.tsx, client.ts, ui.tsx
├── supabase/
│   ├── migrations/               # 202612280001_campus.sql, 202612280002_3d_bounds.sql
│   ├── seed.sql                  # Clubs & venues only
│   ├── bootstrap.sql             # One-time locked first-admin bootstrap
│   ├── check.sql                 # Database integrity & permission checks
│   └── config.toml               # Local Supabase configuration
├── scripts/
│   ├── demo.mjs                  # esbuild + Tailwind bundler for Demo.html
│   ├── setup.sh                  # Install, bundle, and optional Supabase start
│   └── types.mjs                 # TypeScript loader for Node test runner
├── tests/                        # Unit, API, SQLite race, world, and Playwright E2E tests
├── docs/
│   ├── 3d/                       # 1440×900 & 390×844 3D engine renders
│   ├── frames/                   # Earlier 2D canvas milestone renders
│   └── campus-reference.md       # Source inventory & asset replacement guide
├── Demo.html                     # Standalone compiled local demo (fictional data)
├── PROGRESS.md                   # Milestone & verification log
└── .env.example                  # Environment variable template
```

---

## Scripts & Verification

```sh
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run lint        # ESLint (eslint-config-next)
npm test            # Node test suite (16 tests across domain, API, SQLite, world, panels)
npm run build       # Production Next.js build
npm run demo        # Rebuild standalone Demo.html via esbuild + Tailwind
npm run e2e         # Playwright suite (phone 390×844 & desktop 1440×900)
```

For Playwright against an already-running clean local demo server:

```sh
CAMPUS_TEST_URL=http://127.0.0.1:3000 npm run e2e
```

Playwright uses installed Google Chrome by default (`PW_CHANNEL`). Never target a live installation.

### Current Status
- **Passing**: `npm test` (16/16 passing — covers domain rules, poster validation, 67 rooms & 19 clubs path round-trips, API permissions, SSR markup, phone/manual steering simulations, and multi-connection SQLite race/waitlist/seat/replay tests), strict TypeScript, ESLint, production build, and `Demo.html` bundling.
- **Pending live verification** (see [`PROGRESS.md`](./PROGRESS.md) for details):
  - Full interactive browser E2E runs & screenshots in Playwright (Chrome aborted with `SIGABRT` inside the build sandbox).
  - Networked `npm ci` install with Phaser verification in live browser sessions.
  - Live Supabase / PostgreSQL execution (`supabase/migrations/`, `bootstrap.sql`, `check.sql`, Storage, Auth emails, and Realtime).
  - Physical Android verification and owner confirmation of campus building geometry, heights, and colors.

---

## Documentation & Credits

- [`PROGRESS.md`](./PROGRESS.md) — Detailed milestone log, 3D revision notes, and verification matrix.
- [`docs/campus-reference.md`](./docs/campus-reference.md) — Public facility references reviewed, art inventory, and instructions for updating map footprints/rooms.
- All scene geometry, textures, glyphs, movement poses, and club emblems are procedurally generated in code. No third-party reference images, student verification documents, phone GPS, or real personal data are included.
- Built by **CodeOHolics Community · CMR Technical Campus**.
