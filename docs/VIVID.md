# Vivid, what the particles are

Alex asked for it on 1 January 2027: a reason for the particles you leave when you fly, more powers made of them, powers that bring color to a gray city, and two plain ones to start with, a shotgun and a flame breath. On the same day Alex asked for more fantasy, and liked the name Hue and Cry.

## The idea

**Color is what people gave away.** In this city nobody keeps what is too much for them. The Registry takes it: a grief, a first summer, a name. The screens say so, "Keep every summer", "We remember it for you". People walk out lighter, and a little grayer, and so did the whole city.

**But nothing that was felt is gone.** It hangs in the air, and each spark is one moment of somebody's life. A telepath never handed anything in, so a telepath still sees it, and can pick it up.

Five things follow, and every power made of color keeps to them:

1. **Flying tears it loose.** You go up by holding on to nothing, and what you let go of trails behind you
2. **Giving it back is violent.** Nobody here is used to feeling anything. A whole summer at once knocks a guard off their feet
3. **What it touches wakes up.** For a while things have their own colors back, and better light. Gray was never how the city looks, only what is missing
4. **It is always somebody's.** When somebody falls, your hands take on their color. Red is anger, violet is grief, and the next cast is theirs
5. **It wants to come back.** With enough of it in one place, what was remembered there begins to happen again. This is the door to everything fantastic below

The hue is what they gave away. The cry is how it sounds when it comes back: every burst is a choir, far too many voices to make out one.

## What is built

| Power | How | What it does |
|---|---|---|
| **Burst** | Basic: press the right hand. All: right hand of Vivid | A wide blast, 13 meters. Up close it throws everybody in front of you and takes helmets off, far off it only shakes them. It opens doors, and at the ground it lifts you |
| **Stream** | Basic: keep holding the right hand. All: left hand of Vivid | 11 meters, for as long as Focus lasts, about four seconds. It fills people with color, and you see them light up. Somebody full runs over, and that fills whoever stands close by. A crowd goes off like a string of firecrackers |
| **Chain Lightning** | What Burst becomes at level 10, see `docs/GROWTH.md` | From up to three people the burst hit, lightning runs to the next one near them and on, 5 to 14 times. It fills whoever it strikes with the feeling it carries |
| **Sparks and ink** | By themselves | Every power of every set throws out neon sparks where it happens, mostly in the color of the power, and a few strands of ink among them. How many: `SPARKS` in `src/render/vivid.ts` |
| **Restored color** | By itself | Where a power went off, things look as they would in a better city: their own colors, more light, less haze. It is a filter and never paint, has no edge, and goes after 24 to 40 seconds |

**The cost** is Focus, the ring around the dot, like for everything in `docs/LUCID.md`.

**The setting** Restored Color goes from Off to High. Off leaves the city gray. It shows in the Night look only, since the daylight looks have no pass for it. The sparks follow the setting for particles.

## The colors

On 2 January 2027 Alex wrote that the colors read as "birthday cake / sprinkles" and not as "neon vibrant ink drenched colors", and then asked for a lead color for each power: flying "more white / silver", the burst "more red", bullet time green. Claude picked the others. They are in `src/content/inks.ts`, and the bars on the powers page have them too.

| Power | Lead | Becomes | Lead |
|---|---|---|---|
| Leap | Magenta | Flight | Silver, with a magenta thread in it |
| Bullet Time | Green | Stop Bullets | Cyan |
| Burst | Red | Chain Lightning | Red, with a hot pink edge |
| Strike | Gold | | |
| Stream | Ultraviolet | | |
| Black Hole | Molten orange around a black middle | Meteor Shower | The same |
| Lift and throw | Magenta, as the other power that undoes weight | | |

**Blue stays free.** It is the color of Mako, who has the same powers, in the fight at the end of act one. For the mix, call `drop(hue)`, or give `sparks.burst()`, `ring()` and `stream()` a hue in place of a color. One strand or a splash of ink from anywhere, in any color: `sparks.ink.splash()` and `sparks.ink.strand()` with `inkOf(0x1f5bff)`

Powers that move a feeling keep the color of that feeling.

**Why it looked like sprinkles,** so that it doesn't come back:

- **Three hues in equal shares.** Alex, later that day: "a mix of color but with one dominant color that is what the attack reads as", such as "80% red and 20% random other colors". So four of five sparks have the lead, and the fifth is one of the other neons (`NEONS`), more often a neighbor of the lead. `drop()` in `src/render/ink.ts`
- **Pale hearts.** Every spark had white added in its middle. And the film curve turns any bright pure color pale: red to salmon, green to cream. So ink gives less light the wider the eyes are open (`level`), and each hue gets as much as it can take (`even`)
- **The street's haze lay over it,** since ink had no depth of its own, and made it pink in front of anything far away. Now it has one

**The sparks themselves stay as they were.** For half a day strands of ink had taken the place of most of them. Alex: "the spark effect is actually very cool and that's not what I want to change", and ink only as an accent. Ink Effects on the Video tab has Off, Low (the start) and High. Two more kinds of ink, threads of light and liquid drops, were tried and dropped

## What could come next

In the order Claude would build them. Each makes the color do something that a fireball can't.

| Power | What you do | Why it's worth it |
|---|---|---|
| **True Colors** | Nothing new to press. Where a power went off, its feeling hangs in the light: nobody crosses anger without a fight, grief sits them down, in calm you go unseen | It makes a place out of every cast, and it's what a telepath does. Every power that is there gets better |
| **Wake the Signs** (the strange one) | Burst at a sign or a screen, and what is painted on it comes out: the neon carp swims down the street, the android's face leans out of her screen and looks for whoever you marked | The city is full of pictures already. Every sign becomes a summon that you have to fly to |
| **Portrait** | Hold, and whoever fell last stands there once more, made of petals. They do what they did best, until a bullet blows them apart | You choose who to knock out first by who you want beside you |
| **Somebody's Summer** | Stream into one place until nothing is gray. The day somebody sold comes up through the asphalt: a tree, cicadas, evening sun. Whoever walks in forgets what they came for | The biggest picture of all of them, a garden in a night street |
| **The Way Back** | Burst two walls. Walk into one and out of the other | The color already knows where it has been. Flying asks for a way down into places |
| **Everything You Let Go** | Once, when your Focus is full: all the color you gave back to the city rises and comes to your hands. The streets go gray behind it, and then it's one wave | It makes you want to wake the city, and then asks whether you'd spend it |

## Dropped, and why

| Idea | Why |
|---|---|
| The particles are code, or neurons | The first is The Matrix once more, the second is every game about minds |
| The particles are the city's dust and ash | Pretty, and then a power would only be wind |
| Pulling the color out of somebody until they come apart into petals | It is the best-known picture of Expedition 33. In this game the color comes back instead |
| Paint that stays where a power went off | Built, and Alex didn't want it: it looked like Splatoon, too pastel, and it stayed. The explosion was good, the paint wasn't. Hence the filter |
| Petals | Went with the paint. They were pretty and soft, and Alex asked for vibrant neon |
| A meter of paint to refill | Focus is enough. One ring, one thing to watch |
| Three colors in every burst | It was meant to keep a color from being flat, and Alex saw birthday cake |
| Burst as plain sparks of light | Light adds up to white. A thousand of them close to your eyes were one glare with no color in it. Now each has a core that covers what is behind it, and only a faint glow adds |

## Where it is

- Rules: `src/sim/vivid.ts`. `soak` on a person says how full they are, `powers.hue` whose color your hands have, `powers.flow` the hand that pours
- What flies: strands in `src/render/ink.ts`, all else in `src/render/vivid.ts`, with `neon` in `src/render/sparks.ts` for sparks that keep their color
- What wakes up: `src/render/relit.ts` says how far the gray is gone at each pixel, and the last shader in `src/render/night-air.ts` grades the picture by it
- Flying: `src/render/wake.ts`
- Sounds: `src/audio/vivid.ts`
