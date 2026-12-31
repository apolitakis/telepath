# The night city, made in rival ways

Alex, 31 December 2026: "the visuals can be way higher fidelity - aspire to more lifelike feel to the models and higher resolution textures. try a few different art approaches in parallel using different techniques to define assets." And: "do a dark cyberpunk cityscape with colorful neon and large realistic feeling skyscrapers."

This wins over everything older about sunlight, and over "no attempt at realistic faces".

## The contest

Three threads build the same street corner at the same time, each with its own way of making things. `src/lab/corner.ts` says what stands where. Everything is seen from the eight places in `EYES`, so that the pictures can be laid side by side.

| Id | Way | Where detail comes from |
|---|---|---|
| `scan` | **Scanned.** Photographed surfaces and measured human bodies | Free (CC0) photo textures and light maps, and a statistical body model with real skin |
| `forge` | **Forged.** Everything is modeled in Blender with far more detail than a game can draw | Scripts for Blender's Python (`bpy`). Detail and light from Cycles are baked into textures |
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
- Budget: 40 MB to download, WebP, JPEG or KTX2 for pictures, meshopt for shapes. No AVIF. 300 draws, 3 million triangles, 1.5 GB on the card. Alex has a fast Mac, so spend it, but keep 60 frames a second in mind: a full screen of heavy pixel shader is the usual mistake
- Only free licenses that allow a game to be sold (CC0, or CC BY and similar with the name in `docs/CREDITS.md`). No paid service. Note where each file came from
- The body has to be able to move later: a normal skeleton and skin weights, about 60 joints at most
- WebGL2, Three.js 0.188. The page may only load its own files, so nothing from another host at run time

## How to look at it

`node tools/lab.ts shot <id> [street up bar guard face wall ground lobby]` takes the pictures. `node tools/lab.ts build` makes the page, `out/lab`. `npm run dev` and `/lab.html` to walk around.

## How it ends

Each thread writes at the bottom of this file: what looks best, what still gives it away, download size, draws and triangles, how long one new building or person would take, and what the others should copy. Then the best parts are put together in the real map. The winner can be different for streets, towers and people.

## Results
