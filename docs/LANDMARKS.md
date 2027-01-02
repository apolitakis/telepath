# Landmarks

Towers to visit, each drawn from a real one, on a viewer page of their own. Alex liked the first six on 2 January 2027 and asked for ten more. All sixteen are on the viewer page. All of them also stand in the game's city, 1 to 2 MB each.

| Tower | Drawn from | Kept from the real one | Where you can go |
|---|---|---|---|
| Floating Garden 浮庭 | Umeda Sky Building, Osaka | Two towers, a roof between them with a round hole, escalators across the drop | Plaza, lobby, escalator, garden with a pond, the edge of the hole |
| Hung House 吊楼 | HSBC Building, Hong Kong | Floors hanging from masts, open ground under a glass belly | Plaza, under the belly, atrium, banking floor, roof cranes |
| Ten Thousand Rooms 満室 | Nakagin Capsule Tower, Tokyo | Capsules with round windows on concrete shafts | Alley, front desk, bridge between the shafts, one open room |
| The Crown 王冠 | Chrysler Building, New York | Brick in steps, steel arches with triangle lamps, eagles | Street, lobby, club behind the arches, ledge with the eagles |
| The Twist 捻塔 | Leeza SOHO, Beijing, and Shanghai Tower | Two halves that turn around a gap as high as the house | Street, atrium, bridge, pool |
| The Loop 環 | CCTV Headquarters, Beijing | Two leaning towers that meet in an overhang, braces as dense as the load | Under the overhang, hall with glass in the floor, studio, plaza |

The ten that came after:

| Tower | Drawn from | Kept from the real one | Where you can go |
|---|---|---|---|
| Night Ship 夜船 | Marina Bay Sands, Singapore | Three towers that carry a ship | Canal hall with boats, pool at the edge, bow with bell and wheel, bar |
| Tollgate 関所 | Gate Tower Building, Osaka | A motorway runs through the house | The ramps, a toll hall on the seventh floor, under the spiral, roof |
| Willow 柳 | Canton Tower, Guangzhou | A net of pipes that turns and narrows to a waist | Hall, a stair around the empty waist, roof garden, crown |
| The Cocoon 繭 | Mode Gakuen Cocoon Tower, Tokyo | A white web around an egg of glass, a school inside | Hall, silk room under the top, a fashion show in the small egg |
| The Pair 二人 | Petronas Towers, Kuala Lumpur | Two towers from stars, a bridge with two legs | Hall, bridge, both halves |
| Eightfold 八重 | Taipei 101, Taipei | Eight cups of glass, clouds of metal, the weight against wind | Hall, two floors around the golden weight |
| White Sail 白帆 | Burj Al Arab, Dubai | A sail of cloth between two wings, a disc to land on | Hall 180 meters high, landing place, dining room |
| Standing Forest 立森 | Bosco Verticale, Milan | Trees on every balcony | Wood, halls, net bridges, a roof with nine gates, a shrine and a hot spring |
| The Stack 積木 | 56 Leonard Street, New York | Glass houses piled up out of line, a mirror drop at the foot | Hall, terraces to climb by jumps, somebody's home |
| Moon Cage 月籠 | Fuji TV Building, Tokyo | Two houses, corridors between them, a ball | Glass tube up from the square, corridors and stairs, a bar in the moon |

The names, signs and insides are our own. Signs mix Japanese and English.

## In the districts

Ten more, one for each district and one for the harbor. What each is for: Round 34 in `docs/IDEAS.md`. Two kinds:

- **Built:** `DISTRICT_LANDMARKS` in `src/landmarks/landmarks.ts`, and its lot in `OUTER` in `src/content/mile/lots.ts`. The Vault at 1250, 2990, Union Central at -1288, 314, the House of a Thousand Baths at 96, -3642, the All Night Wheel at 209, -2061, Furnace Nine at 3471, 1112, The Well at -3100, -3312 and Thousand Gates at -2696, -2296, Raindrop at -2600, -1400, Daybreak Steel at 3400, 2200, Shiomi Base at 3800, -3800, and the Golden Carp Bank at 1942, 3144 with the Gold Line under it
- **Sketches:** the rest of `src/landmarks/drafts.ts`. They stand in their real tile with the right houses around them (`src/landmarks/outer.ts`), but aren't in the game or on the page

`node tools/landmarks/build.ts vault` builds one with the ground around it, and `node tools/landmarks/shot.ts vault 0 1` takes its pictures. Letters on them are shapes, not pictures: new characters go into `tools/landmarks/glyphs.py`.

To move a sketch into the city: move its entry, write its lot in `OUTER`, take its file out of `.gitignore`, then go on as under In the game. What is different out there:

- **Plan:** `settle` in `src/content/city/tile.ts` clears the lot once the tile is done, so nothing else in the tile moves, and makes the towers around it lower. It wants a lot inside one block of one tile. The sea has no tile yet, so what stands in water needs its own way
- **Loading:** `come` in `src/render/lots.ts` fetches one when you are within 3,000 meters, nearest first and one at a time. The smog hides it from 3,400 on. Once there it stays. Arriving somewhere by the map waits for what is within 900 meters
- **Doors:** a street door is an open hole 3 by 3.2 m. A way up needs its stairs as `ramps` in the tower's file, since boxes of 25 cm make no slope

- **A whole tile:** Raindrop, the steelworks and the base are in `WHOLE` in `src/content/city/streets.ts`, so no street runs through them
- **Walls and floors by hand:** these five have their boxes written beside what they belong to, with `stop`, `pillar`, `slant`, `solid` and `field` in `mason.ts`. `node tools/landmarks/hard.ts carp under` collects them, after every change to one. `boxes.ts` would find tens of thousands in rooms this large
- **Below the street:** `pit` on a lot keeps the ground open inside it. `DEEP` in `lots.ts` holds what has no lot at all. Its boxes come with every tile it crosses (`below` in `src/content/city/solid.ts`), it's drawn only for eyes below the street, and `wide` in its entry says how far it reaches. Where it comes out into a river, `HOLES` in `src/content/city/tile.ts` opens the quay

### The Golden Carp Bank and the Gold Line

The hall has a round pond with a hole in its middle, and the hole ends in the vault 24 m down. Behind the gold is the robbers' hole, and it leads 60 m east to a market in an old cistern. West of the vault the bank has a station, and its line runs 800 m to a last stop under The Vault. A corridor with mail tubes goes around the vault from the market to the station. From the market a covered river climbs four falls east to a well and out of the quay at 2558, 3125. Elevators: in the alley at 2117, 3084 to the market, behind the bank to the mail tubes, and in The Vault to the last stop. Guards: `src/content/mile/watches.ts`

### Raindrop, Daybreak Steel and Shiomi Base

- **Raindrop:** a net of steel with film between it, over a mountain, a waterfall, a cave behind the fall and two walks in the trees. Doors at the foot, and an elevator with four stops. Flyers go straight through the film and only hit the steel
- **Daybreak Steel:** one hall from end to end, open at its gates, with the steel running through it
- **Shiomi Base:** a wall with a gate in the south and one to the harbor, hangars, silos, a radar that turns, three ears of concrete, and a war room under a hill

### The Vault

The Office of Public Calm keeps people who can do magic here, and what it took from them. A guarded door, a hall, eleven rooms for guests, and above them a shaft 170 m high with 1,900 drawers. Behind each lit one is a color that belongs to somebody. Yours is the magenta one, on the widened bridge 122 m up. No other drawer may be magenta. The ways in: the street door, and two vents at 50 and 142 m on the front and the back. Up the shaft: by stairs from bridge to bridge only in part, the rest wants Leap or Flight.

### Union Central and the House of a Thousand Baths

Both are open from the street. **The station** has six glass doors into its hall, six more to the trains, an elevator from the hall's east wall to the roof beside the dome, two stairs up to the wings with the Oyster Bar in the east and Lost Property in the west, and platforms behind it. **The bathhouse** has one cloth for men and one for women, and both lead into the same lobby. Glass doors stand between it and the water, never behind the cloths. Behind it is the great bath with the mountain on its wall, and up the stairs a resting room with balconies on three sides. Nobody in either house is for or against you yet

### The Wheel, the Furnace, the Well and the Gates

- **All Night Wheel:** the ground floor is open along the whole street, with 30 aisles, five tills and a noodle bar on the roof. Its 28 cars go round in 260 seconds and stay upright (`still` on a mover). Nobody can ride them yet
- **Furnace Nine:** six flights lead from the yard to the platform 56 m up. The fire inside is open at the tap hole in front, and up through the furnace's mouth for whoever flies
- **The Well:** one walks in between the legs, and the hole goes up 177 m. Three gardens at 57, 100 and 140 m, each with a bridge across the hole to a door that opens only from inside. The elevator's house stands between two legs
- **Thousand Gates:** one path from the lake up to the shrine, in two and a half turns. `awake` in its entry keeps its paint and lanterns in color while the city's neon sleeps, since neither is neon

## Make one again

| Command | What it does |
|---|---|
| `node tools/landmarks/build.ts crown` | Builds the tower, works out its light and writes `art/landmarks/crown.ktx2`. Half a minute to some minutes, `--quick` for a draft |
| `node tools/landmarks/shot.ts crown 4` | A picture of one of its places, into `out/landmarks/shots`. Or `x,y,z,tx,ty,tz,fov` for any place |
| `node tools/landmarks/page.ts` | Tries the page like a visitor: keys, controller and phone. `npx vitest run tests/landmarks` walks in four directions from every place. `npm run check` never opens this page, so run it after a change to `src/landmarks` |
| `node tools/landmarks/ship.ts` | The page as a folder, `out/landmarks/site` |
| `node tools/landmarks/boxes.ts loop crown halo twist hung rooms` | What is solid in them, as boxes for the game's rules, into `src/content/mile/lots`. After every build of a tower in the game |
| `node tools/landmarks/game.ts` | The files the game loads, into `public/landmarks`, with all surfaces in one of them as AVIF and the light of each tower in coarser steps (`src/landmarks/thin.ts`), which halves the file and can't be seen. They are packed with Zstandard, 11 percent smaller than zlib, and the decoder comes with Three.js. Surfaces that the night city wears too come from `public/night`, and the signs lie with the rest. After that, too |
| `python3 tools/landmarks/signs.py`, `surfaces.py` | The signs and the scanned surfaces again |

`npm run dev`, then `/landmarks.html#crown-5`, opens the fifth place of a tower.

## How it works

- `tools/landmarks/towers/*.ts` say what a tower is made of, with the `Mason` in `mason.ts` and the furniture in `things.ts` and `more.ts`. Nothing is modeled by hand
- `bake.cpp` follows light through the finished tower. Every corner keeps what reaches it, and each room has a small grid of light for people and reflections
- `src/landmarks/landmarks.ts` lists the towers, their places and where they stand. `src/landmarks` is the page. The game shares its materials, its `Standing` (one tower with its light) and its files
- Visitors walk on the real triangles (`walk.ts`), so what looks solid is solid

## Traps

- A floor cut into long thin triangles shows streaks, since light is kept at the corners. `plate()` lays an even net
- A lamp inside a room should add up to about half its floor in brightness times area. More of it fogs the room
- The towers stand on lots of today's `mile()` plan. When the plan moves, `at` and `half` move with it, then `node tools/landmarks/build.ts streets` and the towers that moved
- A new tower's block can hold a place that the game needs. Hung House took the only open batting center, and `plan.ts` now moves such a place to another yard. `npx vitest run tests/places` finds it
- `signs.py` puts later signs under the earlier ones. A sign that changes its place in the picture makes every finished tower wrong, since each keeps the corners it was built with
- Things drawn in the same plane flicker. A ceiling needs 3 cm of air under the floor above
- **Floors in one plane:** `node tools/landmarks/flicker.ts sail crown` lists every place where two surfaces lie in one plane, largest first. Run it after laying a carpet or a terrace. Two or three names take a minute, all sixteen take five
- A shader may use 16 textures at most, or Chrome on a Mac draws nothing with it. The towers' material has 14. `watchForProblems` in `tools/browser.ts` counts them in everything that gets drawn

## In the game

`LOTS` in `src/content/mile/lots.ts` says which towers stand in the city. Take one out of the list, and its block is a block of houses again. To put another in:

1. Write its entry in `LOTS`: the same `at` and `half` as in `landmarks.ts`, a door, a place on top, and the tower as a few large blocks for the map, for flying cars and for the far view
2. `node tools/landmarks/boxes.ts <id>`, then `node tools/landmarks/game.ts`
3. Every place of the tower's list should be open to a body: `tests/lots.test.ts` tries them, and the ways between them belong there too. Doors that look open can have a wall behind them that one only sees from inside
4. Its doors and elevators go into `src/content/mile/ways-in.ts`: `docs/DOORS.md`. Without an entry there it doesn't build
5. `npx vitest run tests/lots tests/trials tests/traffic tests/mile`. A tower in the way of a flying course fails there by name

- **Rules:** `boxes.ts` cuts the tower into cells of 25 cm, fills them from outside with somebody's body, and keeps the boxes around what that body can reach. So every room with a way in can be entered, and closed ones cost nothing. A tower of open steelwork makes too many boxes, 64,000 for Hung House at first. `FILLED`, `PLAIN` and `COARSE` there bring that down, and most have about 25,000, White Sail 36,000. A tower's own file can help: `solid` says where its closed floors are, and `ramps` gives the height of stairs and escalators, so that somebody can walk them
- **Slopes:** where a roof or a ramp leans evenly, its boxes get a leaning top (`tilt` on a box, `topAt` in `src/sim/solid.ts`), so nobody climbs stairs that aren't drawn. Low narrow things, such as the rim of a pool, keep their real height. `tests/slopes.test.ts` walks over both
- **Plan:** houses on the lot go after the whole city is laid out, so nothing else moves. Towers around it are lower (`under`), so that one sees it. `crowd` lets them stand higher, or sixteen landmarks would leave the middle of the city flat
- **Picture:** `src/render/lots.ts`. Their light was measured at night. By day `lit()` in `src/landmarks/material.ts` turns the street's lamps down and adds the sky, and rooms keep their lamps
- **From afar:** the large shapes get a lighter version while loading, for 70 meters on (`lighter` in `src/landmarks/standing.ts`). From 350 meters on a tower is three draws and 10,000 to 30,000 triangles: its large shapes as one, the copies of its parts as one, and its windows (`src/landmarks/far.ts`). Shapes may stray 0.7 m there, and keep their corners where the light changes, or the walls get blotches. Lamps stay, however small
- **Near by:** copies of parts are picked by what's in view, in the picture or mirrored in the ground, with 3 degrees to spare so that a small turn needs no new choice. A picture taken all around must call `look` without a view first, and `again` after it
- **Setting:** Landmark Detail, for how far off small parts are shown, and for reflections inside. The big shapes are always drawn, since one has to see them from across the city. Texture Quality on Low halves the surfaces they wear, from the next start on (21 surfaces at 1024 pixels are 235 MB on the graphics card)

The people inside are scenery so far. Powers don't reach them, and they aren't solid.
