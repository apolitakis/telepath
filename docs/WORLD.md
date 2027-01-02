# How the world is built

The house rules for the city, asked for by Alex on 1 January 2027. They come from `docs/CITY-DATA.md`, where Manhattan and Tokyo were measured, and from what looked wrong in pictures. Code points here, and a new part of the city starts here.

**In one line:** the city is a set of rules, not a set of files. A tile of 400 meters is made from its place on a chart whenever somebody comes near, always the same, and thrown away behind them.

| | |
|---|---|
| Size | 9.6 km on a side, and the sea around it, 28.4 square miles of land, 24 by 24 tiles |
| Built | 88,000 houses and 307,000 shops with a name in two languages, 120,000 of them on the street |
| Parts | The square mile in the middle, nine districts, an airport and docks |
| Lore | The Pacific Union 太平洋連合: two countries that became one city, so everything is written in both languages |

## The nine districts

| District | After | Houses | How one knows it at a glance |
|---|---|---|---|
| Midtown 中町 | Midtown Manhattan, Shinjuku | 4 to 16 floors, towers to 190 m | A bit of everything around the mile |
| Old Battery 旧砲台 | Financial District, Marunouchi | 7 to 14 floors, towers to 360 m | Canyons: the highest towers over the narrowest crooked lanes, dark at their feet |
| Canalside 運河町 | Tribeca | 5 to 8 floors of cast iron | Wide cobbled streets, loading docks, tall windows, few signs |
| High Garden 高庭 | Chelsea | 3 to 6 floors of brick | Long blocks of row houses with stoops and trees |
| Lower Town 下町 | Yanaka, Shin-Okubo | 1 to 3 floors of wood | Tiled roofs, paper doors, lanes of four meters, a shrine on every corner |
| Kagura 神楽町 | Kabukicho, Akihabara | 6 to 12 floors, 8 to 15 m wide | Signs over signs up the whole front, open all night |
| Ironworks 鉄工町 | Kawasaki, Red Hook | Halls of 1 to 3 floors | Saw-toothed roofs, tanks, chimneys, nobody on the street |
| Hikari Heights 光ヶ丘 | Takashimadaira | Slabs of 9 to 15 floors | Long fronts of equal windows in green courts |
| Commons 中央公園 | Central Park, Yoyogi | None | Trees, water, a shrine, and the skyline around them |

## Rules for a district

1. **Height, density and decor all differ from its neighbors.** If two districts differ in one of them only, they are one district. Stand in the street with the signs off: it must still be clear where you are
2. **The width of a front comes first.** 15 to 29 meters reads as Manhattan, 7 to 15 as Tokyo. No paint can change that afterwards
3. **Streets have an age.** Old parts are crooked: every tile has its own streets, so nobody sees more than 400 meters. Planned parts run on from tile to tile, and avenues cross everything
4. **Every district has one thing that is highest,** and it isn't at its edge. Towers fall off toward the water, so the skyline has peaks and a harbor view
5. **Tall means empty at the feet, low means busy.** Shops per front: Kagura nine of ten, Ironworks one or two
6. **One lamp color each,** the cheapest way to know where you are at night. Houses stay gray, brown and wet. Color belongs to signs, and each sign has a hue of its own
7. **Sidewalks belong to a district too.** What stands along curbs and walls, and how often, is a table in `src/content/city/sidewalks.ts`. Nothing may be so deep that people can't get past: `tests/walks.test.ts` tries every street

## Rules for shops and places

1. **The base is everywhere:** cafes, convenience stores, hair, pharmacies, bars. Clusters lie on top
2. **A cluster is one or two blocks of one street,** never a quarter. Karaoke finds karaoke, records find instruments, butchers find grocers, garages find metal works. Chance decides the first shop, its neighbors decide the next
3. **A district has tastes,** as factors on the trades (`taste`). It never forbids the base
4. **Shops go up as well as along.** Bars, clinics and salons sit upstairs, each with a name on the sign at the corner
5. **About every 200 meters is a place without a house:** a court, a garden, a fox shrine, stalls, now and then a whole block. A place needs something one can name from across the street
6. **Every place is solid as it looks.** Cloth and leaves let you through, nothing else does

## Names and words

- Streets that run east are numbered. The crossing is on 50th Street, and below 1st Street they count up again as South Streets. Avenues and lanes have names, and crooked parts have no numbers at all
- House numbers count up to the east and to the north. Odd ones are on the north and the west side
- Everything has an English and a Japanese name that mean the same or sound the same, never filler. No real brands, no names from the map data
- On a sign, both languages share the space: large in one, small in the other. A little over half lead with Japanese
- New characters need `python tools/letters/bake.py <folder of fonts>` again, which puts them into `screen/letters.webp`

**On entering:** `partAt` names the place you are in, and `src/app/arrivals.ts` says when to show it: after 0.8 seconds there, and not again until you were away for a minute. A new district or quarter needs nothing but a name of its own in both languages. The setting is Area Names.

## Rules for building it

1. **The same place, the same city.** A tile follows from its column and row through `dice`. No clock, no `Math.random`, no memory of what stood there
2. **Whatever one sees is what one bumps into.** The picture, the solid boxes, the map and the cars all read one plan. Don't put anything into one of them alone
3. **One plan for both.** The square mile and the tiles have the same shape (`Mile`), so whatever draws one draws the other
4. **Small steps.** Whatever builds a tile is a generator that stops every few milliseconds. A frame may spend 5 ms on it
5. **Many of one thing, one draw.** A new prop is one shape with many places. A tile may add a dozen draws, never one for each house
6. **People are what costs most.** Each takes about 12 draws, so the 160 in Kagura are two thirds of its 2,300 to 2,850 draws. With Crowd Density on Low it has 64 people and 1,320 to 1,730. Measure before raising `PASSERS` or `THRONG`
7. **Detail first, then a setting.** When something is too slow, Small Things and Traffic turn it down. It isn't left out
8. **Test what a bot can see:** nothing overlaps, every road has its face, every shop has a door, every car has air. Look at the rest in pictures: from the street, from 14 meters and from the air, at night and at noon
9. **Shaders count from the eye.** Write `projectionMatrix * vec4(mat3(viewMatrix) * (place - cameraPosition), 1.0)`, never `projectionMatrix * viewMatrix * place`. Kilometers from the middle the second one is off by half a millimeter, another bit in every frame, and thin things flicker. `tests/far-out.test.ts` looks for it

## Water

Alex asked for a sea with features and for rivers on 2 January 2027, then for districts that end at the rivers, and for no canals between them.

- **Two rivers, and they are borders.** The Sumi 墨川 and the Iron 鉄川 run from north to south, and no district lies on both sides of one. Garden Brook and Cotton Canal are the only other water inside. Courses and widths: `src/content/city/rivers.ts`
- **Between the rivers districts meet along streets.** A rough line (`BORDERS` in `districts.ts`) says where, and every block belongs to one side, so the border zigzags from block to block. `districtAt(x, z)` and `gridAt(x, z)` know it. A tile can have several districts, so never ask for the district of a tile
- **Streets end at the quay,** avenues cross on flat bridges. People walk every quay. What a bridge carries above the street is `shore/spans.ts`. Ask `wetAt(x, z)` before putting something somewhere
- **The shore is built by rules too,** without files: `src/content/city/shore`. `kit.ts` makes shapes and the boxes one bumps into from the same numbers, `models.ts` has every lighthouse, crane, ship and plane, `airport.ts` and `docks.ts` say where things stand, `index.ts` lists the places. `src/render/shore.ts` draws each place in one draw, and copies of what moves
- **Planes and ships go by the clock,** like the trains: `planeAt(n, seconds)` and `shipAt(n, seconds)` in `shore/traffic.ts`. Nothing is stored. Four planes land, roll to a gate, and leave again. They stay above 160 m over the statue in the harbor
- **The airport and the docks have no streets,** only ground (`yards.ts`), so nobody walks there and no car comes. Masts with floodlights are `floods` in a plan
- **The water is one sheet** (`src/render/water.ts`) 3.2 m under the streets. It mirrors what wet streets mirror, smeared by three sizes of waves. Each lamp of the city also has a trembling streak in it, worked out from where the lamp and the eye are
- **A new thing in the water** is a function in `models.ts` and a line in `REGIONS`, with a light in `SHINES` and a name in `SIGHTS`. The map follows by itself. `tests/water.test.ts` finds ships that run into it
- **Falling in:** `cityWaters` in `src/content/city/solid.ts` says where water is and which way land lies, and the part called Water in `src/sim/player.ts` swims and climbs out. `tests/swim.test.ts` swims out of every river and along every shore without any power, and names the place where a new wall or roof shuts somebody in. Each quay gets its rungs from `ladder` in `bridges.ts`

## The Loop Line

Two trains go around the crossing, one block out on every side, 8.5 meters over the streets. `src/content/rail.ts` holds the track, the timetable and the stations, and everything else reads from it.

- **A place on the clock, not in memory.** `trainAt(train, time)` says where a train is, how fast it goes and how far its doors stand open. Nothing is stored, so a train can't get lost
- **Solid only near somebody.** `aboard` gives the walls of the cars around one person, `carried` how the floor under their feet moved, `struck` whether a train hit them. The simulation knows them as `Place.aboard`, `carried` and `struck`
- **Riding:** you move with the floor and your view turns with the car. Whoever jumps off keeps the train's speed. The roof and the gangway between cars carry you as well
- **Stations:** North Station 北駅 and South Station 南駅, each with stairs on both ends. A train waits 19 seconds there, and a round takes two and a half minutes
- **Passengers:** about thirty in whichever train is nearer to you, and eight on the platform near you, in `src/sim/riders.ts`. They keep their places until they have a reason to get up. Then they are like anybody on the street, and the floor still takes them along. Crowd Density sets how many. Seats are `RIDING` in `src/content/rail.ts`
- **A new station** is a line in `STATIONS`. What stood where its stairs or legs come down goes away by itself (`railTakes`)
- **How it looks:** the cars are the ten `train*` props. The track, its legs and the platforms are `src/render/dress/rail.ts`. Lamps in the cars light the houses they pass (`railCars` in `src/render/mile-light.ts`)

## Cars, lights and people at the curb

Cars drive on the fourteen wide streets of the square mile. `src/content/streets.ts` holds all of it, and `src/sim/streets.ts` what it does to people.

- **One turn of the lights takes a minute.** First cars go north and south, then east and west, and then every car stands and everybody on foot crosses (`TURN`, `WALK`)
- **A place on the clock, as with the trains.** Each block has a group of up to four cars at its line, and at green all groups move on by one light. `driverAt` says where a car is. Nothing is stored
- **The streets have a clock of their own,** `world.street.time`. While the police are in the street with a vehicle, it stops at red for everybody, and goes on afterwards
- **Lights stand where a street with cars meets one that is no lane** (`lit`). People wait at every driven street, with lights or without, and begin to cross only in the first seconds. Whoever flees doesn't wait and can be hit
- **The masts are props with painted lamps.** What lights up lies on top of them, in `src/render/lights.ts`, so a change to the head in `art/props/signal.py` needs its numbers changed there
- **Something new in the road** fails `tests/streets.test.ts` with its place. Cars drive around the roadworks at the crossing with `DUG`
- **Outside the square mile** nobody drives yet. Each tile only knows its half of an avenue, and a row of green lights there has to follow from the avenue's place in the world
- **Off:** Street Traffic in the settings

## Cradles and glass elevators

`src/content/climbers.ts` finds flat walls toward a street with nothing in their way and hangs something on about 180 of them: a cradle with two window washers, or a glass elevator. Where one is follows from the city's time. They carry whoever stands on them (`HOISTS`), and the two nearest of each kind have people in them (`hire` in `src/sim/riders.ts`). Ropes, arms and rails are in `src/render/dress/climbers.ts`, the moving parts are the files `cradle` and `glasslift`, and their light on the wall is in `src/render/climbers.ts`.

## Building sites

Seven parking lots of the square mile are towers that aren't finished. `LOTS` in `src/content/mile/sites.ts` says which, how many floors, and which way the yard looks. Everything else follows from the lot.

- **The crane** is in `src/content/cranes.ts`. Where its arm and its load are follows from the city's time (`hookAt`). Both carry whoever stands on them, through the same `HOISTS` as the cradles and elevators, where numbers from 1000 on are cranes
- **A new site** needs enough floors that its crane's arm clears every roof within reach. `tests/sites.test.ts` turns every crane once around and names what gets in the way
- **What it lifts** is `CARGO`, one file from `public/props` for each crane

## The ropeway

One line with five masts from the roof at (212, 163) to the sports field at (740, -163). `src/content/ropeway.ts` has all of it, `src/render/dress/ropeway.ts` the shapes, and `src/render/ropeway.ts` moves them.

- **Where a cabin is** follows from the city's time (`cabAt`). All go at 7 meters a second on the cable and at walking pace in a station. In `HOISTS` they are the numbers from 2000 on
- **How high it runs** is `MASTS`: the floor of a cabin as it passes each. Between them it follows from that. `tests/ropeway.test.ts` sends a cabin around and names every tower and every lane of flying cars that it meets, so run it after a change to either
- **What is solid of it** lies at an angle, and boxes here never do. `slabs` cuts such a thing into narrow upright boxes
- **Who lives in a cabin** is `HOMES`, and how it looks is `HOME` with one function for each
- **How it looks:** `src/render/dress/sites.ts` draws all of it by code, so a site takes no room on the page. The frame shows from 900 meters, the small things on a floor from 160
- **Its lamps** are its own light: `siteLight` works out how much falls on each corner, and the shader adds it to the light in the air. A shape's `light` under -1 means that
- **The arc** of whoever welds burns at the same moments in `arcAt` and in the shader of `src/render/sites.ts`. Change both

## The large shrine

Thirteen blocks carry one, and one of them stands in the square mile at (499, -64). `src/content/mile/shrine.ts` lays it out from the size of the block alone, `src/render/dress/shrine.ts` draws it, and `src/render/shoal.ts` has the koi. `waysOf` are the ways people walk there, tied to the sidewalks by `joinWays`, so a stone or a stall on one of them stops the crowd. Anything new that shines goes into `glowsOf` in `places.ts`: it then lights the ground, the grass, people, and the things around it. The thoughts at the wooden tablets are `wish` in `src/content/words.ts`.
- The court is loose stone (the material `gravel`), so the wet stone ways read as ways by day too. Look at a park at noon as well (`?hour=12.5`): night had hidden that the pond's bank was missing
- Sheets of `leaf` with `uv` below zero are cut into maple leaves or blossoms (`cutOf`), everything else of `leaf` stays whole

## Pigeons

`src/content/roosts.ts` says where they feed, `src/sim/birds.ts` what they do, and `src/render/birds.ts` draws up to five flocks around you from two models, `pigeon` and `pigeonfly`. The graphics card beats the wings around x = 0.04 and nods the head, so a new model has to keep those places.

## The evening chime

Towns in Japan have speakers on poles that play a slow tune in the evening, so that children go home. Here the Registry owns them. `src/sim/chime.ts` says when it plays (`CHIME`, by the city's own clock) and who stops for it: everybody who wants nothing in particular, guards too, but nobody on the road. They see a fifth of what they'd see otherwise, and Focus fills up by itself. The speakers hang on one traffic light of each large crossing (`chimepole`, `src/content/speakers.ts`), the color that rises to them is in `src/render/vivid.ts`, and the tune is in `src/audio/tune.ts`.

## Adding a district

1. Measure a real one: `tools/geo`, then a row in `docs/CITY-DATA.md`
2. A new entry in `CITY_DISTRICTS`, `src/content/city/districts.ts`, and its letter on the `CHART` below it
3. If it needs a new kind of house, a `Look`, with its walls in `src/content/city/facade.ts` and its solid roof in `src/content/mile/plan.ts`
4. `node tools/eye.ts "map=crossing" a=x,y,z,yaw,pitch` from the street, above the lamps and from the air, and `@12.5` after a place for noon
5. `npx vitest run tests/city.test.ts tests/map.test.ts`. The map, the minimap, streets and cars follow by themselves

## The space it takes

Alex's limit is 500 GB for the whole game. It now takes **0.25 GB**.

| | Disk | Where |
|---|---|---|
| The whole game with 28 square miles, as it is | 0.24 GB | The private page, which holds 0.27 GB at most |
| Of that, what the 27 square miles around the first one added | 0.006 GB | Ten surfaces and the lettering. The rest is rules |
| Every street corner as fine as the crossing, with its light baked | About 95 GB, and 60 days of baking | Only the program on the PC, in `Games\Telepath\city` |
| Ten chosen places like that | About 0.3 GB, two to four hours | Program. Two or three of them could fit on a page with lighter textures |
| Real sets of props and textures for each district, at 4K | 2 to 6 GB | Program |

So the city itself never comes close to the limit. What does cost space is light that was worked out beforehand, and that is worth it only where somebody stands for a while: a square, a mission, a landmark. The rest keeps the light that is worked out on the way. The PC has 1.1 TB free.

In memory, only the tiles within 260 to 800 meters stand in full, by the setting for Small Things. All textures of the game at once would take 11 GB, so a tile loads only what it shows.
