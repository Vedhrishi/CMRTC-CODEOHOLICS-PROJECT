# Build People of CMRTC

You are the lead full-stack engineer, interaction designer and pixel artist working with the CodeOHolics Community at CMR Technical Campus, Hyderabad. Build the website in this repository. Inspect existing files and instructions, preserve unrelated work, then implement, run, test and refine the application. Continue through the milestones below without waiting for routine decisions. A plan or a static mockup alone is incomplete.

## The first minute

Open directly on an interactive, full-screen campus. The visitor is standing at the gate under the CMR Technical Campus sign. A student walks down a shaded path. A small quadcopter slows overhead with a fabric banner reading “Project Doomsday · CodeOHolics”. Tap it to see the event. Select “Walk to auditorium” and watch your character navigate through campus, pass a club poster, enter the lobby and arrive at the registration desk. Inside, the same event appears on the stage screen. Tapping a seated character opens their profile without losing your place.

Make that journey work first with clearly labelled demo data. Then connect every step to the real backend. Keep it possible to register directly from the event panel too. The campus is the home screen. Skip the marketing hero, feature grid and forced sign-in.

## Study the references before drawing

- https://peopleofbengaluru.com/ — examine how visitors explore a place and discover people. Use the interaction idea and draw original CMRTC artwork. Do not extract its code, art, copy or profiles.
- https://cmrtc.ac.in/vtour/m/index.html — primary reference for the architecture, campus paths, entrances, colours, signage, rooms and relative positions. Use a JavaScript-capable browser. Inspect the different tour stops and rotate views where possible. Check for owner-supplied photos in references/ as well.
- https://cmrtc.ac.in/class-room/ — room inventory and teaching equipment. Include A102, B119, C140 and D201. Import or transcribe the published room codes into a reviewed local data file. Reuse room templates with distinct signs and configurable furniture.
- https://cmrtc.ac.in/auditorium/ — auditorium reference. The college lists 1,200 seats. Store this as editable physical capacity and allow smaller event limits. Render representative rows and visible attendees efficiently.
- https://cmrtc.ac.in/central-library/ and https://cmrtc.ac.in/computer-centre/ — additional facility references. Use the college's Infrastructure and Amenities pages for remaining areas.

Create docs/campus-reference.md mapping each scene to sources, observed details and artistic assumptions. Record which views were actually accessible. If a tour fails, continue with official photos, available references and an original approximation. List the specific missing photo angles that would improve accuracy. Do not claim precise distances, directions or verified room assignments without evidence. Keep reference material out of the shipped assets unless licensed for use. The finished site must run independently of both reference sites.

## Art direction and navigation

Use an original 2.5D isometric pixel-art world, a fixed three-quarter camera and warm Hyderabad daylight. Give the campus a distinct silhouette through its facades, gate lettering, window rhythm, trees, boundary walls, bus area, courtyard and shaded walkways. Match observed CMRTC colours. Use deep ink, warm paper and one bright accent for the controls. Use a pixel display face sparingly and a legible sans serif for profiles and forms.

- Build layered scenery with ground textures, contact shadows, directional light, depth sorting, foreground occlusion, animated leaves, tiny details on desks and readable signs. Create real original tiles, sprites and props. Avoid generic rectangles, emoji characters, stock photos or one flat background with clickable dots.
- Draw customizable avatars with varied skin tones, hairstyles, clothing, glasses, backpacks and optional club apparel. Include directional walking, idle, wave and seated poses. Keep characters visually consistent across the map, profile portrait and seat.
- Support WASD, arrow keys, E to interact and Escape to dismiss. Support click or tap to walk, drag to pan, pinch or wheel to zoom, recenter, and optional touch joystick. Use collision maps, walkable paths and A* routing between doors and destinations. Manual steering cancels auto-walk. Show a route and offer “Go now” for quick travel.
- Use a small title and location at top left, search and account at top right, a collapsible mini-map and a compact dock for People, Places, Clubs, Events and Notices. Present details in a side panel on desktop and a bottom sheet on phones. Preserve camera, character position, selection and filters when closing overlays. Pause movement while typing.
- Make the first visit playable in a single tap. Show a dismissible control hint. Provide a keyboard-accessible list view with the same discovery, profile, event, registration and attendance functions. Support reduced motion, visible focus and large touch targets.

## Build a connected campus

Store each scene's assets, walkable areas, props, doors, transitions, seats and interaction points in data. Link the gate, paths, academic blocks A–D, classrooms, corridors, seminar halls, auditorium, central library, computer centre, labs, research centres, placement office, administration, cafeteria, indoor sports complex, outdoor grounds, hostel exterior and other documented tour landmarks. Include a directory with searchable room numbers and floor selection. Treat speculative locations as editable. Keep residential areas exterior-only.

Each main destination needs a meaningful interaction.

- Classrooms have rows of benches, aisles, a teaching desk, board, projector, smart screen, windows and a doorway. Let a member sit, stand, inspect a nearby profile and open “Meet my batch” on the board. Filter by graduation year, department and optional section. Distinguish a virtual batch gathering from a real timetable.
- The auditorium has a foyer, registration desk, event posters, doors, aisles, seating, stage, lectern and screen. Change the posters and stage for each event. Show upcoming, live and past sessions. Handle simultaneous events through separate event rooms.
- The placement office opens an opt-in alumni and company directory. The library offers shared study tables and a resource board. The labs showcase club projects. The cafeteria offers social tables. The sports area shows fixtures and signups. The admin office has a help desk for verification status.
- Create a virtual club area with a distinctive booth for every organisation. Make the CodeOHolics room especially memorable with glowing monitors, a coding challenge board, a project showcase and a wall crediting contributors. Clearly label invented virtual spaces.

## Accounts, profiles and verification

Allow guests to explore, see public notices and browse only profiles explicitly shared publicly. Let students and alumni sign up with email verification, create an avatar and submit a membership application. Collect full name, private roll number, department, graduation year, optional section, student or alumni status, brief bio, interests, optional placement company and role. Support an alumni path for users without active college email. Make domain and roll-number rules configurable.

Use a separate admin review after email confirmation. Support pending, changes requested, approved, rejected and suspended states. Show applicants their status, reason and resubmission path. Until approved, keep them out of discovery, shared presence, seat lists and registration. Prevent duplicate active roll-number claims and provide manual resolution. Require review of identity changes. A membership badge confirms membership only. Mark company information as self-reported unless separately reviewed.

The floating tag should read like this fictional example, in this order.

**Ananya Rao**  
**Example Labs · Batch 2027**

If company is missing or hidden, display only name and batch. Never display “Unplaced”. Show full tags nearby or on focus and tap. Cull or collapse overlapping labels at lower zoom levels. Keep the selected tag legible.

Clicking a person opens their avatar, name, membership badge, department, batch, visible company and role, bio, interests, clubs and optional LinkedIn, GitHub, Instagram, X and portfolio links. Validate HTTPS and platform hostnames, omit empty icons and open links safely. Search by visible name, company, batch, department or club. Include shareable profile links that respect visibility rules.

Default discovery to approved members only. Make public listing, social links, company display and sharing live virtual presence explicit choices. Provide preview, edit, hide, report, block and account deletion. Never expose private email, roll number or verification documents in profiles, search, exports to club leads, page source or realtime messages. Never request device location.

## Clubs and ownership

Seed the following 19 editable organisations in four groups. Give each its own slug, original emblem or approved logo, short description, booth, lead roles, project showcase, event history, upcoming events, follow control and optional social links. Preserve the supplied names and make the catalogue editable without a code change.

| Group | Organisation | Focus |
| --- | --- | --- |
| Technical and innovation | CodeOHolics Club | Competitive programming, open source, hackathons and code-a-thons |
| Technical and innovation | Intel Club | Hardware and software workshops and engineering clinics |
| Technical and innovation | Idea Genesis Club | Student ideas, startups and innovation challenges |
| Technical and innovation | Robotics Club | Robotics, automation and competitions |
| Technical and innovation | Innovative Club | Interdisciplinary projects and SAC collaborations |
| Culture, literature and media | Akriti | Dance, music, festivals and Pegasus |
| Culture, literature and media | The Lexis Club | Debates, public speaking, writing and communication |
| Culture, literature and media | Film & Photography Club (FAP) | Photography, filmmaking and event coverage |
| Culture, literature and media | Luminous Club | Student engagement and campus activities |
| Service, sports and campus units | Sahaya | Outreach, charity and welfare |
| Service, sports and campus units | NSS Unit | Community volunteering |
| Service, sports and campus units | NCC | Cadet training and service |
| Service, sports and campus units | Sports Club | Cricket, basketball, volleyball and indoor games |
| Service, sports and campus units | Parivartana | Awareness drives and festivals |
| Professional and departmental | ACSE | Association of Computer Science and Engineering, careers and clinics |
| Professional and departmental | IEEE | Engineering and technology |
| Professional and departmental | CSI | Computer Society of India |
| Professional and departmental | ISTE | Indian Society for Technical Education |
| Professional and departmental | AIMERS | Artificial Intelligence Medical and Engineering Researchers Society |

Credit the makers with “Built by CodeOHolics Community · CMR Technical Campus” on the loading screen, on a plaque at the entrance and in About. Keep a small clickable “Built by CodeOHolics” signature in the campus UI. Link it to the community room and a credits page with editable contributor names, roles and consented links. Use supplied or verified community URLs only. Do not fabricate team members, official endorsements, logos or social accounts.

## Events, the drone and attendance

Use a single event record across the club page, drone, notices, campus posters, auditorium, calendar, member dashboard and admin views. Any organiser edit must propagate everywhere.

1. A club lead creates a draft with host club, collaborators, title, short banner text, description, poster, category, physical venue, optional online session, mode, start and end, registration window, capacity, eligibility, contact and agenda. Store UTC and show Asia/Kolkata dates and times. Warn about conflicting physical bookings. Submit for approval. An admin can return it for changes, publish, reschedule, cancel or archive it.
2. A campus admin can feature a published event or general notice with priority, start and expiry. Animate a small quadcopter with spinning rotors, a shadow, two tethers and a gently moving banner. Let it pause where text is easy to read. Cycle through up to three active highlights. Keep it clear of labels and controls. Tap the banner to open the correct event, register or navigate there. Offer the same items in a persistent accessible notice board. In reduced motion use a stationary banner. Hide expired, cancelled and unpublished events immediately. When nothing is featured, let the drone park.
3. Let approved members register at the virtual auditorium desk or through an event link. Preserve the selected event across sign-in. Show remaining seats, deadline, confirmation, waitlist position, cancellation, add-to-calendar and a personal pass under My Events. Enforce deadlines, eligibility and capacity on the server. Use a database transaction with an event row lock and unique member/event constraint. Handle simultaneous last-seat requests and promote the oldest eligible waitlisted member on cancellation. Notify affected members in-app.
4. During a live virtual or hybrid session, let registered members enter that event's auditorium, choose an open seat, wave and view the agenda or organiser-provided live content on stage. Allow a validated livestream embed or an external meeting link restricted to eligible attendees. Without a stream, show the live programme and organiser announcements. Use atomic seat allocation and release abandoned seats after a reconnect grace period. Keep only one active seat per person per session. Offer an accessible seat-free join action.
5. Track registrations, virtual joins and physical check-ins separately. An avatar walking into a room never proves physical attendance. For in-person events, issue an opaque, event-bound QR pass. An authorised organiser scans it or uses a manual roster lookup. Validate on the server, prevent replay and wrong-event check-in, and log corrections. Never encode private student information in a QR. Keep the real venue prominent even when registration happens in the virtual auditorium.

## Administration

Provide protected /admin and club management routes. Design these for quick work on a laptop and phone. Use real counts, searchable tables, filters, pagination, useful empty states, inline validation, confirmation for destructive changes and an audit history.

- Campus admins manage member applications, decisions, suspensions, abuse reports, club records, club lead assignments, event approvals, venues, drone scheduling, notices and credits. Include a preview of exactly what the flying banner will show.
- Club leads manage only their assigned organisations, submit events, view their permitted rosters, operate check-in and export minimal CSV reports with spreadsheet formula protection. They cannot approve themselves, assign roles or feature their own announcements campus-wide.
- Show registrations, waitlisted members, virtual joins and physical check-ins separately by event, club and date. Provide a member-facing My Events page and verification inbox.
- Record actor, target, action, timestamp and reason for sensitive operations. Restrict audit access. Document a secure one-time bootstrap for the first admin, with no public role selector or shared production password.

## Engineering requirements

For a fresh repository use Next.js App Router, strict TypeScript, Tailwind CSS, Phaser 3 for the world, and Supabase for PostgreSQL, Auth, Storage and Realtime. Use compatible stable versions and commit a lockfile. Prefer the existing package manager. Keep React in charge of accessible UI and Phaser in charge of rendering, input, movement and camera. Mount the world client-side once, clean up listeners and timers, and use typed events to connect the two. Do not re-render React on every movement frame.

- Keep scene definitions, original art, character layers, pathfinding and interface components independently editable. Make event, club and member URLs deep-linkable. Back navigation should restore the previous view.
- Use SQL migrations, foreign keys, indexes, uniqueness constraints and auditable server functions for sensitive writes. Cover private applications, visible profiles, social links, avatars, roles, clubs, memberships, events, venues, registrations, attendance, seats, notices, notifications, reports, contributors and audit logs.
- Enforce access in database row-level security, storage policies and server handlers. Keep privileged keys server-only. Prevent role and approval fields from being changed by applicants. Use private, expiring access for any optional review evidence and document deletion. Validate uploads, inputs and URLs, rate-limit abuse-prone actions and test forbidden requests directly.
- Use authenticated, scene-scoped realtime channels for opted-in presence. Send bounded movement updates with interpolation and reconnect handling. Derive identity from trusted sessions. Remove stale avatars and respect privacy changes promptly. Never store a permanent movement trail. Never show offline members as live. Keep the directory available without presence.
- Use sprite atlases, lazy-loaded interiors, camera culling, pooled labels, and a lower-detail option for weaker phones. Target smooth interaction on a midrange Android device and desktop. When the renderer fails, preserve access through the list view. Respect safe areas and portrait screens.
- Provide a clearly marked local demo mode that works without cloud credentials, with fictional profiles, a pending application, sample clubs and event states, and a local-only switch between guest, member, club lead and admin. Use a shared data interface so demo and production follow the same rules. Include a demo Project Doomsday session hosted by CodeOHolics, a cultural event and a sports event with relative dates. Keep demo fixtures and role switching out of production. Missing production configuration must fail safely.
- Supply a working Supabase implementation alongside the demo. Include .env.example, migrations, deterministic seeds, a local setup script, README, deployment steps, role matrix, art/source inventory, and brief instructions for replacing approximate scenes, adding a classroom, approving a member and featuring an event. Do not publish publicly or provision paid resources.

## Build order and proof of completion

Create a compact implementation checklist in the repository. Complete each milestone and continue to the next.

1. Build a polished playable route from gate to classroom to auditorium. Include one interactive student, the drone, a functioning event panel, registration and CodeOHolics credit. Inspect screenshots at desktop and phone sizes and fix awkward composition, unreadable signs and obstructed paths before expanding the map.
2. Add all remaining campus scenes, room data, custom avatars, profiles, search, approvals, privacy controls and the 19 organisations.
3. Complete event publishing, notices, attendance, admin tools, persistence and realtime synchronisation. Test with two independent browser sessions.
4. Finish accessibility, security, performance and documentation. Run type checks, lint, unit and database tests, Playwright flows and a production build. Fix issues and repeat affected checks.

Prove these scenarios with tests and concise results.

- A guest explores on mobile, walks through a door, returns outside and reaches the same event from the drone and the notice board.
- An applicant is invisible until approval. After approval the correct name, optional company and batch appear. Hiding a company removes it from tags, search results and public responses.
- A student finds classmates through the board, opens a LinkedIn link and closes the panel without losing their seat or camera position.
- A CodeOHolics lead submits an event. A campus admin publishes and features it. A second session receives the correct banner and stage update. Cancelling the event removes the promotion and alerts registrants.
- Two members contend for the last spot. One succeeds and one joins the waitlist. A cancellation promotes exactly one person. Duplicate requests never create additional reservations.
- Two attendees cannot claim one virtual seat. Reconnecting restores a valid session. Joining virtually never increments physical check-ins. A reused or wrong-event QR cannot count twice.
- A club lead cannot edit another club, an applicant cannot self-approve and a guest cannot fetch private data. A suspended account loses restricted access.
- Inspect the gate, classroom, auditorium, busy map, profile, drone and admin screens at 390 × 844 and 1440 × 900. Verify keyboard and reduced-motion operation and test a low-detail scene.

Finish with the exact local run commands, how to try each role, screenshots, test results and any unverified campus details or external setup still required. State exactly which checks ran against a real database and which ran in demo mode. Never report a check as passing if you could not run it.
