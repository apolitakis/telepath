# Time trials

Races through the air, from markers in the Crossing and the streets around it. `?race=loop` starts one at once, and so does Time Trial in the debug menu.

| Trial | Where it starts | What it asks |
|---|---|---|
| Crossing Loop | the corner where the game begins | a fast lap with four wide corners |
| Street Level | a block to the west | low and narrow, seventeen gates, and under the railway at the corner |
| Skyline | on the roof north of the crossing | over the roofs, up and down |
| Free Fall | on the tallest tower there | straight down, then out along the avenue |
| Corkscrew | the corner south of the crossing | round and round the tower to its top |
| Touch and Go | a block to the north | land on eight roofs |
| Runaway | a block to the south | six gates that flee, each faster than the last |
| Grand Tour | north, on the avenue | 32 gates around the whole mile |

## Where things are

- `src/sim/race.ts`: the rules. Markers, the count, which gate is next, what a gate gives back, medals. `blips(world)` lists what a map should show. Both maps do: the small one shows markers in view and points at the next gate, the large one has them in its list, with Travel Here
- `src/content/trials.ts`: the courses, in names of streets and roofs. `trialsIn` looks them up in the city as it stands and nudges gates until they are free
- `src/sim/pilot.ts`: flies a course by itself, by the rules you fly by. The line of light and the first ghost are its run
- `src/app/trials.ts`: best times with their runs, kept in the browser. A course that changes drops its old times
- `src/render/trials.ts`: markers, gates, line and ghost. `src/ui/race.ts`: the clock, the arrow and the result. `src/audio/race.ts`: the sounds

## A new course

1. Add it to `COURSES` with any medal times
2. `node tools/fly.ts <id>` says how long the pilot takes, where it gets stuck and how low Focus runs
3. Gold is the pilot's time and 15% more, silver 40%, the limit 85%. Platinum is the time of `LEVEL=15 node tools/fly.ts <id>` and about 15% more, so it asks for a Tempo of about 15, where flight is half again as fast
4. `npx vitest run tests/trials.test.ts` checks that it can be flown, that its gates have room and that its marker stands free
5. Look at it: `node tools/play.ts "map=crossing" "race <id>, fly 300, shot"`. `fly` lets the pilot steer
