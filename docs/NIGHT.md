# The night city, made in rival ways

Alex, 31 December 2026: "the visuals can be way higher fidelity - aspire to more lifelike feel to the models and higher resolution textures. try a few different art approaches in parallel using different techniques to define assets." And: "do a dark cyberpunk cityscape with colorful neon and large realistic feeling skyscrapers."

And an hour later: "I had a more cyberpunk aesthetic in mind - still lots of color but more as accent colors from particles from power use and neon and other accented objects in the scenery. I also do think we can achieve more visual fidelity and we're not close to taxing this machine's hardware yet so keep pushing; use more realistic cityscape props as starting points and define a loop similar to how virulent set its assets up to iterate blender models with real world objects as starting points."

This wins over everything older about sunlight, and over "no attempt at realistic faces".

## What won, and what the game uses

No way of making things won everything, so each does what it was best at.

| Part of the city | From | Why |
|---|---|---|
| Towers, skyline, signs, big screen, smog, wet ground | `grow` | Endless variety from a seed, sharp at any distance, nothing to download |
| People | `scan` | Measured bodies and real skin. Faces from code were dolls |
| The player's hands | Measured hand, skin worked out line by line (`tools/hand.py`) | You look at them all the time |
| Things you walk past: coolers, pipes, gun, machines, scooters, stalls | `forge`, by the loop below | Dents, screws and labels make a street real, and only the loop gives them |
| Walls, ground and floors of the map | Photographed surfaces, Poly Haven (`tools/surfaces.py`) | Real at half a meter |
| Light | Our own baker, `tools/bake.ts` | Signs color the walls they hang on, two bounces deep |

**Bring a new thing into the game:** put `name.glb` and `name-far.glb` in `public/props`, add the name to `LIGHT` in `src/render/things.ts`, and give it a place in `PROPS` (`src/content/night.ts`) or call `s.thing('name')` in `src/render/dress/night.ts`. If somebody could walk into it, add a hidden box in `src/content/block.ts`. All of one kind are drawn in one go. Feet at y = 0, front toward +z.

**Rooms:** a box marked `own` in `src/content/block.ts` isn't drawn at night. `src/render/dress/night-rooms.ts` puts furniture in its place. Bake afterwards.

## More than one map

`src/content/areas.ts` lists the maps. Each is an `Area`: boxes, rooms, signs, lamps, towers, props, traffic and how finely light is kept. To change the crossing:

| What | Where |
|---|---|
| Walls, floors, stairs, doors, furniture as boxes | `src/content/district.ts` |
| Signs, lamps, towers, props, flying cars | `src/content/district-city.ts` |
| How tower fronts are built: one bay of one floor per kind, drawn near and far | `src/lab/art/grow/fronts.ts` |
| What tower fronts are made of, and the rooms behind their windows | `src/render/night-towers.ts`, `src/lab/art/grow/glass.ts` |
| People and situations | `src/content/district-people.ts` |
| What everything looks like | `src/render/dress/district.ts` |

The crossing keeps the light in its air in two grids, one for the street and a fine one for the roof at 103 meters (`high` in `src/content/area.ts`). Whoever flies between them gets a blend. A thing high up anywhere else would get the roof's light, so a second roof needs its own place in that grid.

Then `npx vitest run tests/district` and `npm run bake -- crossing`. With `--draft` the light takes about 5 minutes on four cores and is good enough to look at. Pictures: every scene in `tools/scenes.ts` that begins with `x_`.

## The square mile

Around the crossing lie 1,600 by 1,600 meters of streets, houses and towers, all from one seed and none of it baked. Every roof can be landed on. Around those lie 27 more square miles in tiles of 400 meters, and `docs/WORLD.md` has their rules.

| The large city | Where |
|---|---|
| The chart and the nine districts | `src/content/city/districts.ts` |
| The plan of one tile, the same shape as that of the mile | `src/content/city/tile.ts` |
| Walls, windows and roofs by district | `src/content/city/facade.ts`, and doors, stoops and shop fronts in `src/render/dress/doorsteps.ts` |
| Which shop stands where, and its sign | `shops.ts`, `signs.ts` and `affinity.ts` in `src/content/mile`. Letters come from `screen/letters.webp`, made by `tools/letters/bake.py` |
| Parks, shrines, courts and the fair | `src/content/mile/places.ts`, drawn by `src/render/dress/places.ts` |
| What comes and goes with you | `src/render/city-stream.ts`, 5 ms a frame. Farther off, `far-city.ts` draws boxes with windows |
| Light | `src/render/mile-light.ts`, a fine picture of the mile and a coarse one of everything |
| Names of streets, addresses | `src/content/city/names.ts` |

The mile itself:

| What | Where |
|---|---|
| Streets, blocks, lots, houses, lamps, cars and trees | `src/content/mile/plan.ts`, laid out once in about 0.2 s |
| What a tower is made of, its roofs, and what stands on them | `tower.ts` beside it. Drawing and rules both read it, so a roof is where it looks |
| Signs | `signs.ts` beside it. 200 designs in one picture, 3,800 signs in one draw |
| Light on the ground | `src/render/mile-light.ts` paints a picture of all streets from above when the map opens: each lamp, shop front and sign adds its patch. `air()` reads it, so walls, people and things out there are lit too |
| Shops, doors and bills | `src/render/dress/mile.ts`, built when you come within 85 m, a few milliseconds a frame. The setting Prop Draw Distance moves that |
| Cars with wheels, trees and small things | `src/render/mile-streets.ts` and `Scatter` in `things.ts`: only what is near is asked, and past 75 m each is under 1,100 triangles |
| Markings | `streets()` in `src/render/markings.ts` works them out from the list of streets |
| Towers and houses up close | `growCity` gives each its balconies, frames and roof things only when you come near |
| Rooms behind the windows near you | `src/render/rooms`, see Rooms behind windows below |

The rules know it as `far` boxes in a coarse grid (`Space` in `src/sim/solid.ts`). On the crossing people know every step (`Paths`). Out here they know the sidewalks and the zebras (`mileWalks`, `src/sim/ways.ts`), and a test walks all 1,700 of them, so nothing may stand in the middle of one. Ninety people walk around you wherever you go (`src/sim/passers.ts`).

`node tools/eye.ts "map=crossing" roof=300,180,200,45,-20 street=150,1.7,0,90,0` opens the map once and takes as many pictures as you name places. `SUMS=1` lists what costs the most triangles.

## Rooms behind windows

Every window in the city shows a room. From afar the glass draws it by itself, flat, from a few numbers out of its seed (`inside` in `src/lab/art/grow/glass.ts`). Close to you the room is real: walls, floor, ceiling, furniture, curtains and blinds, in the same color and under the same lamp.

- `plan.ts` takes the same seed and furnishes: open offices, meeting rooms, archives, machine rooms and lobbies, or living rooms, bedrooms, kitchens, studios and rooms with straw mats. A new room is one function there
- `pieces.ts` has the furniture drawn with the kit. Everything else is a thing from `public/props`, listed in `ROOM_PROPS`. What you add has to be on one of both lists, and `tests/rooms.test.ts` checks it
- `paint.ts` lights them: the room's own lamps, shade under and beside large things, and the city's light through the window
- `index.ts` furnishes the nearest rooms, 1.5 ms a frame, and draws them into a picture of their own. The glass shows that picture where there is one. So nothing of a room can stick out of a tower, rooms may overlap in thin ones, and dirt, reflections and frames stay on top
- A thing gets as many triangles as its distance deserves (`DENSE`), and what the window hides isn't drawn
- Nothing runs over the whole city. `Rooms.add` takes in the windows of one piece of it, so a tile can hand over its own

- **People live there.** `moveIn` in `plan.ts` looks at what stands in a room and decides who is home and what they do: sixteen clips, from typing to dancing alone. `tenants.ts` has the clips as small functions of time. They are worked out once when the map opens, for the four scanned passers-by, into one picture that the vertex shader reads, so everybody moves and nobody costs more than their triangles. A new clip is a name in `CLIPS`, a function in `DONE` and a few thoughts in `INDOORS`
- **Televisions** change their light with every cut (`TELLY` in `glass.ts`), near and far alike, and light the room
- **Lamps go on and off.** Each flat thinks again every 15 minutes and each firm every 25, at a moment of its own (`again` in `glass.ts`, and the same in `plan.ts`), so the skyline is never quite still
- **They are heard.** `Rooms.neighbors` tells who is behind the windows close to you and where the line to their head goes through the glass. `Voices.indoors` shows one thought when your camera is within 12 m of a window and you are slower than 5 m/s, and up to seven within 24 m while you hold Bullet Time or Listen. Whoever stands at a window within 9 m of you waves

The setting is Building Interiors. Where it is off, nobody is home either, except as the flat drawings' dark shapes, which shift their weight.
- **By day** the rooms' lamps drop to 45%, as the glass does from afar, and the sun falls through the window onto the floor, with the furniture in its way (`sunLight` in `src/render/rooms/paint.ts`). Curtains don't stop it yet

## Cars, in the air and landed

Six kinds fly, all from the sixties to the eighties with turbines where the wheels were: `swan` (saloon), `hailer` (cab), `wedge` (sports car with two jets), `barge` (limousine with a bar inside), `mule` (truck with a container) and `tram` (bus). Each has sixteen paints to choose from, and worn, dusty and rusty places stay what they are in every one.

| What | Where |
|---|---|
| The models | `art/props/<name>.py`, built with `tools/forge/flyer.py` on top of `car.py`. The fourth channel of their color picture says how much bare paint a texel has, and that part is painted half gray |
| Kinds, paints, and where each car is at any second | `src/content/traffic.ts`. Everything follows from the clock `world.sky` plus the ticks, so the picture and the rules agree without telling each other |
| Lanes | `mileLanes()` in `src/content/mile/index.ts`, `LANES` in `district-city.ts` and `night.ts` |
| Who stands where | `src/content/mile/cars.ts`: curbs, lots, flat roofs, landing rings. `src/content/plaza-cars.ts` for the plaza |
| Drawing | `src/render/traffic.ts`: six levels of detail for each kind, legs, soft dark on the ground, lamps that never get smaller than a pixel, beams in the smog and light on the road. The beams are worked out from where a line of sight passes each lamp's own line, so they have no rim, and the road's light multiplies what is there. All three cost three draws for every car of the city together |
| Paint and lacquer | `FLEET` in `src/render/real.ts` |

A car that lands comes along its street, brakes, hovers, slides in under the street lamps, puts out its legs and turns its lights off. It's solid while it stands and never closes around somebody who is in its place. `tests/traffic.test.ts` flies every lane and every landing through the rules' own boxes, so a new tower in a lane fails there. The setting is Traffic Density.

`node tools/eye.ts "" cab=-16.6,7.2,-8.6,42,-8,11.5` looks at a cab that is about to land: the sixth number is the cars' clock.

## Day

`[` and `]` go to the time of day before or after, and a day takes 24 minutes by itself. Night is the picture that was baked, to the last bit. By day a hazy sun and the sky come on top of it, live, so no hour needs a bake.

| What | Where |
|---|---|
| The colors of every hour, where the sun stands, the seven times of day | `src/content/hours.ts` |
| The clock | `src/app/clock.ts`. `?hour=18.5` starts at an hour |
| Sunlight, skylight and smog in the shaders | `DAY_PARS` in `src/render/day.ts`. `daylit()` in `light.ts` puts them on top of what was baked and turns the lamps down |
| Shadows | One picture of the whole square mile from the sun, drawn again when the sun has moved a little. The setting Sun Shadows |
| How much sky a place sees | Worked out for the mile when the map opens, in 5 m cells. The maps themselves have a finer block, `public/light/<map>-sky.ktx2`. Every full bake writes it, `npm run bake -- crossing --sky` only that, in two minutes. Without it, sky leaks into rooms |
| Reflections | Taken again one side at a time when the light has changed by 7%. The setting Reflection Quality says how fast |

- A new shader that uses `LIGHT_PARS` gets the day by itself. One built on `base(true)` from `src/lab/art/grow/light.ts` needs `...mileUniforms` among its uniforms, or its haze is gone
- The older sunny looks keep their own sun, and the keys do nothing there
- For a city larger than a mile, the shadow picture and the 5 m cells have to follow the player: `reach` and `half` in `src/render/day.ts` are where they end now. Past that there is no shade and the sky is open
- The day stays pale on purpose, see Color below. Only sunrise and sunset have a tint

`node tools/eye.ts "map=crossing" name=x,y,z,yaw,pitch@18.5` takes the same place at other hours. `MIRRORS=1` waits for the reflections.

## The big screens

Three films, one for each large screen, in `src/lab/art/grow/screen.ts`: an android for the Registry, an eye, an afternoon at the sea. A screen has 720 rows of lamps, 10 to 13 millimeters apart, as real ones have.

- **The android** is filmed in Blender, 80 pictures of 14 seconds, packed into `public/screen`. Each picture also says how far every point moves until the next one, so the game slides points along instead of fading between pictures. That's what makes 5 pictures a second look smooth. Blinks have more, since a lid hides what is behind it
- **To change it:** `tools/screen/android.py` is the head, its light and its camera, `times.py` what it does and when it blinks. `android.py <MakeHuman> <MPFB> try 0 30` takes pictures of single moments in half a minute, `film` takes all of them in about half an hour, and `pack.py` puts them into the game
- **Words** come from `tools/screen/type.py` as one picture at the size of the lamps, so letters are never stretched. New lines go in `RUN` and the headlines below it
- **To look at a screen without the city:** `node tools/screen/look.ts 2 9`, five seconds. Its picture is brighter in the game, where the finish lifts what is dark
- The light a screen throws on the street is baked from `color` in `src/content`. Keep a film's average near it, or bake again

## Water

Alex, 1 January 2027: the reflections "both have too much aliasing and are a little too in focus / don't sell any rippling". Puddles, wet ground and the canal now share one recipe, which is what large games do with their mirrors:

- **Blur by distance.** `src/render/mirror.ts` draws the street from below with smoothed edges, makes it softer in eight steps, and keeps how far away each thing is. What touches the water stays sharp, what is high above blurs
- **Every sample is a real bounce.** `mirrored` in `src/render/night-paint.ts` tilts the water a little for each of 14 samples and follows the light from there. Long streaks far down the street come out by themselves
- **Ripples** are in `src/render/ripples.ts`: eight wave lengths at their real speed, gusts with calm water between them, drips, and a ring for every step. To make water calmer or wilder, change `much` in `waves`
- **No flicker.** A wave too fine for a pixel isn't drawn, it makes the water rougher instead. Do the same with anything new that leans the water
- The `Water` setting changes how many samples there are, and how fine the mirrored picture is

## Color

The city itself is close to colorless: wet asphalt, concrete, steel, black glass, rubber, old enamel. Color is an accent, and it comes from three places only: neon and screens, a few painted objects (one red vending machine, one yellow taxi, a string of plastic stools), and the player's powers, whose particles are the most saturated thing in any picture. If you turn all signs off and the street still looks colorful, it's wrong.

## The loop: from a real object to the game

Virulent's loop (`docs/ART_GUIDE.md` there), changed for things that exist. Every prop, facade part, sign and garment goes through it.

1. **Pick a real object,** never "a crate" or "an AC unit" but one kind: a Daikin-style wall cooler from the nineties with a rusted bracket, a Hong Kong shop shutter, a Japanese pole transformer. Leave its brand off
2. **Write its card** in `art/props/<name>.md`, ten lines: real size in millimeters, what it's made of, how it's built and mounted, where it wears, what sits next to it, and photos to compare with when you can open any (link and license)
3. **Model it in Blender** by script, `art/props/<name>.py`, at full detail: bevels, screws, gaskets, dents, cables. Real sizes in meters. No shape floats or ends in thin air
4. **Age it** in the order it would happen: paint, sun, dust from above, rain streaks from edges and screws, rust where water stands, hands and stickers where people reach
5. **Bake it** onto a shape the game can draw: color, normal, roughness and metal, soft shadow in the corners. 1024 to 2048 pixels per meter for what stands within reach
6. **Get a target.** Cycles renders the detailed one under the corner's own light, from the same eye as the game
7. **Compare** target, game and photo side by side, at full size and at a 2x crop. Write the three worst differences, fix one cause at a time, look again. At least three rounds for whatever stands in the `street`, `bar` or `guard` view
8. **A fresh judge** sees only pictures and says what gives it away. Then it ships, and its card says what is still wrong

**Signs and labels mix Japanese and English.** Alex, 1 January 2027: “I like the japanese on signs and want you to mix japanese and english. in lore the two countries and cultures will have merged or something”. So both stand on one sign, as on the Registry's front desk, and neither is a translation in small print under the other.

Props that make a street real, in rough order: wall coolers and brackets, downpipes and cable runs, shutters, sign brackets and transformers, drain covers, curb stones, bollards and railings, vending machine, scooter, taxi, crates and trash bags, stools, umbrellas, gas bottles, light boxes, CCTV, pole transformers, scaffolding of bamboo, satellite dishes, window grilles, balcony laundry, ventilation hoods with steam, tower mullions, floor slabs, masts, crown lights, window-cleaning cranes.

**Things that are held** need a grip: give `tools/grip/solve.py` the thing and where a finger and the thumb should end up, run `node tools/grip/run.ts solve`, and look at `out/grips`. Without `solve` it only takes the pictures, and with names after it only those. What moves on a gun, and which hand is on what, is in `src/render/armory.ts`. Run it again after changing the hand, a gun or its magazine.

## The contest

Three threads build the same street corner at the same time, each with its own way of making things. `src/lab/corner.ts` says what stands where. Everything is seen from the eight places in `EYES`, so that the pictures can be laid side by side.

| Id | Way | Where detail comes from |
|---|---|---|
| `scan` | **Scanned.** Photographed surfaces, scanned props and measured human bodies | Free (CC0) scans, textures and light maps, cleaned up and aged in Blender, and a statistical body model with real skin |
| `forge` | **Forged.** Real objects rebuilt in Blender with far more detail than a game can draw, by the loop above | Scripts for Blender's Python (`bpy`). Detail and light from Cycles are baked into textures |
| `grow` | **Grown.** Nothing is downloaded. The graphics card makes every surface when the game starts | Shaders that lay down plaster, dirt, rust and water in the order they'd really arrive, and shapes from distance fields |

## What each one builds

1. **The street:** wet asphalt with puddles, curb, drain covers, sidewalk
2. **Old housing** from the ground to the 14th floor, with balconies, coolers, pipes and cables. The first two floors hold up at half a meter
3. **The noodle bar,** open and lit from inside
4. **The tower and its lobby,** glass that mirrors the street and shows rooms behind it
5. **The skyline:** at least a dozen towers that read as 100 to 360 meters tall, with lit floors, masts, air lights and haze
6. **The signs,** as real neon tubes, light boxes and one moving screen, and their light on everything near them
7. **Two people:** the guard in armor or a heavy coat, and a passer-by with an umbrella. Skin, cloth, eyes and hair that look alive from one meter. They stand and breathe

Skip nothing, but if time runs out, `street`, `up` and `guard` matter most.

## Rules

- Your folder is `src/lab/art/<id>/`, with tools in `tools/<id>/`. Add your line to `APPROACHES` in `src/lab/art.ts` and touch nothing else. A better `wet.ts` or `stage.ts` goes to everybody: say so in the commit
- Judge against photographs of Hong Kong, Chongqing and Tokyo at night in your mind's eye, not against other browser games. Look at your pictures often, name the one thing that gives it away as fake, fix that, look again
- Neon is colorful and the city is dark, but not purple and cyan everywhere. Every sign has its own hue, and there are warm windows, black gaps and one place where nothing glows
- Faces have to be right or hidden. A visor, a mask or hair is better than a doll
- Invented words and signs only. No real brands
- Budget: 60 MB to download, WebP, JPEG or KTX2 for pictures, meshopt for shapes. AVIF only inside a model: beside the page it would block sharing. 500 draws, 5 million triangles, 2 GB on the card. Alex's Mac isn't close to its limit and Alex wants it pushed, so spend it. Settings for slower machines come later. A full screen of heavy pixel shader is the usual way to lose 60 frames a second
- Only free licenses that allow a game to be sold (CC0, or CC BY and similar with the name in `docs/CREDITS.md`). No paid service. Note where each file came from
- The body has to be able to move later: a normal skeleton and skin weights, about 60 joints at most
- WebGL2, Three.js 0.188. The page may only load its own files, so nothing from another host at run time

## How to look at it

`node tools/lab.ts shot <id> [street up bar guard face wall ground lobby]` takes the pictures. `node tools/lab.ts build` makes the page, `out/lab`. `npm run dev` and `/lab.html` to walk around.

## How it ended

The choice is at the top. Each thread writes at the bottom of this file: what looks best, what still gives it away, download size, draws and triangles, how long one new building or person would take, and what the others should copy. Then the best parts are put together in the real map. The winner can be different for streets, towers and people.

## Results

### Grown on the graphics card (`grow`)

Nothing is downloaded but code: 0.3 MB on top of Three.js. Every surface, shape, sign and light is made when the page starts.

**What looks best**
- The skyline and the towers, from the street and looking up. Every window has a room with depth, a blind, a lamp or nobody home, and each of the eight plans takes a seed, so a new tower is one line of numbers. The real map uses them already
- Neon and light boxes, and what they do to wet asphalt, glass and the guard's visor
- Light. One field of 300,000 readings holds all lamps and two bounces, so a sign colors the balcony above it and the underside of a bumper. The street lamp has true shadows on top, soft far from what throws them and sharp up close
- The smog. The same few lines run in every material and in the sky, so far things sink into it together

**What still gives it away**
- People. Coats look molded, and hands are gloves for a reason. Faces are hidden because a face from distance fields was a doll. Bodies should come from one of the other two ways
- Everything is a little too even up close: tiles, rust and stains come from noise, and nothing has a story, such as a sticker somebody tore off
- Small shapes. Plants, crates, stools and the taxi are simple next to a scan
- Glass and metal mirror one picture taken from the middle of the street. In the lobby and in the bar that picture is wrong, so it's blurred there
- The face on the big screen is smooth as a mannequin. Since replaced, see The big screens

**Numbers**, counted by the page over everything it draws in a frame, mirror and shadows included

| | street | up | bar | guard | face | wall | ground | lobby |
|---|---|---|---|---|---|---|---|---|
| Draws | 294 | 210 | 204 | 221 | 179 | 178 | 244 | 159 |
| Triangles, millions | 4.4 | 2.7 | 3.4 | 4.7 | 4.6 | 2.4 | 4.3 | 2.8 |

About 1.1 GB on the graphics card, by adding up textures and shapes. Shapes take 14 seconds on four cores before the page is ready. The light takes 2 minutes 40 here, because this container draws in software. A real card should be far faster, and it could be saved as a file of a few MB instead. **Nobody has measured the start or the frames per second on a real graphics card.** The finish and the mirror are the first places to look if it's slow.

**One new building or person** (estimates): a tower with a plan that exists is one line. A new plan is 30 to 40 lines. An old house, a shop or a garment is 50 to 100 lines and a few rounds of looking.

**What the others should copy**
- `growCity`, `growSigns` and `growScreen` in `city.ts` and `boards.ts`. They know nothing about the corner
- `HAZE` from `air.ts`, and packing bright colors before edges are smoothed (`squeeze`), without which neon has stairs
- The mirrored street (`mirror.ts`) with roughness from the ground, and the box-corrected look around for glass and metal (`mirrored` in `skin.ts`). Check that yours is switched on. Here it was off for hours, the pictures looked plausible, and the corner only came alive afterwards
- Two shapes for each person. The fine one is drawn only from close by, the coarse one in mirrors, in shadows and across the street. It took the frame from 12 million triangles to under 5

### Scanned (`scan`)

Photographed surfaces and props, rooms cut from photographs, light computed in Blender, and people built from a measured body with cloth that was really simulated. `docs/night/scan.jpg` shows all eight views.

![The scanned corner from all eight places](night/scan.jpg)

**What looks best**
- The wet road. Real asphalt stands out of water that thins toward the rim, and everything above mirrors in it
- The noodle bar, up to a hand's width: planks, steel, menus, steam. Rooms behind windows are photographs with depth, so no two look alike
- People. Faces hold at half a meter, cloth folds where a body bends it, and rain stands on armor and coats
- Dirt with reasons: soot under vents, runs below pipes, posters over posters
- The big screen, a measured face that turns, blinks and smiles in 25 pictures (0.3 MB)

**What still gives it away**
- Hair, a little. It's strips of drawn strands now (`tools/scan/hair.py`), which holds at half a meter. A wide parting still shows where the strips begin, and nothing moves in the wind
- Hands and poses. Nobody shifts weight, and the cook's hands do nothing
- The light is baked. A new lamp needs two to four minutes in Blender, and nothing that moves throws a true shadow. People and the taxi have a soft dark patch under them
- The lobby is the weakest view: gray stone in even light. Bright lamps still lay a veil over what is near them
- The taxi is good from ten meters and plain from two. It's modeled from a sedan's measurements. The car under a cover beside it is a real scan, and shows the difference
- Plaster, paving and floor slabs are 2K pictures, the other surfaces still 1K, and those go soft closer than half a meter. Poly Haven could be reached only at the very end, so more can be swapped with one line each (`ph2` in `textures.py`)

**Numbers**, counted by the page: up to 199 draws and 2.9 million triangles, mirror included, about the same from everywhere. The corner downloads 52 MB: 45 MB for the city, its surfaces and the cars, 7 MB for three people and an umbrella. Pictures take 1.2 GB on the card. **Nobody has measured frames per second on a real graphics card.**

**One new building or person** (estimates): a person is 20 to 40 lines on top of the shared tools, under a minute to compute and about half an hour with the looking. A new front in the same style is 50 to 100 lines, then the light again. A scanned prop that exists takes minutes. One that nobody scanned costs as much as in any other way.

**What the others should copy**
- The people and their tools: `tools/scan/human.py`, `wear.py` (cloth), `hair.py` (cuts and brows), `shoes.py` (soles, laces, sneakers), `tailor.py` (folds, seams, cuffs, straps), `relief.py` (drawn armor), `people.py`. All share 53 bones and one resting pose
- `surface.ts`: baked light says how much arrives, the lamps say from where. Together they light the bumps, and neon shows in wet stone. The puddles are in there too
- Rooms from photographs (`rooms` in `glsl.ts`) and the lamp wall with a face (`screen` in `towers.ts`, `tools/scan/face.py`)
- `steam.ts`, 60 lines that know nothing about the corner
- Leave to the grown way: the skyline, light that must change, and anything needed in a hundred variants

**Making it again:** the downloads aren't in the repo. `docs/CREDITS.md` lists where each comes from. The order is `textures.py`, `props.py`, `signs.py`, `city.py`, `bake.py`, `finish.py`, then `people.py`, `face.py`, `taxi.py` and `covered.py`, each with its arguments in its first lines.

### Rebuilt in Blender (`forge`)

Real objects, each built and aged by a script, their detail baked in Cycles. The facades, the shops and the lobby are made the same way. So is the light. `docs/night/forge.jpg` shows all eight views.

![The rebuilt corner from all eight places](night/forge.jpg)

**What looks best**
- Things. A wall cooler with bent fins and rust under its screws, meters with a digit half turned, scooters, a beer crate, trash bags whose creases come from a cloth simulation. They hold at half a meter, and most of them stand in the game already
- The street as a whole. Rain, scooters, stools, scaffolding and cables fill it the way a real one is full
- The guard: a visor that mirrors the street, plates over cloth, straps with buckles
- Wear with a cause. Every prop knows its edges, its hollows, what faces the sky and where water runs down, so rust starts at a screw and the streak below it is the right length

**What still gives it away**
- The passer-by. The coat is too clean and too even, the shoes are plain shapes, and a mask hides most of the face for a reason. The people of the scanned corner are better
- Nobody walks. The steam and the rain move, and people only breathe and look around
- Walls between the props. Their tiles, plaster and paving are painted by script and repeat. Photographs do that better
- The light is baked. A new lamp takes about ten minutes, and what moves has only a soft dark patch under it
- No card could be compared with a photograph, because the photo sites were out of reach or busy. Step 7 of the loop compared two pictures instead of three, and proportions come from memory

**Numbers**, counted by the page over everything it draws, mirror included

| | street | up | bar | guard | face | wall | ground | lobby |
|---|---|---|---|---|---|---|---|---|
| Draws | 453 | 295 | 360 | 334 | 280 | 264 | 415 | 190 |
| Triangles, millions | 4.5 | 3.1 | 4.3 | 3.3 | 3.0 | 3.5 | 4.2 | 1.7 |

The corner downloads 79 MB, over the 60 MB it was allowed: 34 MB for props, 13 MB for two people, and the rest for surfaces, shapes and light. **Nobody has measured frames per second on a real graphics card.**

**One new building or person** (estimates): a small prop is 60 to 100 lines, one to two minutes to bake and two or three rounds of looking, 15 to 30 minutes in all. A vehicle takes about twice as long. A house front in the same style is 100 lines, then the light again. A person takes one to two hours, most of it cloth.

**What the others should copy**
- `tools/forge/prop.py` with `bake.py` and `wear.py`. One script per object goes in, a file for any scene comes out, with a light copy for far away
- **Things that are lit from inside** (drinks, snacks, capsule toys): a prop can have `inside(w)`, `paint(s, told)` and `shine(s, hidden)`. What stands behind the glass gets pictures of its own, and its light is a photo Blender takes from the eye of somebody a meter away, so bottles bend light and bags shine. Walls of such a box must face inward, or the photo is black. Each half is kept in `out/forge/parts`, so `prop.py vending 3072 inside` does one again and `again` only develops the light anew
- **Thin things.** A sheet of leaves gets both its sides from one picture when the second is called `twin-<name>`, with the same triangles in the same order, turned over. `GAP` is how many pixels lie between islands, 1 or 2 when there are thousands. The edge mask takes a thin sheet, or a plate on a plate, for one big edge, so lower `s.edge` there or it rusts all over
- **Every material in `build` has to be painted in `age`.** What nobody paints comes out white
- `tools/forge/car.py`: cars. A car's own file gives curves for its skin, outlines for its windows and the parts on it. The builder cuts the windows, puts rubber around them, and has seats, a bench, a dashboard, a wheel and wheels. `panes(w)` in a prop gives bent glass, which the game draws as clear. `taxi.py`, `kei.py` and `coupe.py` show how
- **Market stalls:** a seller's place is one prop, 1.62 m wide and 0.94 deep with its origin on the counter. `tools/forge/stall.py` has what they share: the rail with hooks, trays, heaps, and price cards written with a brush. Who stands where is `PLAZA` in `src/render/dress/night.ts`
- **The Registry:** `tools/forge/keep.py` has the jars, files, film cans and boxes that memories are kept in, `wall.py` the squares of nine jars for the big walls, `clerk.py` what lies on desks, `post.py` the guards' cabinets and what their cameras see. `records`, `cells`, `desk`, `sorting`, `post` and `plinth` in `src/render/dress/night-rooms.ts` place them in both maps. Their glow in the baked light comes from thin panels inside the models, since models aren't in the bake
- **The train and its platform:** `tools/forge/carriage.py` has the steel, seats, racks, windows and everything printed, `traindoor.py` the doors, `platform_.py` the board, names and kiosk. Cards: `art/props/train.md` and `platform.md`. A car is 17 m: an end piece, door, long piece, door, long piece, door, end piece. `train` and `station` in `src/render/dress/district.ts` place them, with dark boxes inside the walls for the baked light
- **The crossing's mall:** `tools/forge/mall.py` has the escalator and the hall, `till.py` the six shop counters, `court.py` the food court on the upper floor with its wax food. Cards: `art/props/mall.md`, `till.md` and `court.md`. The escalator is three pieces: a foot, a run that stands there three times, and a head. What one walks on are hidden steps in `src/content/district.ts`, and the glass at its sides is drawn in `src/render/dress/district.ts`
- **The skywalk over the crossing:** six things with the card `art/props/skywalk.md`, and lanterns on cords, placed by `CORDS` in `src/content/district.ts`
- **The roofs of the crossing:** six things with the card `art/props/roofs.md`, placed with the others in `src/content/district.ts`
- **The parking house:** six things with the card `art/props/garage.md`, placed there too
- **The Memory Bank on the plaza:** ten things with the card `art/props/memorybank.md`. Those somebody could walk into are in `STANDS`, `src/content/block.ts`, with their size in `ROOM`. Those that fill an old box are in `src/render/dress/night-rooms.ts`
- **The Registry at the crossing:** thirteen things with the card `art/props/registry.md`. Where they stand is `REGISTRY` in `src/content/district.ts`, what hangs is in `src/content/district-city.ts`
- **The garden on the plaza:** five things with the card `art/props/garden.md`. Bark, moss, weathered stone, rope and bamboo are in `tools/forge/garden.py`, for any other garden
- **Pictures in models are AVIF** with full color, from `glb.py`. `tools/forge/lighter.py <names>` stores those of older models the same way, from the originals in `out/forge/parts`
- `tools/forge/brands.py` and `goods.py`: 45 invented brands as print, and the cans, bottles, bags and cups they go on. `kitchen.py`: pots, bowls, ladles, sieves, food in tins
- `src/render/pane.ts`: a sheet named `pane` in a model becomes glass with the street in it, seen from both sides
- A box of the block that has a model in it needs `hidden` or `own`, or the night draws the box as well and it hides what stands inside
- `tools/pack.ts` puts models into the build as differences before they are compressed: triangles in strips, and each corner as how far it is from where the triangle next to it would put it (`src/render/packing.ts`). That made the props a quarter smaller without a decoder to load. `src/render/files.ts` opens them
- `slim.py` takes triangles out of a finished prop, `peek.py` shows a shape in seconds before anybody waits for its paint
- `denoise.py`: Blender's own denoiser on a light map. It turns a speckled three-minute bake into a smooth one
- `glsl.ts`, `FILM`: the clear umbrella. `weather.ts`: rain that is brightest in front of a sign, steam that takes the color of the light it drifts through
- Light takes the color of what a screen shows, not of its frame. One purple lamp behind the big screen had painted the whole street purple
- Leave to the other ways: skyline and towers (grown), faces and skin (scanned)

**Making it again:** `python tools/forge/prop.py <name>` for a prop, `corner.py light 32 2048`, then `pack.py light volume` and `pack-shapes.mjs` for the corner. `guard.py` and `walker.py` make the people. Python is `/opt/bpy/bin/python`.
