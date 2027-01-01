# Bodies that fall

Alex, 1 January 2027: "right now bodies all fall down with the same animation - do some research on techniques and libraries to do more realistic ragdoll physics for bodies moving around (e.g. if you telekinesis them)". This is what came of it.

## What others do

- **A limp doll is only the floor.** The games people remember use *active* ragdolls: simulated bodies whose joints have motors, and the motors pull toward a pose. Jedi: Fallen Order does it for every Force power. When the pose can't be reached, the motors let go, so people slump into walls ([Respawn's talk](https://www.gamedeveloper.com/design/leveraging-physical-animation-to-sell-force-powers), [eight tips](https://www.gamedeveloper.com/design/8-tips-for-animating-active-ragdolls))
- **What makes a doll look dead or silly** ([Erin Catto, GDC 2012](https://box2d.org/files/ErinCatto_Ragdolls_GDC2012.pdf)): joints without friction, wrong reach, every part equally heavy, round limbs that roll forever, and a start that forgets how fast the person was going
- **How to solve it:** small steps with soft constraints, as in Box2D v3 and Box3D, or positions first, as in [XPBD](https://matthias-research.github.io/pages/publications/PBDBodies.pdf)

## Which library

The same body with fourteen parts, in three scenes, each in its own solver. Gap is how far a joint came apart, sink how deep a limb went into the ground, both at worst. Time is for one body and one tick, in Node.

| | Collapse | Down the stairs | Thrown | Download |
|---|---|---|---|---|
| **Our own** (`src/sim/doll.ts`) | 7 mm, 17 mm, 0.8 ms | 11 mm, 20 mm, 0.6 ms | 12 mm, 5 mm, 0.4 ms | 20 KB |
| Jolt 1.1 | 20 mm, 27 mm, 0.3 ms | 16 mm, 26 mm, 0.2 ms | 23 mm, 36 mm, 0.2 ms | 3.2 MB |
| Box3D alpha | 34 mm, 11 mm, 0.1 ms | 52 mm, 12 mm, 0.1 ms | 156 mm, 12 mm, 0.1 ms | 0.5 to 1 MB |

- **Rapier** is out before the trial: in the browser its ball joints have motors and no limits, so an elbow bends both ways
- **cannon-es** has had no release since 2022
- **Our own, for now.** The poses are nearly those of Jolt, the joints hold tighter, and it stays inside the rules: one seed gives one fall, in every browser, without waiting for a file. Eight bodies in the air at once cost about 2.6 ms of the 16.7 ms a tick has, and whoever lies still costs nothing
- **When to change:** if dozens of bodies or piles of crates are wanted, Jolt does the same for a third of the time. In Unreal this is Chaos with Physical Animation, and only the numbers in `bodyParts()` and the moods in `limp.ts` are worth taking along

## How it works

| File | What it does |
|---|---|
| `src/sim/doll.ts` | Weight, joints, muscles, contacts. Knows nothing of people |
| `src/sim/limp.ts` | What the muscles try, who is out, getting up, being held, bullets |
| `src/render/drape.ts` | Puts the doll on the drawn bones, a tenth of a second from the last pose, and plays the way back up |

- **Muscles tell who is in there.** Flung: arms look for something to hold and legs run. Close to a wall or the ground: head in, arms up. Held: hands at the chest, kicks in bursts. On the ground: curled around what hurts. Out: legs, trunk and arms let go one after the other, in an order of their own, so no two fall alike
- **The hand takes what it points at:** chest, hips, a forearm or a shin. By the leg, they hang head down
- **The fallen can be lifted** and thrown, and hit others like anybody else. Guns fall out of open hands. Walking into a body moves it
- **Whoever wakes** gets up from where they lie, over the back or the belly, and only where there is room
- Drones still fall the old way

## To look at it

With the five powers of the start, strike somebody, shoot them or send their bullets back. Lifting and pushing need the setting Powers on All. `tests/limp.test.ts` holds the promises: joints hold, nothing sinks, everybody comes to rest, and the same seed falls the same way.
