# Manhattan

The real island as a third map, `?map=manhattan`, beside the city of Hue and Cry and apart from it. Alex asked on 2 January 2027 for "a faithful recreation of manhattan using the same modeling techniques and running in the same engine using open map data", with Sonnet on sub tasks and higher models on the architecture. The plan for the reader is a doc: https://claude.ai/artifact/AYxxAihiKQLCw28JErrNR5

**What faithful means:** somebody who knows the place should know which corner they are on. What the data has (outline, height, setbacks, year, use, curbs, trees, shops) is taken as it is. What it doesn't have (the face of a wall) is worked out from year, class and height, the way such houses really look. No lore, no Japanese signs, no flying cars unless a switch asks for them. Shops keep their real names as plain letters. No logos.

## How it is made

| Step | Where | What |
|---|---|---|
| Fetch | `tools/manhattan/pull.py`, `city.py` | Overture, NYC Open Data, NOAA laser scan, into `~/ny` (not in git, 2 GB) |
| Work out | `houses.py`, `scan.py`, `ground.py`, `things.py`, `trees.py`, `shops.py` | Houses in tiers, pieces of ground, street things, shops, as JSON |
| Pack | `node tools/manhattan/pack.ts` | `public/manhattan/island.ktx2`, 9 MB, corners in steps of 5 cm |
| Read | `src/content/island` | `islandTile(i, j)` gives one tile of 400 m, `form.ts` is the format |
| Draw | `src/render/island` | `stream.ts` builds tiles near you, `far.ts` all others as plain walls, `house.ts` turns a house into walls |
| Fronts | `src/lab/art/grow/newyork` | How each kind of house looks, one file each |

**Frame:** meters. The island is turned by 61.67 degrees so that avenues run along z. -z is uptown, +x is the East River, 0,0 is 5th Avenue and 34th Street. Tiles run from x -4200, z -16400.

**Places** (x, z): Times Square -503,-936. Flatiron 97,868. 5th Av and 59th St 44,-2028. Greene St in SoHo 262,2990. Wall St 393,5048. Bryant Park -102,-604. West Village -487,2135. Grand Central 409,-686. Battery 385,5802. Columbus Circle -485,-2042. Harlem -607,-7483. World Trade Center -126,4600.

## Traps

- Outlines run counterclockwise from above, as walls in `city.ts` do. The cut parts of a tier (`parts`) run the other way
- `Box.plan` must be convex. `Place.reach` must stay small, since the pathfinder makes room for all of it
- The ground is flat at 0 and the shaders count on it. Hills come later. `h.g` in the JSON has the real height of every house
- A house is built twice: the far half (`b.far`) is always drawn and goes into `b.kit`, the near half (`b.near`) comes when you are within 180 m and may only hang parts with `b.cells.hang` or draw into `b.fine`. What the near half draws into `b.kit` is thrown away
- Fronts look flat without parts when `grows` is off in `growCity`

## Keeping up with flight

With every power at the top one flies 72 m a second, and about 100 in a dive. `node tools/manhattan/flight.ts 100` flies the rules' side of it without a browser and says what held up a frame. `stream.ts` works out cars, lanes and sidewalks of a tile right after drawing it (`warmCars`, `warmDriving`, `warmWalks`), so the rules find them done. How wide each road is takes the ground of the whole island, 19 seconds, so `pack.ts` does it (`roads`).

## Neighborhoods

`tools/manhattan/hoods.py` makes `src/content/island/hoods.json`, 64 neighborhoods and parks with their outlines, in a second. The city's planners draw 38 areas (NTAs) that often hold several neighborhoods, so each block of the census goes to the nearest point that OpenStreetMap has for one of them, and borders run along streets. Points that were missing or misleading are in `POINTS`, and what each area may be called in `AREAS`. `hoodAt` in `places.ts` says where one is, with the rivers. The map, the minimap and the name on entering all read it. When the name shows: `src/app/arrivals.ts`.

## Trees

`trees.py` finds them in the laser scan (parks, yards, banks) and reads the heights of the street trees there too: run it after `things.py`, before `pack.ts`. The grown models are elm, oak and cherry from `tools/forge/grove.py` (no bake, needs only numpy and Pillow). `src/render/island/trees.ts` draws them: models near you, a low crown for each of all the others.

## People

`walks.ts` works out where people walk around the player: a line on each side of every street between its corners, zebras across the arms of each meeting, paths of parks, and links between them, none through a house or trunk (`tests/island-walks.test.ts`). `islandThrong` fills it by the open shops within 130 m and by the green. Police don't come.

## Parks

Paving inside Central Park's box becomes `path` when a tile is unpacked (`index.ts`), so it is asphalt in six-sided blocks with a low stone edge, brick and granite by Bethesda Terrace. Lawns have blades, fallen leaves and bare earth near the eye (`src/render/island/grass.ts`, its reach by the setting for small things). Posts stand along paths every 24 m, and benches in parks are wooden (`tools/forge/parkthings.py`).

## Fronts

`newyork/manner.ts` is the contract, `newyork/brownstone.ts` the example. `house.ts` (`chosen`) says who wears what by class, year, height and part of town: no house borrows a front of the other city. A curtain wall is `glazed`: its `walls` is the color of its glass. The island is washed (`tidy` in `render/day.ts`): a third of the city's grime, and far windows don't mirror the picture taken at the middle of the map. Find houses to look at with `node tools/manhattan/find.ts tenement 6`, then `node tools/eye.ts "map=manhattan&mute" <line from it>@12.5`. Opening the map takes 25 s in the cloud and each picture 15 to 60 s more, so take several places in one run, and run it in the background: a command is cut off after two minutes.

A front is right when a New Yorker would place it, which comes from proportion first: size of the bay, height of the floor, how much wall is between windows, what the top and the ground floor do. Parts are drawn twice, with `near` and without, and the outline version stays under 60 triangles, since it stands there thousands of times. The near one may have a few thousand.

## Times Square

`render/island/timessquare.ts` hangs screens on the real walls around the bow tie, marquees in 44th to 46th Street and the red steps, as one mesh in one draw that is there from the start. The pictures are drawn by its shader, and every word in them is made up. Nobody can stand on the steps yet.

## House rules for packages

- One package, its own files. Touch shared files only where the brief says so, by adding lines
- Look at real photographs in your memory of the thing, name its five telling features, build those, then look at your own picture and say what is still wrong. At least three rounds
- Seen from the street at noon (`@12.5`), at night (`@22`) and from a roof
- Code style as around it: short names, plain comments that say why, no `any`, `npx tsc -p tsconfig.json` and `npx oxlint` or the repository's lint clean
- Commit on your own branch, never push, never touch `main`

## Famous houses

`src/render/island/landmarks` draws the houses that everybody knows, each by the city's number of the building (BIN): `index.ts` is the registry, and `house.ts` asks it first. They are the Empire State, Chrysler, One World Trade Center with its two pools, Flatiron, Grand Central and the slab behind it, 40 Wall, Woolworth, Citigroup Center, 432 Park and 30 Rockefeller Plaza. A new one is a `Landmark` (`common.ts`) with these parts:

- `build` draws it in place of the plain fronts, on the real tiers (`runs` gives the walls that show, up to a height) or whole where the data is too crude
- `crown` is what shows from any distance while its tile isn't built, as one small mesh with its own paint (`farmesh.ts`), which `far.ts` hides once the tile is there
- `far` sets the color and bay of its plain walls, and where they end
- What one can stand on beyond the data is in `src/content/island/landmarks.ts`, since the rules have no Three.js: the Chrysler's eagles and crown, the masts, the steep roofs

`tools/hold.ts` didn't always pick up a new file while a map was open. Close the map and open it again.

Not built yet: Radio City's marquee, Lipstick, Hearst, One Vanderbilt, Central Park Tower, 111 West 57th, the Guggenheim, the Met, St Patrick's, the Public Library, the United Nations, Madison Square Garden, the Vessel, the Dakota and Washington Square Arch.

## Looking for broken houses

`node tools/manhattan/walls.ts` takes 8 seconds and draws nothing. For every wall it asks what stands half a meter before it, and counts what has free air there and isn't drawn. Run it after `pack.ts`. About 100 houses stay on its list: most are two records of the same building, one inside the other.

## Elevators

`src/content/island/lifts.ts` is written by `node tools/manhattan/lifts.ts` (a minute, again after every `pack.ts`): it takes the famous houses and the tallest one of every 260 meters, looks for room before a wall on the street and for the highest flat roof, and writes both ends. They stand before the wall as small houses, since pillars and shop windows are drawn in front of what is solid. `FAMOUS` in the tool has names and heights for some. `tests/island-lifts.test.ts` tries all of them. The map shows them as arrows. How elevators work is in `docs/DOORS.md`.

## Bridges, piers and the statue

`src/content/island/bridges.ts` has their lines (from the bridge lines and supports of the map data), dimensions, deck heights and what is solid; `render/island/bridges.ts` draws them with the city's kit and material. Each bridge has a plain shape that is always there and parts of 36 m that are built within 400 m of you. Heights are given over the water, which lies at -3.2. Pen dirt below zero, unused by the city, means two things in their material: on a lamp (-0.3) it only burns at night, elsewhere it is floodlight. One can walk and land on decks, the Brooklyn promenade and tower tops (`tests/island-bridges.test.ts` walks the promenade). The piers are cut into convex pieces by `tools/manhattan/piers.py`; the buildings on them come with the houses. Brooklyn, Manhattan, Williamsburg, Queensboro, George Washington, Triborough (its span to Queens only) and Hell Gate stand; the Harlem River bridges share one simple form. Cars don't drive on the decks yet.

## Across the water

`tools/manhattan/shores.py` (40 s, before `pack.ts`) makes Brooklyn, Queens, the Bronx, New Jersey and the harbor's islands into `~/ny/shores.json`: land as convex pieces in the tiles' cells, its edges as walls, parks, main streets, crowns, and 47,600 houses as one turned box each (all within 3 km of the island, only above 35 m out to 7 km, row houses of a block joined). New Jersey's strip west of -74.05 it fetches itself, and the ground's height comes from the Terrarium elevation tiles: the Palisades are shelves at 27, 48 and 78 m. The island file grew by 0.6 MB. `content/island/shores.ts` unpacks it and gives what is solid within 300 m, `render/island/shores.ts` draws it (about 22 draws and 0.7 million triangles more), and `render/island/skyline.ts` is a coarse chart of heights that the river's shader looks into for its reflections. Nobody walks or drives over there, and the map has no places there.
