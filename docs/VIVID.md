# Vivid, what the particles are

Alex asked for it on 1 January 2027: a reason for the particles you leave when you fly, more powers made of them, powers that bring color to a gray city, and two plain ones to start with, a shotgun and a flame breath. On the same day Alex asked for more fantasy, and liked the name Hue and Cry.

## The idea

**Color is what people gave away.** In this city nobody keeps what is too much for them. The Registry takes it: a grief, a first summer, a name. The screens say so, "Keep every summer", "We remember it for you". People walk out lighter, and a little grayer, and so did the whole city.

**But nothing that was felt is gone.** It hangs in the air, and each petal is one moment of somebody's life. A telepath never handed anything in, so a telepath still sees it, and can pick it up.

Five things follow, and every power made of color keeps to them:

1. **Flying tears it loose.** You go up by holding on to nothing, and what you let go of trails behind you
2. **Giving it back is violent.** Nobody here is used to feeling anything. A whole summer at once knocks a guard off their feet
3. **What it lands on remembers.** Walls, streets and coats keep the color. Gray was never how the city looks, only what is missing
4. **It is always somebody's.** Whoever falls lies in their own color, and your hands take it on. Red is anger, violet is grief, and the next cast is theirs
5. **It wants to come back.** With enough of it in one place, what was remembered there begins to happen again. This is the door to everything fantastic below

The hue is what they gave away. The cry is how it sounds when it comes back: every burst is a choir, far too many voices to make out one.

## What is built

| Power | How | What it does |
|---|---|---|
| **Burst** | Basic: press the right hand. All: right hand of Vivid | A wide blast, 13 meters. Up close it throws everybody in front of you and takes helmets off, far off it only stains. It opens doors, and at the ground it lifts you |
| **Stream** | Basic: keep holding the right hand. All: left hand of Vivid | 11 meters, for as long as Focus lasts, about four seconds. It fills people with color, which you see climb up their coats. Somebody full runs over, and that fills whoever stands close by. A crowd goes off like a string of firecrackers |
| **Trails** | By themselves | Flying, leaps, slams, strikes and most other powers leave color where they happen |

**The cost** is Focus, the ring around the dot, like for everything in `docs/LUCID.md`.

**The setting** Color Trails goes from Off to High. Off leaves the city gray. They show in the Night look only, since the daylight looks have no pass for it.

## What could come next

In the order Claude would build them. Each makes the color do something that a fireball can't.

| Power | What you do | Why it's worth it |
|---|---|---|
| **True Colors** | Nothing new to press. Whoever steps into a color feels it: nobody crosses a red street without a fight, a violet one sits them down, in the teal of calm you go unseen | It turns painting into planning, and it's what a telepath does. Every power that is there gets better |
| **Wake the Signs** (the strange one) | Burst at a sign or a screen, and what is painted on it comes out: the neon carp swims down the street, the android's face leans out of her screen and looks for whoever you marked | The city is full of pictures already. Every sign becomes a summon that you have to fly to |
| **Portrait** | Hold, and whoever fell last stands there once more, made of petals. They do what they did best, until a bullet blows them apart | You choose who to knock out first by who you want beside you |
| **Somebody's Summer** | Fill one place until nothing is gray. The day somebody sold comes up through the asphalt: a tree, cicadas, evening sun. Whoever walks in forgets what they came for | The biggest picture of all of them, a garden in a night street |
| **Painted Door** | Color two walls the same. Walk into one and out of the other | The color already knows where it has been. Flying asks for a way down into places |
| **Everything You Let Go** | Once, when your Focus is full: all the color you left in the city rises and comes to your hands. The streets go gray behind it, and then it's one wave | It makes you want to paint the city, and then asks whether you'd spend it |

## Dropped, and why

| Idea | Why |
|---|---|
| The particles are code, or neurons | The first is The Matrix once more, the second is every game about minds |
| The particles are the city's dust and ash | Pretty, and then a power would only be wind |
| Pulling the color out of somebody until they come apart into petals | It is the best-known picture of Expedition 33. In this game the color comes back instead |
| Diving through your own color like water | Splatoon has it, and does it better |
| A meter of paint to refill | Focus is enough. One ring, one thing to watch |
| Burst as sparks of light | Light adds up to white. A thousand sparks close to your eyes were one glare with no color in it, and petals that cover each other stay pink and blue |

## Where it is

- Rules: `src/sim/vivid.ts`. `soak` on a person says how full they are, `powers.hue` whose color your hands have, `powers.flow` the hand that pours
- What flies: `src/render/vivid.ts`, with `petal` in `src/render/sparks.ts` for paint instead of light
- What stays: `src/render/stains.ts`. Each stain is a box that is laid over the finished picture by depth, so any surface can wear it. `src/render/night-air.ts` mixes it in
- Flying: `src/render/wake.ts`
- Sounds: `src/audio/vivid.ts`
