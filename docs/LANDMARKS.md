# Landmarks

Six towers to visit, each drawn from a real one, on a viewer page of their own. They stand in the real square mile at real coordinates, but only the viewer shows them. Alex picks which of them go into the game.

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
| `node tools/landmarks/page.ts` | Tries the page like a visitor: keys, controller and phone. `npx vitest run tests/landmarks` walks in four directions from every place |
| `node tools/landmarks/ship.ts` | The page as a folder, `out/landmarks/site` |
| `python3 tools/landmarks/signs.py`, `surfaces.py` | The signs and the scanned surfaces again |

`npm run dev`, then `/landmarks.html#crown-5`, opens the fifth place of a tower.

## How it works

- `tools/landmarks/towers/*.ts` say what a tower is made of, with the `Mason` in `mason.ts` and the furniture in `things.ts`. Nothing is modeled by hand
- `bake.cpp` follows light through the finished tower. Every corner keeps what reaches it, and each room has a small grid of light for people and reflections
- `src/landmarks/landmarks.ts` lists the towers, their places and where they stand. `src/landmarks` is the page, and nothing in the game imports it
- Visitors walk on the real triangles (`walk.ts`), so what looks solid is solid

## Traps

- A floor cut into long thin triangles shows streaks, since light is kept at the corners. `plate()` lays an even net
- A lamp inside a room should add up to about half its floor in brightness times area. More of it fogs the room
- The towers stand on lots of today's `mile()` plan. When the plan moves, `at` and `half` move with it, then `tools/landmarks/streets.ts` and all six builds

## Bringing one into the game

The rules need boxes for it (`Space` in `src/sim/solid.ts`), from the same builder. Drawing it means loading its file when you come near, and letting the city leave out the lot, as `around.ts` does for the viewer.
