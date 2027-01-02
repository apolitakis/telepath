# Black Hole, and the meteors it becomes

Alex, 2 January 2027: "let's add a ranged power which is basically a fireball but it shows you conjuring a black hole / distorted space looking orb in your hand with sparks flying all around it; the upgraded version can channel meteors at a target instead of casting from you".

## How it plays

**R** on a keyboard and **Y** on a controller, with the Basic powers and with either half of Lucid. It takes the right hand, and no gun may be in it. While you fly it rests, like everything hands do.

1. **Press, and it gathers in your hand.** Hold and it grows, for half a second at level 10. A short press throws a small one
2. **Let go, and it flies** to what you look at, at 27 m/s and up to about 58 m. It tugs at whoever it passes, swallows bullets, and each of them makes it heavier. It catches kites
3. **Where it stops, it closes.** For 0.4 seconds it draws in people, bullets and loose things. Then all of that goes outward. It throws you too if you stand close, and doesn't hurt you
4. **From level 10 on, keep holding.** The hole leaves your hand and opens in the sky behind what you look at, up to 90 m away, low enough that you see it while you aim. Rocks fall through it until you let go or your Focus is gone. A ring on the ground shows where, and it follows your aim

Everybody who lives through it knows who it was. Sounds and craters count for witnesses and the wanted level, like those of a hard landing.

**Against a fireball:** the pull makes the spot between three people better than any one of them, and it is an answer to bullets. That is what to keep if the numbers change.

## Numbers that grow

Force and Focus raise it, see `docs/GROWTH.md`.

| In `STEPS` | What | Level 0 | 10 | 20 |
|---|---|---|---|---|
| `well` | How far it pulls, in meters | 3.4 | 4.8 | 9 |
| `conjure` | Until it is full, in ticks | 42 | 30 | 13 |
| `hail` | Between two meteors, in ticks | | 15 | 7 |

An orb costs a fifth of all Focus, a meteor about a seventeenth. With an empty ring it works weaker and costs health, like everything in `docs/HEALTH.md`.

## How it looks

`src/render/hole.ts` draws up to four holes at once, straight into the picture. For each pixel near one it follows the light as it bends around the middle, so the street behind it is pulled into a ring, and the glowing disk shows over the top and under the bottom at the same time. Then come the sparks that circle it. What is in the hand lies over the world and under the fingers.

- It looks at the finished picture, so the street that is bent is the real one, but what lies outside the screen can't be seen in it
- How much space bends follows Screen Distortion under Accessibility. Off leaves the black middle, the disk and the sparks
- It only draws inside the square around each hole, with up to 56 steps of light per pixel. What that costs on a real card isn't measured yet. Particle Density Low takes steps nearly twice as long
- The hole in the sky and the meteors are drawn larger the farther away they are. At their true size they were dots from 70 m. Where a meteor hits and how hard has nothing to do with it

The color is molten orange around black, `orb` in `src/content/inks.ts`. Its sparks are mixed by `drop()` like everybody's: four of five are orange, the rest other neons.

**Sparks out of a blast are streaks,** `STREAK` in `src/render/orb.ts`. They start at 36 m/s and are gone within half a second. With a longer life they slow down, turn into round dots and hang there, and that is the confetti Alex turned down. When you look at them in a tool, step two ticks or more at a time: single ticks leave effects standing still

## Where it is

| File | Holds |
|---|---|
| `src/sim/orb.ts` | The rules: hand, flight, pull, blast, sky, meteors |
| `src/render/orb.ts` | Hands, trails, rocks, smoke, and what each event throws out |
| `src/render/hole.ts` | The hole itself |
| `src/audio/orb.ts` | Its sounds, and the hum while it pulls |
| `tests/orb.test.ts` | What has to stay true |
