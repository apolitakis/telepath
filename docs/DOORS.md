# Doors and elevators

Alex, 2 January: interactable doors wherever a player is meant to go inside, and elevators that take you straight there, so nobody has to ride in one. **A lit strip over a door means you can go in.** Nothing else in the city has one.

## What they do

- **Glass doors** open with Use, away from you, and shut after 7 seconds. People on foot open them too. One sees and shoots through them. Whoever flies or dashes into them at 9.5 m/s or more bursts them open, and never stops at one
- **Back doors** (`DISTRICT_DOORS`) are as before: solid, some locked. A lamp at the handle is red or green
- **Elevators** open as you walk up and look at them. Use takes you to the next floor up, and from the top back down, in no time. You stand with your back to the doors, which close behind you. It works in flight as well

## Add a door

A door is one line of numbers, and what blocks the way, what opens and how it is drawn all follow from it (`src/content/entrances.ts`).

| Where | File | What to write |
|---|---|---|
| A landmark | `src/content/mile/ways-in.ts` | A hole from left to right as seen from outside, in meters from the lot's middle: `[x0, z0, x1, z1, high]` |
| The crossing | `src/content/district-ways.ts` | A line with `southward` or `sideways` |
| Another map | Its own list of `Entrance` and `Lift` | `doorsOf` and `panesOf` for the rules, `new Entrances(doors, lifts, home)` in `src/render/entrances.ts` for the picture |

- Leaves are at most 1.2 m wide. A wider hole gets glass beside them, and one over 2.85 m high gets glass over them
- `turn` is the way a door looks, out to the street, in degrees from +z
- **Leave the hole open in the building's own file and bake.** Doors are built when the game starts, and stand in the light that is there already

## Add an elevator

A list of floors from the street up, each with a name for the prompt and one front or more. `x, y, z` is the middle of the sill on the wall. You come out at the first front of the next floor, 1.15 m before it, so there has to be room.

- On elevator doors that are part of the building: nothing more to write, or `proud` if those doors stand out of the wall by more than 3 cm. The car shows as soon as they open
- On a blank wall: `bare`, how far its frame stands out from the wall
- In the open, such as on a roof: `house`, how deep its shaft is

`tests/entrances.test.ts` opens every door from both sides and takes every elevator, and names whichever has something in its way.

## Traps

- After changes to a landmark, `node tools/landmarks/boxes.ts <id>`. Rooms that nobody can get into are filled solid in its boxes. Four lobbies were, because their boxes were older than the rule that lets a body through revolving doors
- Revolving doors (`drum`) show on the landmarks' own page and not in the game, where glass doors stand in their place
- White Sail's walls lean over its elevators, so its boxes are cut there (`free`)
