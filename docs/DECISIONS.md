# Decisions

One line each: what was decided, why, and how to undo it. Newest first.

- **Every press answers, even one that finds nobody,** 2026-12-31. The hand closes on nothing, and a mind that is there but too far says so. A silent press felt broken to the first players. Undo with `fizzle` in `src/sim/powers.ts`
- **A lie wears off, and friends are told the truth by what they see,** 2026-12-31. Somebody made your friend forgives one bullet, turns back at the second thing you do, and holds about 5 seconds. Say it again and it holds longer. Undo in `turnCoat` and `contradict`, `src/sim/powers.ts`
- **A feeling you carry works on you,** 2026-12-31. Fear makes you fast and loud, calm slow and hidden. So Take has a price that changes how you move, not a number. Undo in `CARRIED`
- **Tied minds count as one,** 2026-12-31. Fear in one is fear in both, and a wound runs along the wire. With yourself on the wire, it runs to you. Undo in `together`
- **While you ride, your own body stands empty,** 2026-12-31. A wound to it throws you home. That is the whole price of Ride. Undo in `losesHost`
- **An officer's helmet shuts you out, and there are ways around it,** 2026-12-31. A bullet or a shove knocks it off, and the officer lifts it for a moment when the street is calm.. Undo in `helmet` and `unhelm`, `src/sim/people.ts`
- **Kits come in halves, one for each hand,** 2026-12-31. Four kits then make sixteen pairs, and mixing is the first thing a player tries. Undo in `src/content/kits.ts`
- **Trade replaces Swap, and a fifth kit, Memory, comes in,** 2026-12-31. A power has to make somebody move in the second it lands, and Swap only flipped a switch. Undo in `src/content/kits.ts`
- **Tied people walk to each other, and whoever is knotted to you walks when you walk,** 2026-12-31. A wire was a rule nobody could see. Undo in `wire` and `stepKnots`, `src/sim/powers.ts`
- **Listeners hear casts and a crowd covers them,** 2026-12-31. It turns bystanders from scenery into a place to work. They only hush you, and then go back. Undo in `ring`, `src/sim/powers.ts`
- **A drone has no mind of its own,** 2026-12-31. It acts out what its pilot feels, so you fight it by finding the person. It never goes under a roof. Undo in `src/sim/drone.ts`
- **The Chorus shares sight, speech, feelings and wounds,** 2026-12-31. Three times the danger, and one cast reaches all three. Undo by taking `choir` off in `src/content/people.ts`
- **Falls hurt people, and not you,** 2026-12-31. Otherwise Knot and Ride would have nothing to do with rooftops. Undo in `landed`, `src/sim/people.ts`
- **Gold light is yours, white is what others believe, black is a gun on you,** 2026-12-31. Three kinds of ghost and line were hard to tell apart. Undo with `WIRE` in `src/render/powers.ts`
- **Some things get one line of words, once,** 2026-12-31. The fresh player missed what can't be drawn, like what the Chorus shares. Undo in `first`, `src/app/main.ts`
- **Nobody notices you around the place you start,** 2026-12-31. The stands are there, and choosing should be calm. The first shot also comes two thirds of a second after somebody sees you. Undo with `HAVEN`
- **Bullets are slow, and a gun draws its line in black ink before it fires,** 2026-12-31. You can step aside of anything you see coming. Undo in `src/sim/people.ts` and `src/render/thoughts.ts`
- **Ink on your hands is your health,** 2026-12-31. Nothing to read in a corner. Undo in `src/render/hands.ts`
- **A white line runs from each guard to where they think you are,** 2026-12-31. You see a lie work, because the line points to the wrong place. The other ideas are in `docs/IDEAS.md`, round 2. Undo in `src/render/thoughts.ts`
- **Three Spikes and a mind is out, and the ring above a head shows how many,** 2026-12-31. A Spike also gives away which way it came from. A second one too soon costs more. Undo in `src/sim/spike.ts`
- **Listen slows the world and takes its color,** 2026-12-31. Then thoughts are the only color left. Undo in `src/render/view.ts`
- **People are sculpted by code, in plain solid coats,** 2026-12-31. Guards wear yellow and violet, officers green with a brass bell. Nothing in the dressed plaza has those shapes. Undo in `src/content/people.ts`
- **All songs and pitched sounds share the key of D,** 2026-12-31. A mind keeps one pitch whatever plays, and never clashes with the music. Undo in `src/audio/songs` and `sfx.ts`
- **Long Noon plays in the game, and two rivals wait on the listening page,** 2026-12-31. Strings and hand drums sound like daylight, where a club track sounds like the night we avoid. Undo with `SONG` in `src/audio/index.ts`
- **The city is the Festival of the dead net,** 2026-12-31. It gives telepathy a reason, and thoughts stand out best on its dark blue floor. The reasons are in `docs/IDEAS.md`, round 1. Undo by choosing another look, since all three stay until M4
- **A look may hang things on the block, but nobody can bump into them,** 2026-12-31. The rules never have to know which look is on. `tests/looks.test.ts` finds hard things where people walk. Undo by adding boxes to `src/content/block.ts`
- **Shiny things mirror one picture of the plaza,** 2026-12-31. It's taken once when a look goes on, so it costs almost nothing, and people don't show in it. Undo in `reflected`, `src/render/light.ts`
- **Danger is black ink** creeping in from the edges, 2026-12-31. The world is so bright that black is the one color free to mean only this. Undo in `src/render/finish.ts`
- **The interface is one strip of saffron paint** with indigo type, square corners, Dela Gothic One and Schibsted Grotesk, 2026-12-31. It's cut from the world's own paint. Undo in `src/ui/theme.css`
- **Hold Shift to run, tap it to dash,** 2026-12-31. A first press answers at once and one key less to learn. X and a side button also dash. Undo in `src/app/controls.ts`
- **Light is baked by our own tool in Node, not in Blender,** 2026-12-31. The block is all upright boxes, so a small ray tracer gives sun, sky and bounced color in about two minutes with nothing to install. The numbers are in `docs/RESEARCH.md`. Undo by writing the same two files from Blender
- **Own collision and pathfinding, not Rapier and Recast,** 2026-12-31. Rapier got stuck on our stairs and adds 4.3 MB. Recast gives half a path without saying so. Undo behind `src/sim/solid.ts` and `src/sim/paths.ts`
- **WebGL2, not WebGPU,** 2026-12-31. The rich look comes from baked light, which both do equally well, and no machine here can compare their speed. Undo is a new renderer, so decide again in M5
- **Full visuals on a 5090 is a later step, after M5,** 2026-12-31. Alex asked for it once a system feels good. M5 now recommends an engine with that machine in mind. Undo by removing the last milestone row in `SPEC.md`
- **Alex approved the spec as written,** 2026-12-31. Everything not marked MUST may still change for a good reason, logged here
