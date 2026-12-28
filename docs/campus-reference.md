# Campus sources and art inventory

Reviewed on 28 December 2026. No owner photos or references directory were supplied. Only the written facility descriptions and inventories below were retrievable. All scene art, movement poses, glyphs and booth emblems were drawn in code. No reference images, team profiles, logos or tour data are bundled. This map is unsuitable for physical wayfinding.

| Scene | Evidence accessible during development | Interpretation |
| --- | --- | --- |
| Gate, bus area, walls, shaded paths, grounds, buildings and courtyard | [Mobile tour](https://cmrtc.ac.in/vtour/m/index.html) exposed a JavaScript loading shell. The Chrome and native browser attempts failed before a tour stop could be rotated. [People of Bengaluru](https://peopleofbengaluru.com/) exposed the loading screen and place-based discovery idea. | Original warm brick, ochre, teal, shade trees and a deep blue campus sign. Colours, silhouettes, projections, road and offsets are illustrative. |
| Blocks A–D, corridors, lecture halls | [Class Room](https://cmrtc.ac.in/class-room/) lists 67 codes, AV, LCD projection, smart screens and connectivity. The room codes in src/rooms.ts follow the table in published order including C29, C30, C31 and D002. | Coded floors inferred from the number. Teaching desk, seating, boards, exits and room allocations are illustrative. The gathering board has no timetable authority. |
| Auditorium and lobby | [Auditorium](https://cmrtc.ac.in/auditorium/) describes a 1,200-seat venue with digital AV. The embedded image did not load. | Editable venue capacity and a 60-chair virtual sample with a central aisle. Foyer desk and stage styling are invented. |
| Library and computer centre | [Library](https://cmrtc.ac.in/central-library/) describes an automated catalogue, digital materials and DELNET. [Computer centre](https://cmrtc.ac.in/computer-centre/) describes two centres with 100 computers each and training uses. | Shared study desks, shelves, resource links and a representative computer lab. |
| Indoor complex and outdoor grounds | [Sports Facilities](https://cmrtc.ac.in/sports-facilities/) lists badminton courts, table games and gym facilities. | A representative court and fixture signups. |
| Cafeteria, hostel, dispensary, guest house | [Cafeteria](https://cmrtc.ac.in/cafeteria/) and Amenities links on the above college pages. | Social tables and a serving counter. Residential landmarks stay exterior-only. |
| Administration, placement, seminar halls, staff room, exam section, labs, research centres and advanced training | Infrastructure, Placements and Research listings on the [college site](https://cmrtc.ac.in/class-room/). | Shared facility templates, project boards, member services and directory actions. No office locations or services verified on site. |
| Club square, CodeOHolics room and booths | Master brief and its 19 supplied names | Virtual spaces with original colour-coded stalls and procedural emblems. No official affiliations or contributor identities inferred. |

## Art files
- src/world/pixels.ts contains a small bitmap alphabet and primitive drawing routines. outside.ts contains ground, rooflines, gate, bus, trees and props. inside.ts generates the indoor set on demand.
- avatar.ts draws layers for the portraits and animated atlases. engine.ts performs sorting, tracking, hit testing, tag layout and camera transforms. map.ts stores editable door anchors, collision bounds, floor plans and interaction props. routes.ts implements A*.
- src/ui.tsx contains the drone, UI crest and booth emblems. Lucide supplies the interface icons. No remote fonts, external textures, reference site APIs or media streams are needed for the demo.

For a fidelity pass request a straight-on gate photo and both oblique entrance approaches, an overhead plan with authorised block positions and accessible paths, bus lane looking inward, central courtyard facing each block, corridor floor signs, a classroom from the rear corner and the teaching wall, auditorium foyer facing both doors, centre aisle and view from the lectern, library stacks, computer stations, canteen counter, sports entrances and the exterior hostel boundary. Remove faces and private information and secure permission before using photos.

To update the map, change the anchor in places, adjust the path network and clear() together and redraw its layered facade. Add a room code to src/rooms.ts after checking the inventory, set its default rows in interior(), and run the route suite. No code change is needed to edit the venue capacity.
