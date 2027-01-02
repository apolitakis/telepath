# Growth: powers that start weak, and what makes them strong

Alex, 2 January 2027: "a dynamic power scaling system which I think will work best as collectible power increases in the world", then "start weaker; fewer types of keepsake and multiple powers scale on the stats", "each power have a step change in power halfway through their leveling", "many more keepsakes (like 1000+ total would be fine) and slower growth per unlock", and "upgraded burst should add a chain lightning effect instead of the nova effect".

**What a Keepsake is:** something a person put a memory into and hid, rather than sell it like everybody else. You take it, and the street around it gets its own colors back for good, as a filter and never as paint.

## Four kinds, four stats

| Keepsake | Stat | What it raises | The rare ones, which count for five |
|---|---|---|---|
| Music box | Focus | How much there is, how fast it returns, how fast Stream fills people, how fast a Black Hole forms and how often meteors fall | Wait where hardly anybody looks. You hear them first |
| Boxing glove | Force | Height of a Leap, force of a Burst, how often lightning jumps, how wide a Black Hole pulls | Sealed in glass. Break it with Strike, Burst, a hard landing or your own body |
| Kite | Reach | How far Strike, Burst, Stream, Stop Bullets and lightning go | Fly off around the block. Chase them, or hold them with Stream or Burst |
| Pocket watch | Tempo | Flight speed, what Bullet Time costs and how fast you are in it, the pace and weight of Strike | Hop away before you reach them, unless time crawls |

A stat has 20 levels. The first takes one Keepsake, level 10 is reached with 30 and level 20 with 230. About 340 of each are out there, so nobody has to find them all.

Flight with Sprint goes from 34 m/s at level 10 to 72 at level 20, and from there a turn grips a little better, the view widens and the wind gets louder. It was 55 until Alex asked for "a little higher (but scale with power that you build up over the course of the game)". The streets load fast enough for it: at 75 m/s the nearest unfinished tile was 320 m ahead.

## Six powers, each with a step change

A power's level is the mean of its two stats. Level 10 is how strong the powers were before all this.

| Power | Grows with | At level 10 it becomes |
|---|---|---|
| Leap | Force, Tempo | **Flight** |
| Bullet Time | Tempo, Focus | **Stop Bullets** |
| Strike | Reach, Tempo | **Chain Strike:** after a hit, the next Strike comes at once and for free |
| Burst | Force, Reach | **Chain Lightning:** from everyone it hits to the next one near them, and on, with the feeling it carries |
| Stream | Focus, Reach | **Overflow:** whoever is full bursts and fills everyone nearby |
| Black Hole | Force, Focus | **Meteor Shower:** keep holding, and the sky opens over what you aim at. `docs/ORB.md` |

Ten abilities are learned whole, from a lantern in each landmark tower: Wall Run, Ground Slam, Lift, Slipstream, Siphon, Clarity, Glide, Magnet, Ricochet and Ram. Which one hangs where: `LANTERNS` in `src/content/keepsakes.ts`.

## Where it counts

`strength` on a place decides it:

| `strength` | Where | What it does |
|---|---|---|
| `'found'` | The Crossing and its nine districts | You have what you found |
| nothing | The plaza and the small rooms, lessons, the demo | Level 10, as the powers were first built |
| `'full'` | Manhattan, a sandbox | Everything at level 20, and nothing to collect |

The setting **Power Growth** on the Gameplay tab goes over it: Keepsakes, Standard or Maximum. A time trial lends you Flight and at least level 10, so that each can be won from the start. Platinum medals are for those who have grown past that.

## Finding them

- On the minimap every Keepsake nearby is a small diamond, and a rare one is a larger dot. An arrow up or down says that it's over or under you. Setting: Keepsake Markers
- In the street each has a thread of light in its color, and rare ones a tall one that shows over roofs
- Each kind has its sound: a tune, a speed bag, paper in the wind, a ticking, and glass for lanterns
- What you have is in the pause menu under Powers, with counts for each part of the city
- It is saved in the browser and in the private page's database, and two computers add up what each has found. Start Over on the same page empties both

## The neon wakes up

Alex, 2 January 2027: "abstract some notion of progress in game" and "start neon on the buildings desaturated and randomly re-saturate them as progress grows", and then "that wouldnt be explicitly communicated to the player by the way, it would be a fun surprise". **So no text, hint, tooltip or list of changes that a player sees may mention it.**

- **Progress** is `progress` in `src/sim/growth.ts`: the part of all 80 levels and 10 abilities that you have, with parts of a level. 30 Keepsakes of each kind make 44%. It is 1 wherever nothing has to be found, so Manhattan, the plaza and lessons are in full color
- **Asleep** a sign is a dingy fluorescent white, in one of four tints. Each has its own place in an order of chance that never changes, and at 40% progress 40% of them are awake. The one in a hundred that is next stutters into its color and back
- **What sleeps:** signs in streets and on towers, lines of light along edges and roofs, spots of color on far houses, the landmarks from outside, and the light all of these throw. **What doesn't:** lamps, windows, cars, red lights on masts, rooms inside landmarks, powers, and the Registry's big screens, which have everybody's color
- **Where:** `src/render/waking.ts`. A new shader for neon calls `wake(color, own)`, or `wakeLoud` if some of what it draws are plain lamps, `wakeSheet` for a printed sheet with a lamp behind it, and `wakeLight` for light that one sign throws. `own` comes from `ownOf` at the sign's place
- **To see it:** `?progress=0.5`, or City Neon in the debug menu

## Where it is in the code

| File | Holds |
|---|---|
| `src/sim/growth.ts` | Stats, levels and all numbers that grow, in the table `STEPS`. A new number that should grow is one line there |
| `src/sim/keepsakes.ts` | Noticing, fleeing, hopping, glass and taking |
| `src/content/growing.ts` | Names, colors and words |
| `src/content/keepsakes.json` | The places, made by `node tools/keepsakes.ts` in half a minute |
| `src/content/keepsakes.ts` | Reads them, and adds the lanterns and the one on a train |
| `src/render/keepsakes.ts` | How they look. The objects are `art/props/{glove,musicbox,kite,watch}.py` |
| `src/audio/finds.ts` | How they sound |
| `src/app/keepsakes.ts` | Saving |
| `src/ui/finds.ts`, page `powers` in `src/ui/pages.ts` | What appears on the screen |

**After building over a place,** run `node tools/keepsakes.ts`. It keeps every place that is still free, so nothing that was found changes its name, and looks for a new one for the rest. Until then, a Keepsake that somebody built over lies on top or beside it by itself. `tests/keepsakes.test.ts` fails once more than four in a hundred are covered.

**To try it:** `?found=30` begins with 30 of each kind, `?found=reach-mile-r2,extra-walls` with just those, and neither is saved. The debug menu has Power Growth, Nearest Keepsake and Reset Keepsakes.
