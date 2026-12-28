# People of CMRTC
- [x] Gate, pathfinding, student, classroom, foyer, auditorium, drone, event and credit. Inspected desktop and phone canvas frames.
- [x] Expand campus and inventory. Add profiles, verification, privacy and clubs.
- [x] Events, attendance, moderation, persistence and presence. Tested two SQLite sessions.
- [x] Accessibility and performance pass, automated tests and setup guide.
- [ ] Browser screenshots and independent browser sessions, including Phaser.
- [ ] Supabase integration, PostgreSQL checks, auth, storage, live Realtime and physical Android verification.

Read all 138 lines of the master specification. Empty workspace apart from the brief. No reference photos supplied.

## Milestone 1
Gate and A* paths, animated student, classroom, auditorium and foyer, clickable drone, event registration and credit implemented. Inspected canvas renders in docs at both target sizes. Corrected player occlusion, gate lettering, paths and stage framing. Local Chrome aborted on startup and the browser host was unavailable. Full browser inspection remains pending.

## Milestone 2
Added 67 reviewed room identifiers and the linked destination catalogue, profile and avatar editing, discovery filters, alumni and student application flows, moderation rules and 19 club records. Positions and furniture are artistic approximations. Production auth and privacy need live integration testing.

## Milestone 3
Added event drafting and review, notice priorities, registration, waitlists, QR and roster check-in, corrections, separate attendance metrics, club lead management, credits, venues and reporting. Added SQLite demo adapter and Supabase migration with revision checks, event locks and scoped presence. Two independent SQLite workers competed for one spot. The test initially reversed the waitlisted flag and was corrected. Browser sessions and Supabase integration remain unverified.

## Milestone 4 · checks and remaining work

Added keyboard discovery, modal focus handling, reduced motion, quality controls, privacy filters, limited movement reports, a render fallback, private poster uploads, SQL checks, setup instructions and the standalone Demo.html. Replaced the pathfinder's linear queue scan with a heap. Reviewed raw canvas renders at 1440 × 900 and 390 × 844, including gate, classroom, auditorium, foyer, club and sports rooms. Widened the visible aisle between club stalls and corrected name-tag clipping. These PNGs do not include React overlays.

| Check | Result and environment |
| --- | --- |
| Strict TypeScript, Next lint, production build, standalone bundling | Passed locally. Build reports old Browserslist data. |
| npm test | 16 passed. Four exercise actual SQLite through the demo handler or independent database connections. The other twelve are in-process rules, validation, React static markup, routes and simulated world tests. |
| SQLite scenarios | Roll and role access via direct handler, two-worker race and promotion, publish/feature/edit/cancel across readers, seats, opt-out, trusted identity, replay and wrong-event check-in. |
| npm ci dry run | Offline dependency resolution passed. Full registry install unavailable. Cached local dependencies were used for builds. |
| Playwright phone and desktop | Attempted both projects. Chrome terminated at launch with SIGABRT before the flow could start. No browser screenshots or two-browser results. |
| Supabase and PostgreSQL | No tests ran. No psql or Supabase CLI, no running Docker daemon and no configured cloud service. SQL is supplied but unverified. |

The sandbox denied listening on localhost and blocked registry DNS. Automatic approval settings rejected an escalated registry check. The browser host was unavailable, and automatic review rejected inspecting the running Chrome app because it could expose unrelated private tabs. Phaser was absent from the local cache. The standalone demo uses the Canvas fallback. No Git repository existed and the sandbox denied creation of .git, so the lockfile is saved but uncommitted. No deployment or paid resources.

Before release run a clean networked npm ci, the browser suite on the standalone file and the shared loopback server, and the PostgreSQL checks on an isolated Supabase stack. Inspect UI chrome, profile, drone, busy map, admin and mobile touch behaviour in those browser sessions. Confirm campus geometry and colours with the campus owners. The private snapshot adapter prioritises correctness for small cohorts and needs load testing before campus-wide rollout.

## 3D revision
The new brief supersedes the fixed pixel camera. The user supplied two street-level reference screenshots. The Google Maps short link was inaccessible. Cross-referenced the published main campus and auditorium points and the historical CMR GIS study. Replaced the alphabetical grid with metric footprints and multiple entrances per building. Individual block outlines, paths, gate and unlocated facilities still need a current labelled campus plan.

### Labelled map
Replaced the preliminary layout using the user's satellite image, aligned to the main driveway. Placed the contiguous A–C wing, D with library and auditorium, K, both hostels, back gate, basketball court, canteen and open ground. Added the hospital and medical campus for context. Measured proportions in image pixels, with estimated metre conversion. Both Maps links were unavailable. Height and ground-floor details remain interpretations.

### 3D assets
Built a reusable triangle mesh, perspective camera, WebGL 2 and software render paths, sun depth map, articulated students, school gate, road, wings, trees, buses and courts. Modelled the supplied classroom reference with maroon bench desks and pale frames, tall divided windows, podium, tiled ceiling, ceiling fans and projector. Added separate auditorium, lobby, labs, stalls and study furniture. All destination round trips pass after narrowing the medical building.

### Integration and visual checks
Switched the live world to a perspective follow camera with drag orbit, pitch, zoom, keyboard steering, ground picking, touch steering and indoor/outdoor navigation. Updated the mini-map, directory plan, personal portraits, labels, profile panel and presence bounds. The original sixteen tests passed. Inspected raw phone and desktop renders and fixed phone name clipping and lighting stripes. Playwright's Chrome process stopped with SIGABRT at startup in both projects. The independent browser host reported unavailable.
