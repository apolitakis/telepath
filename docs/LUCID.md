# Lucid, the kit you start with

Alex asked for it on 1 January 2027: a default close to The Matrix and Star Wars, with very high jumps, limited flight and bullet time. Later that day Alex called flying a keeper and asked for far fewer powers at the start. The setting Powers decides:

- **Basic**, the default: Leap, Fly, Bullet Time, Stop Bullets with sending them back, Strike, and two from `docs/VIVID.md`: Burst and Stream
- **All**: everything below, Spike, mind reading, the stands, and the other six systems on `G`

**In the main city they start weaker and grow,** and Fly and Stop Bullets come halfway up: `docs/GROWTH.md`. With All, everything works from the start, only weaker until you find Keepsakes.

**Strike** exists only with Basic: the main button lunges at whoever you look at, up to nine meters off, from the ground, the air or out of flight, and the punch sends them flying.

**The idea:** the city is a thing everybody has agreed on. A telepath is the one who noticed. So you jump as high as you believe you can, and a bullet stops because you said so. Whoever sees it stops being sure of things, and that fear is what keeps this a telepath's kit.

**The cost:** one store for all of it, called Focus. It is the thin ring around the dot. It fills up while you stand on your feet, and a bullet that just misses you gives some back. Without any the powers still work, weaker, and your health pays: `docs/HEALTH.md`.

## What you can do with all of it

| Power | How | What makes it more than a trick |
|---|---|---|
| **Leap** | Hold Jump | About nine meters up. A tap is still a small hop |
| **Fly** | Jump again in the air | Limited: it drains Focus, and then you sink |
| **Hammer** | Crouch in the air | You come down, and everybody around you goes up. From higher up it reaches further. Any hard landing breaks the ground under you |
| **Wall run** | Run along a wall in the air | Jump kicks you off it, toward the next one |
| **Strike** | Dash into somebody | They fly, and they knock over whoever they hit |
| **Bullet time** | Hold Listen | Time crawls for them, and less for you. Bullets leave rings in the air, so you can see where not to stand. Listening always meant paying attention, and this is all of it |
| **Hold** | Hold the left hand | Lift a body by the part you point at, and carry it where you look. The fallen too. Let go, and it keeps the speed you gave it. It takes helmets and drones too |
| **No** | The same hand, when somebody shoots | Bullets stop in front of your palm and wait |
| **Send them back** | Right hand while they wait | Each one goes to whoever fired it |
| **Take the gun** | Tap the left hand | It lands in yours. With no gun to take, the person comes to you |
| **Push** | Right hand | People fly, doors burst. With nobody there you push the world, and it weighs more than you: at the ground it throws you up, at a wall it throws you back |
| **Awe** | By itself | Whoever sees you do any of this gets scared. Trained guards a little, others a lot. Scared people run, miss, and tell others |

## What could come next

In the order Claude would build them.

| Power | What it is | Why it waits |
|---|---|---|
| **Not yet** (the strange one) | You are shot, and wake up three seconds earlier. Everybody else has a feeling they have been here before, and looks at the place where you died | The best of the list. It needs the whole world to run backward, so it is a build of its own |
| **The one who jumps** | An enemy, not a power. Knock him out, and he wakes up in the nearest passerby. He can be anybody you can see | The only enemy so far that a free body can't outrun. It turns every crowd into a question, which is the telepath's half of the kit |
| **The phone rings** | Phones around the city ring when you look for them. Pick one up, and you step out of another | The crossing is big enough for it, and the phone booth already stands there. Flying may make it unnecessary |
| **A second ahead** | In bullet time, a pale outline of each person stands where they will be in a second | Cheap, and it makes bullet time something to think in, not only something to shoot in. It may be too much to look at |
| **There is no wall** | In bullet time, walk through a thin wall once, and it costs all of your Focus | Great to do and bad for every place we build: no door means anything anymore |
| **These aren't the ones** | A slow wave of the hand, and one person forgets to care about you for ten seconds | The most Star Wars of them all. Suggest and Borrow already do this better, so it belongs there, unless Lucid turns out too loud |
| **Crowd of you** | For a few seconds everybody sees five of you, and one is real | Mirage has most of it. It would be the second reason to fight in a crowd |

## Dropped, with the reason

| Idea | Why not |
|---|---|
| A blade that swings bullets away | It wants a melee game around it. Stopping them with an open hand says more about who you are |
| Lightning from the hands | Could be called Fireball and nothing would change. What Burst becomes goes from person to person instead: `docs/GROWTH.md` |
| Choking somebody in the air | The same as Hold, only crueler |
| Everybody who sees you freezes | Looks good once. Then nobody is left to play against |
| Pushing bullets aside without stopping them | Two ways to survive a shot were one too many, and the slower one is prettier |
| Slow time that runs by itself when you are about to be hit | It plays the best moment for you |
| Throwing cars and crates | You would stop looking at people. Alex may see this differently, so it is in `docs/QUESTIONS.md` |
| Green signs raining down the screen | The city has a look of its own. What is green is only what you break |

## Where it is in the code

Rules in `src/sim/lucid.ts` and `src/sim/flight.ts`, movement in `src/sim/player.ts`. Looks in `src/render/lucid.ts`, and the bent air in `src/render/finish.ts`. Sounds in `src/audio/lucid.ts`. `powers.basic` in the rules is the short set. The lesson and the scenes are in `src/content/lessons.ts` and `demo.ts`. Every number that decides how it feels is at the top of the two rule files.
