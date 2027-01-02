# Speed

How fast the game draws, on which machines, and what to do about it. Alex, 1 January 2027, on a MacBook: "it does actually struggle to run the game a bit in browser". The rule on detail stays: nothing is taken out for speed, it becomes a setting.

## Measuring

`npm run build`, then `node tools/measure.ts`. It opens the built game in the Chrome that is installed, with the machine's own graphics card, and walks through every level of Graphics Quality at seven places on the crossing and three on the plaza, at the size of the screen it is on. Three minutes, and a window is open all that time. `node tools/measure.ts 2560x1440` measures as on another screen, `--level 4` one level, `--dist` another build.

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

Six levels on the Video tab, and Custom. What each sets is `PRESETS` in `src/app/settings.ts`, and an option it doesn't name is as the game starts. **A new option that costs frames gets an entry there.** High is the game as it starts, so nothing changed for anybody who doesn't choose. Measured on the M5 Pro on 2 January 2027 at `eeb60c3`, with the city of 25 square miles around the crossing, frames a second:

| Level | What it sets | Crossing | Plaza | Made for |
|---|---|---|---|---|
| Ultra | Everything High, drawn 1.5x larger than the screen | 8 to 12 | 10 to 13 | Desktop cards like the RTX 5080 and 5090 |
| High | As the game starts: every pixel of the screen, 4x MSAA | 18 to 28 | 27 to 30 | Desktop cards from about an RTX 4070 |
| Balanced | 1.5x pixels on a dense screen, the rest as High | 26 to 43 | 43 to 50 | M4 Max, M5 Max, RTX 5060 to 5070 laptops |
| Performance | 1.5x pixels, no MSAA, reflections, fog, props, buildings, interiors and landmarks Low, textures Medium, haze light at quarter size | 41 to 63 | 66 to 72 | M4 Pro, M5 Pro, RTX 4060 laptops |
| Low | 0.8x pixels, still reflections, textures Low, haze light at quarter size with half the steps, less traffic and damage | 107 to 178 | 197 to 230 | MacBook Air, built-in graphics of the last years |
| Lowest | Low without smoothing, least traffic and damage | 115 to 189 | 197 to 237 | Older laptops |

Only the M5 Pro and the 5090 have been measured. The other machines are scaled from published benchmarks and are guesses.

The day before, without the city around it, the slowest place of each level on the crossing was a tenth to a quarter faster.

**Texture Quality and Crowd Density gave no frames on this Mac.** Both on Low and set before the map loaded: 20.9 frames a second at the street corner against 20.3. It has 48 GB that the chip shares, so memory isn't what holds it. They are in the lower levels for machines with 8 or 16 GB, which nobody has measured.

**A Mac allows 16 textures in one shader,** and so do phones. Software drawing in the cloud allows more and doesn't notice. The landmark towers asked for 18 and weren't drawn on any Mac for a day. The check now counts them (`watchForProblems` in `tools/browser.ts`), and on a Mac it fails by itself when a shader doesn't link. On 2 January all three towers were seen on the M5 Pro at `743021b`, with 14 textures

The options that came with it:

- **MSAA** Off, 2x, 4x. It was always 4x
- **Reflections** Static or Real-Time. Static leaves out the second picture of the city, and wet ground mirrors the still picture of the surroundings that windows use
- **Volumetric Lighting** Low, Medium, High. High works the light in the haze and the shading in corners out at half the picture's size, as before. Medium at a quarter, Low at a quarter with half the steps

## What was made faster without a setting

| Change | Where | What it gave |
|---|---|---|
| A person's shadow is one draw, with a sixth of the triangles past 12 m, and nobody outside the sun's picture is drawn into it | `outlinesOf` in `src/render/real.ts`, `inSunPicture` in `light.ts` | Shadow pass at the street corner: 359 draws to 40 |
| A far person is one draw in the picture and the reflection, in three weights by distance | `wholesOf` and `ONE` in `src/render/real.ts` | A street of the mile: 1,889 draws to 961. On the M5 Pro 6% more frames at full size, 24% at a small picture |
| The scene is walked once a frame when the reflection has just walked it | `draw` in `src/render/view.ts` | Script on a street of the mile: 5.7 ms to 5.1. With the crowd's draws it was 8.5 ms the day before |

## What is left, by what it would give

1. **Lighter models in the reflection.** It draws everything at the weight of the picture, 7.6 to 11.3 million triangles, and wet ground blurs it. Needs lists of its own for props and towers, which today share one list with the picture, so each pass also draws what only the other one sees
2. **Softening that shrinks reflections and haze light before the picture.** It changes what the game does by default, so it waits for Alex
3. **A first start that picks the level from the name of the graphics chip.** Also a default, also waits
4. **Lamp lists sent once a frame** instead of with every draw, and whatever never moves left out of the walk through the scene: 2 to 3 ms of script. Nothing on the Mac, whose chip is the limit, but the 5090's crossing waits for the processor
5. **No reflection when no wet ground is in view:** looking up, dry rooms
6. **Model data kept packed** as the files have it, 16 bits instead of 32
7. **Steady pacing on 120 Hz screens.** At 25 ms a frame the screen alternates between two and three refreshes
8. **Shaders built before things first appear.** The first seconds on a map have frames of 80 to 117 ms
