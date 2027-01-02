# Hue and Cry

A first-person sandbox in the browser for trying out telepath powers in a dark cyberpunk city. The repository keeps its first name, and the name players read is in `src/content/name.ts`. The power system is an open question, and answering it is the project.

Before any task, read `SPEC.md`, `docs/ALEX.md` and `docs/PROGRESS.md`. When they disagree: what Alex says in the project, then the MUSTs in `SPEC.md`, then `docs/ALEX.md`, then the rest of `SPEC.md`.

## How to work

- Claude is the designer, Alex is the director. Decide, log it in `docs/DECISIONS.md`, and keep going. Never wait for an answer
- An opinion you'd have liked goes in `docs/QUESTIONS.md` with the default you took
- Stop only for spending money, making something public, or touching anything outside this repo
- Commit small and push straight to `main` once `npm run check` passes. Rebase first. No pull requests, no force pushes. If `main` is broken, fixing it comes first
- Push unfinished work to a branch every 30 to 45 minutes
- Design in rounds: name the question, write three ideas in `docs/IDEAS.md` with one of them strange, build the ugliest version that can be felt, write a verdict. Drop most ideas, and leave nothing of them in the code
- After any visible change, take a screenshot and look at it. After any change to hands, casts or movement, take a strip of frames
- **Only one thread updates the private page,** since each update reloads it under Alex. See The private page in `docs/PROGRESS.md`. The others push and say so there
- At each milestone, that page gets the build, with 3 to 5 screenshots and at most ten lines. Then go on without waiting. M2 is the build Alex is asked to play

## House rules

- **Powers:** a telepath changes what somebody sees, believes, feels, wants or remembers. If a power could be called Fireball without changing how it plays, redesign it
- **Feel:** a cast feels good before it's clever. The hand moves on the next frame and the target answers at once
- **Fun:** simple play works, strange play wins. Every power costs something you feel. Every situation has a second way in
- **People:** each kind asks the player a different question
- **Detail:** when in doubt, add more detail and fidelity. Worried about performance? Make it a setting that can be turned down, and never skip it. Alex's rule from 1 January 2027, until Alex says otherwise
- **Look:** a dark cyberpunk city with colorful neon and tall realistic towers, lifelike people and sharp surfaces. Alex asked for this on 31 December, and it replaces the sunny city. See `docs/NIGHT.md`
- **Comfort:** strong effects have levels, and the default is what most people want. The camera doesn't shake by default
- **Interface:** it must not look LLM-built. One frame deep, one solid button per screen, about eight words per description, tooltips for the rest
- **Words:** menus, tutorials and messages read like a shipped game's, plain and conventional. Alex asked for it on 1 January. Every string follows `docs/WRITING.md`, and `node tools/menus.ts` takes pictures of all pages
- **Controls:** mouse and keyboard and a controller both work from the first build
- **Speed:** a new option that costs frames gets an entry in `PRESETS` in `src/app/settings.ts`. What costs what, on which machine: `docs/SPEED.md`
- **Testing:** look for bugs, not balance. Bots can't show that something is fun, so fun stays unproven until Alex has played

## Code

- TypeScript, Vite and Three.js. The reasons and the trials for M0 are in `SPEC.md`, Technical approach
- `src/sim` holds the rules: 60 ticks a second, repeatable from a seed, no Three.js, no clock, no `Math.random`
- Powers and people are data in `src/content`
- The game starts with Lucid, the free body of The Matrix and Star Wars. What it does and what waits: `docs/LUCID.md`
- Particles are color that people gave away. Every power throws out neon sparks, 80% in its lead color and 20% in other neons (`src/content/inks.ts`), with a little ink, and what it hits shows its own colors for a while, as a filter and never as paint: `docs/VIVID.md`
- Anybody off their feet is a simulated body with muscles: `docs/RAGDOLL.md`. Health, falls, crashes and the game over: `docs/HEALTH.md`
- Powers start weak and grow with 1,331 Keepsakes hidden in the city, and change halfway up. Which place has which strength, and how to add a number that grows: `docs/GROWTH.md`
- The city: 28 square miles in nine districts, worked out from rules as you move. House rules for building it, its names and its size on disk: `docs/WORLD.md`. The real Manhattan, `?map=manhattan`, a sandbox on a page of its own: `docs/MANHATTAN.md`
- The opening, which is the first tutorial: `docs/OPENING.md`. People who call you, what they say when, the plot and the fight with Mako: `docs/STORY.md`. Time trials, their markers and how to add one: `docs/TRIALS.md`. Doors and elevators, which every interior has: `docs/DOORS.md`
- Copy what fits from the `virulent` repo into this one. Never change that repo

## Commands

Run `npm install` once. `npm run check` stays under 3 minutes.

| Command | What it does |
|---|---|
| `npm run dev` | Serves the game and reloads |
| `npm run check` | Types, lint, tests, build and a short play in a real browser |
| `npm run build` | The folder `dist`, which is what the private page holds |
| `npm run shot -- plaza --strip 8` | Pictures of the places in `tools/scenes.ts`, into `out/shots` |
| `node tools/eye.ts "map=crossing" roof=300,180,200,45,-20` | Opens the map once and takes pictures from any places, into `out/eye`. `tools/hold.ts` keeps a map open and runs what you send it |
| `node tools/play.ts "situation=three&hands=take,enter" "aim 1, press left 8, shot"` | Plays a list of moves and takes pictures, into `out/play` |
| `node tools/pad.ts` | Plays a whole round with a pretend controller, five minutes, pictures into `out/pad` |
| `node tools/keepsakes.ts` | Looks for places for Keepsakes again, after building over some. See `docs/GROWTH.md` |
| `npm run map` | The city's map as a page of its own, into `out/map` |
| `python tools/letters/bake.py <fonts>` | The letters on signs again, after new characters in names or phrases |
| `npm run sounds` | Every sound and level of music as files, with loudness. See `docs/SOUND.md` |
| `node tools/card.ts` | What the crossing fills in video memory at each level of Texture Quality, ten minutes |
| `node tools/lab.ts shot scan street` | The night corner in rival techniques, into `out/lab-shots`. See `docs/NIGHT.md` |
| `python3 tools/bang/bake.py <library> <effects>` | Cuts the gun recordings again. See Guns in `docs/SOUND.md` |
| `npm run desktop` | The built game as a Windows program, into `out/desktop`. It measures itself on a real card. See `docs/OFFLINE.md` |
| `node tools/measure.ts` | How fast this computer draws every level of Graphics Quality, in its own Chrome. See `docs/SPEED.md` |
| `npm run listen` | The page where Alex compares the music, in `out/listen` |
| `npm run bake -- night --rays 40` | Light for a look, two minutes. Needed after moving a box, a sign or a lamp, changing paint or changing its dress in `src/render/dress` |
| `python3 tools/forge/prop.py <name>` | Rebuilds a real thing from its card, in Blender's Python. The loop and how to bring it into the game are in `docs/NIGHT.md` |
| `node tools/landmarks/build.ts crown` | One of the landmark towers and its light. All stand on a page of their own, `/landmarks.html`, and all in the city. See `docs/LANDMARKS.md` |
| `node tools/grip/run.ts solve` | Closes the hands around the guns again, after a change to either. Pictures in `out/grips` |

Address options: `?map=plaza` (the crossing is the default) `?look=` `?at=x,y,z,yaw,pitch` `?play` `?perf` `?mute` `?seed=` `?set=fov:100,shake:2` `?manual` `?situation=` `?hands=take,enter` `?system=choir` `?lesson=mirage` (or `none`) `?demo=mirage` `?wanted=5` `?race=loop` `?fight=1` `?found=30` `?minds` `?god` `?hour=18.5` `?call=hello` `?prologue`. The full list is `src/app/options.ts`.

## Keeping this file useful

Stay under 80 lines. Details go in `docs/`, with a pointer here.
