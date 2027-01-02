# Progress

**Current milestone:** M6, Night city. Alex played M5 and asked for lifelike visuals, a dark neon city, power systems to switch between, tutorials and a debug menu

**Health:** falls, crashes and powers without Focus cost health, resting brings it back, and the game over loses the connection. `docs/HEALTH.md`. Waiting for Alex's hands: how much each of them should cost

**Growth:** in the main city powers start weak and grow with 1,331 Keepsakes, and each changes in kind at level 10: `docs/GROWTH.md`. Waiting for Alex's hands: the pace until Flight

**Opening:** the first press of Play wakes you in the flat that color blew open. The police break the door, you find out what you can do, and leave through the hole in the wall. It plays once, L skips it, and Prologue in the debug menu or `?prologue` brings it back: `docs/OPENING.md`. Waiting for Alex's hands: whether it's fun, and the 17 seconds before the door

**Story:** act one by Alex's premise, as calls on screen with a silhouette in the corner. Mako, Hale and Hato react to witnesses, wanted levels, Keepsakes, markers, flight and being knocked out. Hato tells you of The Vault, and your drawer there holds one sentence of that night. Nobody guards the shaft yet. The apartment and the fight have their words and wait for their places. Cast, outline and how to add a call: `docs/STORY.md`

**Story:** act one by Alex's premise, as calls on screen with a silhouette in the corner. Mako, Hale and Hato react to witnesses, wanted levels, Keepsakes, markers, flight and being knocked out. Hato tells you of The Vault, and your drawer there holds one sentence of that night. Nobody guards the shaft yet. Act one ends in a fight with Mako on the Floating Garden's roof, `?map=crossing&fight=1`. Waiting for Alex's hands: how long it takes and how hard it hits. The apartment has its words and waits for its place. Cast, outline and how to add a call: `docs/STORY.md`

**Neon:** the city's signs start out a dingy white and get their colors back one by one as you level up. It is a surprise, so nothing a player reads may mention it. The neon wakes up in `docs/GROWTH.md`

**Doors and elevators:** glass doors stand at every interior, a lit strip over a door means you can go in, and elevators take you straight to another floor. All sixteen landmarks, the Registry, the mall, the noodle shop, the arcade and the Sky Deck. How to add one: `docs/DOORS.md`

**Trains:** the Loop Line goes around the crossing over the streets, with two trains and two stations. Board one, ride it inside or on the roof, jump off. How it works: The Loop Line in `docs/WORLD.md`

**Streets:** cars drive in the square mile and stop at red, and everybody on foot crosses at once. How it works: Cars, lights and people at the curb in `docs/WORLD.md`

**Pigeons:** flocks feed on sidewalks, in squares and on roofs, and take off all at once if you run or fire. Guards hear it. How it works: Pigeons in `docs/WORLD.md`

**Evening chime:** 2:20 into a game and then every 9 minutes, speakers on the traffic lights play a tune, and the street stops for 17 seconds. How it works: The evening chime in `docs/WORLD.md`

**Building sites:** seven towers are going up in the square mile, and their cranes carry you from the street to the top floor. How it works: Building sites in `docs/WORLD.md`

**Behind the windows:** somebody is home. They type, cook, dance, nap and watch television, lamps go on and off over the whole skyline, and right outside a window you overhear what they think. How it works: Rooms behind windows in `docs/NIGHT.md`

**On the walls:** window washers in cradles and glass elevators go up and down the towers, and carry you. How it works: Cradles and glass elevators in `docs/WORLD.md`

**Just landed:** the city of 25 square miles. Nine districts lie around the square mile, 88,000 houses and 307,000 shops, built around you as you go. The rules, the space it takes and how to add a district: `docs/WORLD.md`. What gathers with what in Manhattan and Tokyo: `docs/CITY-DATA.md`. The map (M, or View on a controller) shows all of it, and `npm run map` builds the same map as a page of its own. People walk there and police come. Still to come: houses one can enter

**Water:** the sea lies around the city with five lighthouses, an airport whose planes land and leave, container docks, a big wheel, windmills and a red gate in the water. Two rivers with quays, boats and bridges are the borders of the districts. Whoever falls in swims, and climbs out at any quay without a power. How it works: Water in `docs/WORLD.md`

**Before that:** six kinds of flying cars, about 3,300 of them in the air over the square mile and 2,900 landed on curbs, lots and roofs, and 540 that come down and leave again. How they work: Cars in `docs/NIGHT.md`, Round 23 in `docs/IDEAS.md`

**Earlier:** the crossing is the middle of a square mile of streets and 400 towers, and every roof can be landed on. How it is built is in `docs/NIGHT.md`, The square mile. Ninety people walk the streets around you there, 160 in Kagura and hardly anybody in Ironworks (`cityThrong` in `src/content/city/walks.ts`): `src/sim/passers.ts`, and their ways are `src/sim/ways.ts`

**And before:** the big screens have an android filmed in Blender, real words and lamps three times finer (The big screens in `docs/NIGHT.md`). Before it: every menu, tutorial, hint and message reworded the way shipped games word them, and the menus laid out to match: a short pause page, settings in five tabs, controls in groups, a debug menu. The rules are `docs/WRITING.md`, the sources `docs/RESEARCH.md`, Words on screen, and `node tools/menus.ts` takes pictures of every page. Before it: hands hang out of view until the body or a power needs them: `src/render/arms.ts` says what arms do by themselves, and powers and guns go first. Before it: bodies that fall, hang and fly by weight and muscles instead of one animation (`docs/RAGDOLL.md`). Before it: the game starts with five powers, and the setting Available Powers brings back the rest (`docs/LUCID.md`). Before it: Lucid, the sixth system and the one the game starts with: leaps, flight, wall runs, bullet time, held bodies and bullets (`docs/LUCID.md`). Before it: a demonstration that plays every power of every system by itself, from the title, the page of powers or `?demo=mirage` (`src/content/demo.ts`, `src/app/demo.ts`). Before it: Alex's second round of notes: Esc closes the menu, a smooth crouch, hands that press on the edge in a climb, smooth edges before the haze (`src/render/finish.ts`, `night-air.ts`), plants in earth (`src/render/dress/green.ts`) and notes with clips (`src/app/clip.ts`). Before it: a second map, the crossing: 136 by 112 meters, a skyscraper on every corner, four levels that each join all corners (`src/content/district.ts`, and More than one map in `docs/NIGHT.md`). Before it: the rooftop where the powers are taught (`src/content/roof.ts`), smoke as volumes, a GIF of the last five seconds on P, a frame counter, songs on M. All six lessons are played by a script in `tests/lessons.test.ts`

**Also new:** flying, seen from behind: `src/sim/flight.ts` holds the rules, `src/app/behind.ts` the camera and how far you lean, `src/app/steer.ts` what left and right do, `src/ui/gauges.ts` heading, pitch and speed, which fade in beside the minimap when you fly fast, an easter egg, `src/render/flier.ts` how the body holds itself, `wake.ts` and `wind.ts` what the air does, `src/audio/gale.ts` the wind. Jump in the air takes off. One roof can be landed on, `src/content/skydeck.ts` and `src/render/dress/skydeck.ts`, with air light of its own (`high` in `src/content/area.ts`). Before it: a demonstration that plays every power of every system by itself, from the title, the page of powers or `?demo=mirage` (`src/content/demo.ts`, `src/app/demo.ts`). Before it: Alex's second round of notes: Esc closes the menu, a smooth crouch, hands that press on the edge in a climb, smooth edges before the haze (`src/render/finish.ts`, `night-air.ts`), plants in earth (`src/render/dress/green.ts`) and notes with clips (`src/app/clip.ts`). Before it: a second map, the crossing: 136 by 112 meters, a skyscraper on every corner, four levels that each join all corners (`src/content/district.ts`, and More than one map in `docs/NIGHT.md`). Before it: the rooftop where the powers are taught (`src/content/roof.ts`), smoke as volumes, a GIF of the last five seconds on P, a frame counter, songs on M. All six lessons are played by a script in `tests/lessons.test.ts`

**Landmarks:** sixteen towers drawn from real ones stand in the city, and you can enter all of them: The Loop, The Crown, Floating Garden, The Twist, Hung House, Ten Thousand Rooms, Night Ship, Moon Cage, Tollgate, White Sail, The Stack, Standing Forest, Eightfold, The Cocoon, The Pair and Willow. Alex liked the first six and asked for ten more, and all ten are in. All sixteen are on the viewer page. How they're made and how to put one in or take one out: `docs/LANDMARKS.md`

**Day and night:** a hazy sun goes over the city, `[` and `]` change the time of day. Day in `docs/NIGHT.md`

**Time trials:** eight races through the air, from markers in the city. Rules in `src/sim/race.ts`, courses in `src/content/trials.ts`, how to add one in `docs/TRIALS.md`

**Color:** what flies off your hands is what people gave away. Burst and Stream are on from the start, every power throws out neon sparks, and what it hits has its own colors back for a while. The idea, the code and six powers that could follow: `docs/VIVID.md`

**Broken ground:** a hard landing cracks streets, roofs, curbs and walls, with depth, and chunks that stay. `src/render/fracture.ts` breaks the slab, `crater-paint.ts` draws it, `craters.ts` decides which surfaces it touches. Round 22 in `docs/IDEAS.md`. In `tools/play.ts`, `raise 60` lifts you for a fall

**Rooms behind windows:** near you they are furnished for real, `src/render/rooms` and Rooms behind windows in `docs/NIGHT.md`. Every wall, post and balcony of every tower is as solid as it looks (`tests/tower-walls.test.ts`)

**Video memory:** props' pictures lie unpacked on the graphics card, and all of them at full size would fill 17 GB. `src/render/wardrobe.ts` gives the large ones a fixed share, the nearest things first, and the rest wear the small ones of their light model. The setting Texture Quality sets the share: none, 0.75 GB, 2 GB (where it starts), no limit. Measured over ten places of the crossing with everything included: 3.6 GB on Low, 5.1 on Medium, 6.4 on High, over 7.5 on Ultra. Besides large pictures, the surfaces of walls and streets fill 1 GB (a quarter of it when the game starts on Low) and the props' small pictures 1.2 GB. It's for cards with little memory, and Low has to be set before the map loads. It makes nothing faster where memory isn't short: Alex's MacBook shares 48 GB with its chip, and Low changed nothing there, 20.3 frames a second both ways. Who draws a thing up close has to call `wardrobe.ask`, or it stays in small pictures. `node tools/card.ts` measures a walk through the crossing

**Speed:** Graphics Quality on the Video tab has six levels, from Lowest to Ultra, and High is the game as it was. People past 7 m are about three draws each and not ten, and one in the shadow, with the picture unchanged. Character Detail Low makes them one draw and lighter. `node tools/measure.ts` measures a machine. All of it, and what is left to do: `docs/SPEED.md`

**For settings by machine:** `rooms`, shown as Building Interiors, has three levels. Low (0) costs nothing, the glass draws rooms flat as it always did. Medium (1, where it starts) makes them real within 24 m, with at most about 0.7 million triangles and 45 draws more, and one picture of the screen's size with four samples. High (2) reaches 42 m, with at most about 1.6 million triangles and 75 draws. It only costs anything close to a tower. Slow machines such as the MacBook should get Low, and it should be one of the first things to go

**Police:** witnesses call them, and what gets through decides who comes, from two guards to a gunship and a tank. Rules in `src/sim/alarm.ts` and `vehicles.ts`, numbers in `src/content/alarm.ts`, drawn by `src/render/vehicles.ts` and `src/ui/wanted.ts`, Round 20 in `docs/IDEAS.md`. Wanted Level in the debug menu or `?wanted=5` goes straight there. Next for it: patrols and tanks that come down the streets of the larger city, and a Chorus that shares one picture of you

**Guns:** eight of them, each for one job, chosen from shelves that rush in while you hold the gun button. Rules in `src/sim/guns.ts`, parts and hands in `src/render/armory.ts`, Rounds 15 and 19 in `docs/IDEAS.md`. The setting Firearms takes them out. Their sounds are recordings (Guns in `docs/SOUND.md`)

**Next:** the crossing has no lesson and no mission written for it yet, only the Registry's vault to break into. Its street furniture is modeled: what stands where is `STOOD`, `TREES`, `BOOTHS`, `SHELTERS` and `SIGNALS` in `src/content/district.ts`. What stands on sidewalks and in parks outside it is in `src/content/city/sidewalks.ts` and `src/content/mile/places.ts`. More real things from the loop in `docs/NIGHT.md`, then whatever Alex says about the six systems, and the next power from `docs/LUCID.md`

| Milestone | Owner thread | Status | Commit |
|---|---|---|---|
| M0 Walk around | Build telepath from the spec | Done, see Not verified | |
| M1 One good cast | Build telepath from the spec | Done | |
| M2 Four kits, one room (Alex plays this one) | Build telepath from the spec | Done, waiting for nobody | |
| M3 Second round | Build telepath from the spec | Done | |
| M4 The block | Build telepath from the spec, Paint the plaza in three looks | Done, see Not verified | |
| M5 The pitch | Build telepath from the spec | Done, Alex played it | |
| M6 Night city, systems, lessons | Build Telepath through the milestones, and one thread for each art technique | Four builds on Alex’s page: city, people, props, rooms, six systems, seven lessons, page of tools, sparks for every power | |

**The page Alex plays:** https://claude.ai/artifact/VFVREdrskreBsbbYVEhw3M, private to Alex. Always update the same one.

**The proposal:** https://claude.ai/artifact/KTwor1BGHwhL2iufMJ8CMt, private to Alex. It names Borrow as the system, sketches a first mission and picks Unreal 5.9 for the 5090.

**The page with the landmarks:** https://claude.ai/artifact/1oytYfJ23pCNrBVAzPUJsV, private to Alex. `node tools/landmarks/ship.ts` makes its files, and whoever works on the landmarks updates it.

**The page with the map:** https://claude.ai/artifact/CieGpWdQFAwNMm32moNtwp, private to Alex. `npm run map` makes `out/map/index.html`, and whoever changes the city updates it.

**The page Alex listens on:** https://claude.ai/artifact/Jw8WkVXR38HpMzho4C7Tc9, private to Alex. It has the songs, the guns in three places beside the old ones, minds and Spike in versions, see `docs/SOUND.md`.

## The private page

**Only the thread "Build Telepath through the milestones" updates it.** A new version reloads the page by itself, even while Alex plays. Push to `main`, then send that thread one line: what is new and which files of `dist` changed.

That thread looks at the document `play/last` in the page's database first. The game writes the time there every minute it is played. Less than ten minutes old means somebody is playing, so the update waits. After an update the game goes on at the same spot (`src/app/stay.ts`). `play/open` has the last time it was opened and how many seconds loading took; without the seconds, it never got to the title.

**The same thread also joins all work into `main`.** Nobody else pushes there. Push finished work to your own branch, run types, lint and the tests of what you touched, look at your pictures, then write to that thread which branch is ready and what's in it. It joins several branches, runs `npm run check` once for all, pushes and updates the page, about every half hour. It leaves out what breaks the check and says so. Pushes that change only docs may go straight to `main`.

**Two builds.** `npm run build` is the full game, which the Windows program gets, and has no limit on size (Alex, 2 January: "an offline exe that has less stuff on the webpage to let you keep testing quickly"). `npm run page` makes the page's copy of it in `dist-page`:

- What only the program should have goes into `public/full`. The page leaves it out, so the game has to run without it
- One version of the page holds 256 MiB. The page's own store holds 1 GB more, and the largest models come from there, by their content (`tools/store.json`, `tools/page.ts`). Nothing in the game knows about it. `play/open` lists what the store failed to give
- The store takes `.webp`, `.glb`, `.jpg` and `.png`, and no `.avif`, `.ktx2` or `.flac`. Alex's page answered on 2 January that the game may read from it

How the files are packed:

- Files for the page come from `dist-page`, never from `public`: models there are squeezed to about half
- The recordings are FLAC, a third of the WAV, sample for sample
- The build packs the light in `light` by a third more, to the last bit the same. The files in `public` stay plain KTX2
- `IDLE` in `tools/pack.ts` leaves out models that no map shows
- What fills it is pictures, not shapes: a model with half the triangles takes as much room as before
- Reliefs on props are packed without their third channel, since shaders work it out from the other two. Same pixels and same depth, 17% smaller (`squeeze` in `tools/forge/glb.py`)
- What several people have, such as the skin of hands, lies once in `people/same.glb`. The build takes it out of each of them (`share` in `tools/pack.ts`), which saved 1.9 MB and not a bit of the pictures
- People's pictures stay WebP. As AVIF, at a quality where faces and cloth hold up, they saved only 1.1 of 22 MB, and each new writing loses a little
- Nearly all pictures in models are AVIF. Cars, hydrants and loose parts of guns followed on 2 January, mask and all, which saved 2.9 MB. Three bought models (`umbrella`, `plant-low`, `plant-tall`) stay WebP, since `tools/forge/lighter.py` makes them no smaller. Walls and ground are AVIF too, two pictures in one model file without shapes (`tools/surfaces.py`), since the page refuses AVIF files of their own. That saved 8 MB
- Corners in models go by steps of an eighth of a millimeter (`COARSE` in `tools/pack.ts`), except in hands and guns. Before that it was a sixteenth, which took 3 MB more

**Manhattan has a page of its own**, https://claude.ai/artifact/Td6AkgX6r6PtEnz3EvJfRe, public since Alex shared it on 2 January, and only the thread "Scope a Manhattan recreation" updates it. `PAGE=manhattan npx vite build` builds it, without what only the other city needs, and `node tools/manhattan/try.ts` opens that build as a player would and names missing files.

## Not verified

- **Frame rate on machines other than two.** Measured on Alex's MacBook Pro (M5 Pro) and the 5090: `docs/SPEED.md`, `docs/OFFLINE.md`. What the levels of Graphics Quality do on a MacBook Air or on built-in graphics is a guess
- **Mouse capture on the private page.** It works in the built file. The page's rules allow it after a click, and only Alex can open the page to see
- **A real controller.** Only a pretend one has been plugged in, for a whole round (`node tools/pad.ts`). Vibration, and whether claude.ai lets the private page read a controller, need a real one. Settings, Controls says which one the game sees
- **Whether any kit is fun.** Fresh Claudes played 14 runs of M2, 19 of M3 and about 70 of M4, and found bugs and dull spots. Only Alex can say the rest
- **How any of it sounds.** Loudness, pitch and timing are measured, and nobody has listened yet
- **Whether moving feels good.** Bots and pictures can't say
