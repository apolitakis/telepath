# Decisions

One line each: what was decided, why, and how to undo it. Newest first.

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
