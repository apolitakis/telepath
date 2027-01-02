# Speed

How fast the game draws, on which machines, and what to do about it. Alex, 1 January 2027, on a MacBook: "it does actually struggle to run the game a bit in browser". The rule on detail stays: nothing is taken out for speed, it becomes a setting.

## Measuring

`npm run build`, then `node tools/measure.ts`. It opens the built game in the Chrome that is installed, with the machine's own graphics card, and walks through every level of Graphics Quality at eight places in the city and two on the plaza, at the size of the screen it is on. About four minutes, and a window is open all that time. `node tools/measure.ts 2560x1440` measures as on another screen, `--level 4` one level, `--dist` another build.

- Frames come as fast as they can be drawn, so 100 frames a second means 10 ms a frame, not a screen that shows 100
- A hidden (headless) Chrome was 40% slower on the same chip, so the window is real
- The card's own clock (`card` in `tools/desktop/bench.js`) is wrong in Chrome on a Mac, where it is up to twice the frame. Count frames
- Two runs differ by about 2 frames a second
- `npm run check` runs on a Mac in a minute, in the installed Chrome and on the Mac's own chip
- To see whether a change leaves the picture alone, take the same pictures from two builds with `?manual&seed=5`: they are the same to the last pixel when nothing changed

The Windows program (`docs/OFFLINE.md`) measures the 5090, with the same places.

## One frame on a MacBook Pro, M5 Pro, 3024 x 1964

Measured on 1 January 2027 at commit `d138a4f`, all settings as the game starts. The graphics chip is the limit, not the processor: the other way round from the 5090, where the crossing waits for the processor.

| Picture | Pixels, million | Frames a second, crossing street corner |
|---|---|---|
| 480 x 270 | 0.1 | 73 |
| 1512 x 982 | 1.5 | 44 |
| 2268 x 1473 | 3.3 | 30 |
| 3024 x 1964, what the game starts with | 5.9 | 20 |

A million pixels cost about 6 ms on the crossing and 4 ms on the plaza. The first row is the floor, 13 to 15 ms, which 16 to 23 million triangles cost whatever the picture's size.

What each part costs at full size, found by switching it off alone, out of a frame of 44 to 50 ms:

| Part | ms | |
|---|---|---|
| Towers | 10 to 12 | They fill most of the screen |
| Crowd | 10 to 13 | Each body's corners are bent to its bones in the picture, the reflection and the shadow. Not hair, not pixels |
| Reflections | 7 to 12 | The city drawn a second time |
| Light in the haze and shading in corners | 6 to 11 | At half size |
| 4x MSAA | 1 to 7 | 4 ms at 1.5x pixels |
| Props | 0 to 5 | |
| Shadows of what moves, smoothing after the picture | under 2 | |

The game's own script takes 6 to 8.5 ms of a frame on the crossing, 2.3 ms of it walking the scene once for every pass.

The automatic softening (`src/app/pace.ts`) shrinks the picture until frames come faster than 51 a second, down to 55% size. On this Mac it ends at about 40 frames a second and 55% on the crossing, and 50 and 64% on the plaza.

## Graphics Quality

Six levels on the Video tab, and Custom. What each sets is `PRESETS` in `src/app/settings.ts`, and an option it doesn't name is as the game starts. **A new option that costs frames gets an entry there.** High is the game as it starts, so nothing changed for anybody who doesn't choose. Measured on the M5 Pro on 2 January 2027 on top of `699895a`, with the city around the crossing and its sidewalks and parks furnished, frames a second:

| Level | What it sets | Crossing | Plaza | Made for |
|---|---|---|---|---|
| Ultra | Everything High, drawn 1.5x larger than the screen | 7 to 12 | 12 to 13 | Desktop cards like the RTX 5080 and 5090 |
| High | As the game starts: every pixel of the screen, 4x MSAA | 18 to 25 | 23 to 28 | Desktop cards from about an RTX 4070 |
| Balanced | 1.5x pixels on a dense screen, the rest as High | 26 to 43 | 42 to 47 | M4 Max, M5 Max, RTX 5060 to 5070 laptops |
| Performance | 1.5x pixels, no MSAA, reflections, fog, props, buildings, interiors, landmarks and far people Low, textures Medium, haze light at quarter size | 44 to 65 | 64 to 67 | M4 Pro, M5 Pro, RTX 4060 laptops |
| Low | 0.8x pixels, still reflections, textures Low, haze light at quarter size with half the steps, less traffic and damage | 87 to 168 | 193 to 215 | MacBook Air, built-in graphics of the last years |
| Lowest | Low without smoothing, least traffic and damage | 86 to 176 | 198 to 213 | Older laptops |

Only the M5 Pro and the 5090 have been measured. The other machines are scaled from published benchmarks and are guesses.

The day before, without the city around it, the slowest place of each level on the crossing was a tenth to a quarter faster.

**Texture Quality and Crowd Density gave no frames on this Mac.** Both on Low and set before the map loaded: 20.9 frames a second at the street corner against 20.3. It has 48 GB that the chip shares, so memory isn't what holds it. They are in the lower levels for machines with 8 or 16 GB, which nobody has measured.

**A Mac allows 16 textures in one shader,** and so do phones. Software drawing in the cloud allows more and doesn't notice. The landmark towers asked for 18 and weren't drawn on any Mac for a day. The check now counts them (`watchForProblems` in `tools/browser.ts`), and on a Mac it fails by itself when a shader doesn't link. On 2 January all three towers were seen on the M5 Pro at `743021b`, with 14 textures

The options that came with it:

- **MSAA** Off, 2x, 4x. It was always 4x
- **Reflections** Static, Real-Time or Full. Static leaves out the second picture of the city, and wet ground mirrors the still picture of the surroundings that windows use. Real-Time leaves people from 40 m and props from 30 m out of it, and Full, which Ultra sets, draws everything
- **Volumetric Lighting** Low, Medium, High. High works the light in the haze and the shading in corners out at half the picture's size, as before. Medium at a quarter, Low at a quarter with half the steps
- **Character Detail** Low or High. High draws people up to 14 m from you in parts and with every triangle, and the rest as Low does: in one piece with their hair, with a third of their triangles from 20 m and a tenth from 45 m. Low does so at any distance, and with a sixth in their shadows from 12 m. Performance, Low and Lowest set it to Low

## The pass for the 5090, 2 January 2027

Alex: "performance definitely starting to slow down on the 5090 machine so we'll need to do a pass on performance and see what we can scale back most productively". Alex's clips of build 461b214 show 42 to 73 frames a second in streets at 3440 x 1440, 91 to 111 over roofs. In streets the card waits for the processor, and our script took 2.4 times as long as the day before.

Our script for one frame, with all draw calls made to do nothing, on the same cloud machine. It wanders by 2 to 3 ms, and once by 10:

| Place | Before, ms, draws, million triangles | After |
|---|---|---|
| Quiet street at -3000, 1503 | 32.7, 998, 15.0 | 24, 810, 10.8 |
| Street corner at the crossing | 37.1, 1,896, 26.9 | 24, 1,430, 19.5 |
| Street under The Twist | 34.5, 1,972, 27.4 | 22 to 25, 1,350, 18.6 |
| Street of the square mile | 45.9, 2,135, 30.8 | 25, 1,443, 21.2 |
| Over the roofs, 190 m up | 18.5, 921, 16.2 | 9, 516, 6.8 |

What did it, the largest first:

- **Nobody works out where hidden things are.** `src/render/places.ts` takes the place of three.js's own walk. The scene had 19,400 objects, 16,500 of them parts of people and most of those round the corner, and it was walked three times a frame
- **No second picture where nothing shows it** (`needsMirror` in `view.ts`): looking up, and from 75 m over the wet ground, fading from 45 m. A new wet surface belongs in there
- **The second picture is lighter,** see Reflections above
- **Cars are six levels of detail and not four,** and Traffic Density starts at Medium: 55% of those in the air. 2.9 million triangles became 0.6
- **People beyond 35 m move every other frame,** and nothing is worked out around heads out of sight

**Headlights were 0.67 million triangles,** since every car of the city had two cones of 140 triangles each, also where the shader then made them invisible. Now 20 triangles for each car within 170 m. What all lights of cars still cost is under 1 ms of script and 50,000 triangles.

What is left in a street, by leaving it out: the second picture 3 to 4 ms of 20, people up to 5, cars 1 to 2, everything else under 1.5 each. What a card gains only `Measure.cmd` tells, which tries each option alone.

**Houses still get their balconies and roofs while you move,** up to 14 ms for one in the cloud where a frame may spend 5 (`begin` in `src/lab/art/grow/city.ts`). Those are single long frames. Cutting it into steps, as `raise` does, is the next thing to do.

## What was made faster without a setting

| Change | Where | What it gave |
|---|---|---|
| A person's shadow is one draw, and nobody outside the sun's picture is drawn into it | `outlinesOf` in `src/render/real.ts`, `inSunPicture` in `light.ts` | Shadow pass at the street corner: 359 draws to 40 |
| A far person is about three draws in the picture and the reflection and not ten: its parts in the order of the file, hair between them as a part of its own | `wholesOf`, `ONE` and `runs` in `src/render/real.ts` | Crossing street corner at `027dce5`: 1,996 draws to 1,224, and 22.0 ms a frame to 17.8 at 1600 by 900. With Character Detail Low 1,084 draws and 17.1 ms |
| The scene is walked once a frame when the reflection has just walked it | `draw` in `src/render/view.ts` | Script on a street of the mile: 5.7 ms to 5.1. With the crowd's draws it was 8.5 ms the day before |
| Landmarks from 350 m on are three draws each, and nearer ones leave out what's neither in view nor mirrored | `src/landmarks/far.ts`, `look` in `standing.ts` | All sixteen from 700 m: 269 draws and 2.1 million triangles to 47 and 0.34. On five spots of the crossing, landmarks with their reflection: 124 to 289 draws to 76 to 173, 1.3 to 3.4 million triangles to 0.9 to 1.3, with the same picture |

**The default picture was main's picture until the pass above.** Alex allowed the push on 2 January on the condition that nothing looks different unless a faster setting is chosen. Checked at `027dce5` with 27 pictures by night and 27 by day, each 1600 by 900, from the same places in both builds (`?manual&seed=5`): by night one pixel differs, by day at most 37 in a picture and by at most 9 of 255, where main against itself differs in up to 7 pixels by 6. What it took:

- A far body at full weight is drawn in runs of parts in the file's order, with its hair between them in the hair's own shader. One draw for all of it changed a few dozen pixels a picture: hair in the shared shader is the same arithmetic in another order, and far away two layers a hair apart come to the same depth, where the later draw shows
- Pictures stay at their own size in the stacks. One of half the side lies four times in its layer and is read at half the scale, one of 384 pixels has a stack of its own. That brings the shader to 14 textures of the Mac's 16
- How open a corner is to the sky is divided in the shader, as a part drawn alone does it
- Lighter bodies and lighter shadows are Character Detail Low, and no longer the default

## What is left, by what it would give

1. **Lighter towers in the reflection.** Far people and props are left out of it since 2 January, and the towers are still drawn at the weight of the picture
2. **Softening that shrinks reflections and haze light before the picture.** It changes what the game does by default, so it waits for Alex
3. **A first start that picks the level from the name of the graphics chip.** Also a default, also waits
4. **Lamp lists sent once a frame** instead of with every draw, and whatever never moves left out of the walk through the scene: 2 to 3 ms of script. Nothing on the Mac, whose chip is the limit, but the 5090's crossing waits for the processor
5. **No reflection in dry rooms.** Looking up and from high above it's gone already
6. **Model data kept packed** as the files have it, 16 bits instead of 32
7. **Steady pacing on 120 Hz screens.** At 25 ms a frame the screen alternates between two and three refreshes
8. **Shaders built before things first appear.** The first seconds on a map have frames of 80 to 117 ms
