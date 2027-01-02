# Landmarks

Towers to visit, each drawn from a real one, on a viewer page of their own. The first six also stand in the game's city, since Alex liked all of them on 2 January 2027 and asked for ten more.

| Tower | Drawn from | Kept from the real one | Where you can go |
|---|---|---|---|
| Floating Garden 浮庭 | Umeda Sky Building, Osaka | Two towers, a roof between them with a round hole, escalators across the drop | Plaza, lobby, escalator, garden with a pond, the edge of the hole |
| Hung House 吊楼 | HSBC Building, Hong Kong | Floors hanging from masts, open ground under a glass belly | Plaza, under the belly, atrium, banking floor, roof cranes |
| Ten Thousand Rooms 満室 | Nakagin Capsule Tower, Tokyo | Capsules with round windows on concrete shafts | Alley, front desk, bridge between the shafts, one open room |
| The Crown 王冠 | Chrysler Building, New York | Brick in steps, steel arches with triangle lamps, eagles | Street, lobby, club behind the arches, ledge with the eagles |
| The Twist 捻塔 | Leeza SOHO, Beijing, and Shanghai Tower | Two halves that turn around a gap as high as the house | Street, atrium, bridge, pool |
| The Loop 環 | CCTV Headquarters, Beijing | Two leaning towers that meet in an overhang, braces as dense as the load | Under the overhang, hall with glass in the floor, studio, plaza |

The names, signs and insides are our own. Signs mix Japanese and English.

## Make one again

| Command | What it does |
|---|---|
| `node tools/landmarks/build.ts crown` | Builds the tower, works out its light and writes `art/landmarks/crown.ktx2`. Half a minute to some minutes, `--quick` for a draft |
| `node tools/landmarks/shot.ts crown 4` | A picture of one of its places, into `out/landmarks/shots`. Or `x,y,z,tx,ty,tz,fov` for any place |
| `node tools/landmarks/page.ts` | Tries the page like a visitor: keys, controller and phone. `npx vitest run tests/landmarks` walks in four directions from every place. `npm run check` never opens this page, so run it after a change to `src/landmarks` |
| `node tools/landmarks/ship.ts` | The page as a folder, `out/landmarks/site` |
| `node tools/landmarks/boxes.ts loop crown halo twist hung rooms` | What is solid in them, as boxes for the game's rules, into `src/content/mile/lots`. After every build of a tower in the game |
| `node tools/landmarks/game.ts` | The files the game loads, into `public/landmarks`, with all surfaces in one of them as AVIF and the light of each tower in coarser steps (`src/landmarks/thin.ts`), which halves the file and can't be seen. Surfaces that the night city wears too come from `public/night`, and the signs lie with the rest. After that, too |
| `python3 tools/landmarks/signs.py`, `surfaces.py` | The signs and the scanned surfaces again |

`npm run dev`, then `/landmarks.html#crown-5`, opens the fifth place of a tower.

## How it works

- `tools/landmarks/towers/*.ts` say what a tower is made of, with the `Mason` in `mason.ts` and the furniture in `things.ts`. Nothing is modeled by hand
- `bake.cpp` follows light through the finished tower. Every corner keeps what reaches it, and each room has a small grid of light for people and reflections
- `src/landmarks/landmarks.ts` lists the towers, their places and where they stand. `src/landmarks` is the page. The game shares its materials, its `Standing` (one tower with its light) and its files
- Visitors walk on the real triangles (`walk.ts`), so what looks solid is solid

## Traps

- A floor cut into long thin triangles shows streaks, since light is kept at the corners. `plate()` lays an even net
- A lamp inside a room should add up to about half its floor in brightness times area. More of it fogs the room
- The towers stand on lots of today's `mile()` plan. When the plan moves, `at` and `half` move with it, then `tools/landmarks/streets.ts` and all six builds
- A shader may use 16 textures at most, or Chrome on a Mac draws nothing with it. The towers' material has 14. `watchForProblems` in `tools/browser.ts` counts them in everything that gets drawn

## In the game

`LOTS` in `src/content/mile/lots.ts` says which towers stand in the city. Take one out of the list, and its block is a block of houses again. To put another in:

1. Write its entry in `LOTS`: the same `at` and `half` as in `landmarks.ts`, a door, a place on top, and the tower as a few large blocks for the map, for flying cars and for the far view
2. `node tools/landmarks/boxes.ts <id>`, then `node tools/landmarks/game.ts`
3. `npx vitest run tests/lots tests/trials tests/traffic tests/mile`. A tower in the way of a flying course fails there by name

- **Rules:** `boxes.ts` cuts the tower into cells of 25 cm, fills them from outside with somebody's body, and keeps the boxes around what that body can reach. So every room with a way in can be entered, and closed ones cost nothing. A tower of open steelwork makes too many boxes, 64,000 for Hung House at first. `FILLED`, `PLAIN` and `COARSE` there bring that down, and about 25,000 is the most so far
- **Plan:** houses on the lot go after the whole city is laid out, so nothing else moves. Towers around it are lower (`under`), so that one sees it
- **Picture:** `src/render/lots.ts`. Their light was measured at night. By day `lit()` in `src/landmarks/material.ts` turns the street's lamps down and adds the sky, and rooms keep their lamps
- **From afar:** the large shapes get two lighter versions while loading, from 70 and from 350 meters on (`lighter` in `src/landmarks/standing.ts`). They keep their corners where the light changes, or the walls get blotches
- **Setting:** Landmark Detail, for how far off small parts are shown, and for reflections inside. The big shapes are always drawn, since one has to see them from across the city. Texture Quality on Low halves the surfaces they wear, from the next start on (21 surfaces at 1024 pixels are 235 MB on the graphics card)

The people inside are scenery so far. Powers don't reach them, and they aren't solid.
