# The opening

You wake on the floor of a flat that color has blown open, and the police are at the door. You find out that you can do things, and leave through the hole in the wall. Then somebody calls who knows your name. Alex's premise and the talk are in `docs/STORY.md`. This page is the place and the order of things.

It's the intro and the first tutorial in one. Nobody explains a power: a line says what to press at the moment you need it.

## What happens

| Beat | What you see | What it waits for |
|---|---|---|
| `dark` | Black, ears ringing, eyes that open twice and fall shut | 4.4 s, then any press gets you up |
| `look` | The room. What the blast threw still hangs in the air, and so do its sparks | 17 s, or 7 if you go to the hole or already use a power. Knocks at 4, 5.6 and 14.5 s, and Hale through the door |
| `breach` | The door flies in, and two guards walk in with their guns down | Your first Burst. It throws them, and everything that hung in the air goes off with it. Without one, 11 s |
| `fight` | They shoot now. Two on their feet at most, five in all | Bullet Time, then a Strike. Or nobody is left, or 26 s |
| `edge` | A marker at the hole, and then one across the avenue | You leave. Hale asks you not to, at the edge |
| `out` | The air over the crossing | Any ground below. The garden on the Registry is a full Leap away, the roof of the noodle bar and the street catch everybody else |
| `landed` | The name of the game | 8 s. Then it's the city as always, and Mako's first call comes by itself |

- **Anybody may leave at any time.** Who runs and jumps in the first second has escaped too, and hears only what comes after
- **Every power comes with full Focus** the moment it's asked for. A Burst takes most of what somebody has at the start, and Bullet Time would have ended before they noticed it
- **Nobody fails here.** `world.mercy` is on until you have landed, and the police of the city stay out of it. Once you're on the ground, the guards upstairs hold their fire and leave by the door. The guards in the street have never heard of you. Both used to shoot at whoever stood still for the first call
- It plays when Play is pressed for the first time in a browser. The button for Tutorial skips it, as does Skip Prologue in the pause menu. Prologue in the debug menu plays it again, and so does `?prologue`

## Where it is

The third floor of the tower northeast of the crossing, in its southwest corner, over the noodle bar's roof. It's there in the real city and stays: whoever flies back finds the door on the floor and all of it lying around.

| File | What is in it |
|---|---|
| `src/content/flat.ts` | Rooms, furniture that stops you, the shape of the hole, and where color hangs in the air |
| `tools/landmarks/towers/flat.ts` | The room itself, built like a landmark: `node tools/landmarks/build.ts flat`, then `node tools/landmarks/game.ts` |
| `src/content/opening.ts` | Where you wake, who comes, and what the prompts say |
| `src/app/opening.ts` | The beats above. `tests/opening.test.ts` plays them without a picture |
| `src/render/flat.ts` | What hangs in the air, the door, and the glass |
| `tools/landmarks/towers/elsewhere.ts` | The same rooms on another morning. `tools/landmarks/elsewhere.ts` takes the picture in all directions that the glass shows, `public/opening/elsewhere.webp` |

- **Its light is its own.** The tower's light is worked out on two grids, for the street and for the sky deck. The flat brings a third, filled from its own file when the map opens (`lend` in `src/render/light.ts`), and everything that moves in there takes it from that: people, hands and chunks
- **The tower leaves out the bays** that the hole goes through: `gaps` in `src/render/night-city.ts`. Leaving them out of the shape costs nothing. Asking every pixel of the tower whether it's in a hole would have cost the whole skyline
- **Its floor has ways of its own** for people to walk: `upstairs` of a `Place`
- **What hangs in the air needs no new files.** Chair, television, bowls and plant are the ones from the rooms behind windows
- **The glass shows the same flat, whole, on a sunny morning,** with green trees where the crossing is. It's a window and not a mirror: move, and you look into another corner of that room. That is the secret of the plot, and it hangs in the first room of the game. Nobody says a word about it, and the first Burst puts it out for good. Mako's big scene can come back to it
