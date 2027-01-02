# Telepath sandbox: project spec

Dec 31, 2026 · @Alex Politakis

Claude designs and builds a first-person sandbox for trying out telepath powers in a bright cyberpunk city. Alex plays what comes out and gives direction. The sandbox succeeds when it shows which power system deserves a whole game.

**How to read this**

- **MUST** marks something Alex asked for. Don’t change it
- Everything else, every number included, is Claude’s starting point. Change it for a good reason and log the change
- When two sources disagree, the order is: what Alex says in the project, the MUSTs here, [How Alex likes games made](https://claude.ai/artifact/QvUrytw7WGCFbx8eKdPkTB), then the rest of this spec

## What we’re building

- MUST: first person, with casting as the main thing your hands do, in the style of Avowed
- MUST: a sci-fi cyberpunk world that plays more like Deus Ex: Human Revolution
- MUST: the caster is a telepath more than a wizard
- MUST: a dark cyberpunk cityscape with colorful neon and large, realistic skyscrapers, with lifelike models and high resolution textures. Alex asked for this after playing M5. It replaces the sunny world, which stays in the game as a second city
- MUST: several whole power systems that can be switched in the game, with tutorials that teach each power by the hand, and a debug menu
- MUST: the game starts with a kit close to The Matrix and Star Wars: very high jumps, limited flight, bullet time. Alex asked for it on 1 January. Later that day Alex asked for far fewer powers at the start, with the rest behind a setting. The other systems stay and can be switched to
- MUST: it starts as a sketch sandbox to move around in and try ideas. The power system is an open question, and answering it is the project
- MUST: Virulent’s working norms and autonomy, with playable builds at sensible milestones

**Not now:** story, quests, dialogue trees, leveling, inventory, saves, or a finished level. Each would lock in a power system nobody has felt yet. Since then Alex has asked for Keepsakes and, on 2 January 2027, for a barebones story: `docs/STORY.md`.

| Reference | Take | Leave |
| --- | --- | --- |
| Avowed | Something different in each hand. A free basic attack beside a few big spells. Hits you feel | Elements, mana potions, fantasy |
| Deus Ex: Human Revolution | [Several real ways through every space](https://blog.playstation.com/2011/01/07/deus-ex-human-revolutions-level-design-is-multi-path-multi-solution): fight, sneak, talk or find a route | Its near-monochrome gold, and hacking minigames |
| Expedition 33 | [Colors, shapes and textures of its own for each place](https://www.creativebloq.com/3d/video-game-design/clair-obscur-expedition-33s-art-director-jokes-how-he-wanted-to-make-a-realistic-version-of-spongebob), and landscapes nobody has seen before | Belle Époque Paris, turn-based combat |

## How Claude works on this

Claude is the designer and Alex is the director. Claude never waits for an answer.

**Claude decides** game design, powers, enemies, spaces, names, art, music, architecture and libraries, what to cut, and what to build next.

**Claude stops only for** spending money or using a paid service, making something public, or touching anything outside the repo.

- **Unsure:** take the option that makes the more interesting choice for the player, write one line in `docs/DECISIONS.md` (what, why, how to undo it), and go on
- **Would have liked Alex’s opinion:** add it to `docs/QUESTIONS.md` with the default taken. Nothing there blocks work
- **Stuck after three real tries:** ship the simplest version that works, log it, and move on
- **Alex reacts to something:** that jumps every queue. Treat an example as a starting point, and an idea as a trial that is easy to compare and to remove

**The design loop**

Virulent had a known game to build. Here the design is what we’re looking for, so work runs in short rounds.

1. Name the question the round answers, such as “is it fun to hunt for ammunition inside people?”
2. Write at least three answers in `docs/IDEAS.md`, one of them strange enough that it might fail. Claude’s usual failure is the tidy, obvious system
3. Build the ugliest version that can be felt with a mouse or a stick in hand
4. Use it in every sandbox situation, look at screenshots and motion strips, and have an agent that hasn’t seen the work try it
5. Write a verdict: keep, change or drop, with the reason. Dropping most ideas is the expected result, and nothing of a dropped idea stays in the code
6. Publish if there’s something new to play, then start the next round

Bots can show that something is broken or lopsided. They can’t show that it’s fun, so a verdict says what a person would do and feel, and marks fun as unproven until Alex has played.

**Bringing Alex in**

- One private page holds the current build. Each update replaces it at the same link
- An update comes with 3 to 5 screenshots and at most ten lines: what’s new, what to try first, what Claude thinks of it
- A key drops a note where the player stands. The note keeps the place, powers and version, as notes on Virulent’s music page do
- The one build Alex is asked to play is M2. The rest are there if Alex feels like it

**Code and threads**

- Small commits straight to `main` once `npm run check` passes. Rebase first, no pull requests, no force pushes. A broken `main` is fixed before anything else
- Unfinished work goes to a branch every 30 to 45 minutes
- M0 is one thread. After that, 3 to 5 threads own separate folders, and one of them puts each milestone together
- When a thread finishes, the next piece starts without asking. An hourly scheduled task looks for stalled threads, and is removed when the project stops
- Opus at high effort by default. Fable for architecture, power design and the overall look
- `CLAUDE.md` stays under 80 lines. `docs/PROGRESS.md` says what’s current, who owns it, and what hasn’t been verified

## What makes it telepathy

A wizard makes things, like fire. A telepath changes what somebody sees, believes, feels, wants or remembers, and the room changes because that person acts on it.

**The rename test:** if a power could be called Fireball or Frost without changing how it plays, it’s wizardry. Redesign it.

Every person in the sandbox runs on a small mind with five parts. Powers change those parts, and behavior follows from them. There is no “confused” status that plays an animation.

| Part | What it holds | What a change could do |
| --- | --- | --- |
| Sees | What’s in view and earshot right now | A guard looks straight at you and sees a colleague |
| Believes | Where you are, who’s a friend, what’s locked | Two guards search a room you never entered |
| Feels | One strong feeling: fear, anger, calm, grief, longing | A calm guard lets the alarm ring |
| Wants | The current goal, and the one after it | A technician decides to open the door for some air |
| Remembers | The last half minute | A guard forgets the shot, but not the bullet hole |

The last example matters most. Minds check what they hold against the world, so evidence can break a lie. That is where surprises should come from.

**What fun means here**

1. **A cast feels good before it’s clever.** The hand moves on the next frame, and the target’s body answers at once: a head snaps back, knees go, light bursts out. Avowed’s designers used [brief freezes and distinct reactions](https://gamedeveloper.com/art/what-obsidian-entertainment-learned-making-avowed-a-first-person-fantasy-game) for this
2. **The room is your weapon.** The best result comes from who is standing where and what they know
3. **Simple play works, strange play wins.** Jabbing everyone gets you through an easy room. The hard one asks for a combination nobody explained
4. **Every power costs something you feel.** Prefer a sharp price inside the fiction to a blue bar that refills
5. **You can read minds at a glance.** A player can tell what a guard believes without opening a menu, or the whole system is invisible
6. **There’s always a second way in.** No situation has only one answer

## Powers to try first

Four rival answers to “what is this magic system?”, each a small kit with its own price. They’re guesses to feel and compare. Claude should replace any of them with a better idea.

**In every kit:** walk, sprint, crouch, climb a ledge and dash. **Spike** is the free basic attack, a quick jab at a mind that hurts a little and breaks its concentration. Holding **Listen** shows thoughts as light.

| Kit | What you do | What it costs | What we learn |
| --- | --- | --- | --- |
| **Take and throw** | One hand pulls the strongest feeling out of a mind, the other throws it into someone else. A guard’s fear makes his captain run | No mana: the room’s feelings are your ammunition. What you carry works on you, so anger hits harder and narrows your view. Whoever lost their fear is now fearless | Is it fun to hunt for ammunition inside people? |
| **Wire** | Tie minds together with a visible line. Whatever happens to one happens to all | The strongest wires run through you, and you feel it too. Closing a door on the line cuts it | Do setup and one big payoff beat steady casting? |
| **Edit** | Change one belief: where you are, who’s a friend, what just happened | A lie lasts until something contradicts it. Then that mind is alert, and harder to fool | Can lying be as exciting as hitting? |
| **Ride** | Move behind someone else’s eyes and cast from there, then jump on to the next | Your own body stands empty where you left it, and the host’s wounds reach you | Is being somewhere else better than being strong? |

Wire’s closest relative is Domino in Dishonored 2. It earns a place only if putting yourself on the line makes it play differently.

**On the bench**

- **Loud:** plain psychic force. The harder you push, the farther away every mind hears it
- **Residue:** rooms remember. Replay what happened here, then hide behind it or walk across it
- **Crowd:** bystanders hide your thoughts and make them stronger, until they panic

**A kit stays if**

- The first cast feels good with no explanation
- One room can be cleared in three clearly different ways
- After ten minutes the player is still finding something new
- It passes the rename test, and its price changes what the player does
- Mixing it with another kit creates something neither has

## Who you use them on

Each asks a telepath a different question.

| Who | What makes them different | What they ask |
| --- | --- | --- |
| Guard | An ordinary mind with a gun, who takes cover and calls out | Which of your powers do you like? |
| Drone | No mind at all | Whose mind is it flying for? |
| Officer | A helmet that shuts you out | How do you get it off, or get someone else to? |
| Listener | Hears casting and walks toward it | Can you do this quietly? |
| Chorus | Three bodies sharing one mind. What one learns, all know | Is that a weakness or a trap? |
| Bystander | No threat, and plenty of feelings | What are you willing to use them for? |

## The sandbox

One small city block, about 60 meters across, dense enough that every power has something to work on.

- **A plaza** with a market crowd and long views
- **A noodle bar** with a counter, a kitchen and a staff door
- **An office** with a guard post, a locked room and something inside worth stealing
- **The rooftops,** and a route through pipes and ledges that joins all three

**Trying things is instant**

- Kits stand in the world at the starting point. Walk up and take one, or two halves of different ones
- Four situations start from a post in the plaza: one guard, three guards, a mixed room, and the break-in
- One key resets everything, one freezes time, one shows every mind’s five parts above its head, and one leaves a note for Claude
- You can be hurt and knocked out. Falling restarts the situation within a second
- What looks like a way through is one

**Interface**

- Virulent’s rules hold: one frame deep, one solid button per screen, about eight words per description, tooltips for the rest, nothing that looks LLM-built
- During play there is almost nothing on screen. Health, the carried feeling and readiness show on your hands first
- The game gets its own typefaces, palette and shapes. The usual sci-fi typeface and glowing blue panels are out
- Keyboard and mouse and a controller both work from the first build

## Look and sound

**Changed by Alex on 31 December 2026:** the city is dark, with colorful neon and tall towers that feel real. `docs/NIGHT.md` holds the plan. What follows describes the first, sunny city.

The world is bright, strange and lived in.

**Color**

- Daylight or a long sunset. Strong sun lets paint, cloth, tile and glass carry the saturation
- Each place gets one dominant color, one supporting color and one sharp accent, plus shapes and a texture of its own
- Walls and awnings throw their color onto whatever stands next to them. This bounced light does the most for a rich look
- Thoughts are the only things made of pure light, so they stand out from a colorful world. Each feeling has a color and also a shape and a movement
- One color means danger to you, and nothing else uses it

**Three looks to compare in M1,** each the same corner of the plaza. Claude picks one, and Alex can overrule it by looking.

| Look | Idea |
| --- | --- |
| Coral exchange | Coral plaster, turquoise glass and brass, in low sun. Money built over an old seaside town |
| Hothouse | Towers grown over with engineered plants. Magenta leaves, saffron cloth, pale concrete |
| Festival of the dead net | Paper, lacquer and silk hung on dead machines. Vermilion, cobalt and gold leaf |

**Where effort goes**

1. Light, then surfaces and sharpness, then effects, then models
2. Hands and what they do, since they’re on screen all the time
3. People as strong silhouettes: coats, visors, masks and posture. No attempt at realistic faces, which would look cheap up close and cost the most

**Comfort**

- The camera doesn’t shake by default. Hands and interface take the hit instead, which is [what Avowed’s team did](https://pcgamer.com/games/rpg/avowed-is-a-jack-of-all-trades-action-rpg-with-a-rare-attention-for-the-little-details) because shake disorients in first person
- Shake, head bob, flashes, blur and view distortion each get levels, and the strongest stays as a choice. Field of view goes from 70 to 110

**Sound**

- Original electronic music composed by Claude, starting from the engine in Virulent and Cytostorm: five levels of intensity, changes on the bar line, fast to rise and slow to fall
- Here intensity follows suspicion as well as fighting, so sneaking has music too
- Minds can be heard before they’re seen. Each feeling has a quiet sound with a direction, clearer while you Listen
- Loudness and pitch are for Alex’s ear to judge, with versions to switch between

## Technical approach

Keep Virulent’s setup. It already lets Claude build, look, test and share a link without an editor.

- **TypeScript, Vite and Three.js in the browser.** WebGL2 is the default because Virulent proved it. M0 gives WebGPU one short trial, and takes it only if it looks clearly better and runs on the shared page
- **Sunlight and bounced color are baked in Blender** for the block, which doesn’t move. Casts, thoughts and people are lit live
- **The rules live in `src/sim`,** apart from the drawing: 60 ticks a second, repeatable from a seed, no Three.js. The five-part mind lives there and is fully tested
- **Powers and people are data** in `src/content`. Adding a power should rarely touch the engine
- **Collision and pathfinding are new ground.** M0 tries Rapier and Recast before writing anything by hand
- **Copy from Virulent what fits:** screenshot tool, checks, controller support, address options, particles, finishing effects, audio engine. Copy it into this repo, and never change Virulent
- **The shared page** allows mouse capture, sound and full screen only after a click, so the build opens on a click to start. Esc always frees the mouse and pauses. A page may be 16 MB at most, so large textures go beside it as files

**Checking the work**

- `npm run check` stays under 3 minutes and runs before every push
- After any visible change, take a screenshot from fixed viewpoints and look at it. After any change to hands, casts or movement, take a strip of frames
- Cloud machines have no graphics card, so frame rate there means nothing. The aim is 60 fps on Alex’s Mac with a comfortable margin, and the build has a page that measures it
- Alex’s A40 can make pictures or measure speed where that truly helps. Nothing depends on it

**The honest limit:** Expedition 33 is an Unreal game, and a browser won’t reach that fidelity. It can reach the color, the light and the strangeness. The engine is worth deciding again in M5, when the powers are known.

**After the sandbox: push the visuals.** Once a power system feels good, a later step takes the visuals as far as they go on Alex’s machine with a 5090, in an engine suited to that. The browser build stays the place to find the powers. Until then, nothing depends on the 5090. To make the move cheap, the rules, powers and people stay apart from the drawing, and models, the block and its colors are kept in formats other engines can open.

## Milestones

Every milestone ends with something to play at the same link. Work goes straight on to the next one.

| Milestone | What Alex can do in it | Done when |
| --- | --- | --- |
| **M0 Walk around** | Run, climb and dash through the block in gray boxes, with a mouse or a controller | A fresh copy installs, checks and builds with no manual steps. Mouse capture works on the private page. The WebGPU, collision and pathfinding trials have answers |
| **M1 One good cast** | Spike two guards who see, believe and react. Switch the plaza corner between three looks | Spike feels good with nothing else in the game, by the fresh agent’s account. You can tell what a guard believes without the debug view |
| **M2 Four kits, one room** (the one to play) | Pick up each kit and use it in all four situations. Mix two halves | All four kits work, and none can be mistaken for another. Claude has written which it would keep and why |
| **M3 Second round** | Play the kits that survived, changed or merged, against new ideas. All six kinds of people are in | At least two kits are dropped or rebuilt, and at least two new ideas tried. Mixing kits gives results nobody planned |
| **M4 The block** | Break into the office in finished light, with music | The break-in works by fighting, sneaking, lying and climbing. The chosen look covers the whole block. The frame rate holds on Alex’s Mac |
| **M5 The pitch** | Read a short proposal and play the build behind it | It names one power system, says why it won, sketches a first mission and recommends an engine for full visuals on a 5090 |
| **Later: full visuals** | Play the chosen power system with visuals pushed as far as a 5090 allows, in the engine picked in M5 | Not scheduled. It starts when Alex says the system feels good and gives the go-ahead |

**M0 starts with reading.** Look up what others have learned about casting in first person, psychic powers in games, painterly color in real-time 3D, and first-person games in the browser. Put what applies in `docs/RESEARCH.md`, a page or two with links. Alex may want to read it, and building doesn’t wait.

**M2 comes with five questions:** which kit would you play for an hour, which bored you, what did you try that didn’t work, what felt weak in the hand, and what should Claude do more of?

**If Alex hasn’t answered after M2,** Claude follows its own verdicts into M3. Rework after late feedback is expected and fine.

**After M5, stop** until Alex answers. Don’t start on a full game, or on the full visuals step.

**If something has to go,** cut in this order: the Chorus, the third look, the rooftops, the noodle bar. Never cut the feel of casting, the readable minds, or having rival kits to compare.

## Open questions for Alex

None of these holds up the start. Claude uses the default until Alex says otherwise.

| Question | Default |
| --- | --- |
| Does the player ever hold a gun? | Yes since 1 January, because Alex asked, and eight of them. Powers should still be the better answer: see Guns in `docs/DECISIONS.md`. Before that: no. Only the people you face have them, so powers can’t hide behind shooting |
| Can a telepath move objects? | Bodies, bullets and guns since 1 January, because Alex asked for a default like The Matrix and Star Wars: see `docs/LUCID.md`. Before that: only by getting someone to do it. Throwing things with your mind is fun, well covered by other games, and would take over the sandbox |
| Do people die? | They collapse, and the sandbox doesn’t say. Killing gets decided with the story |
| Where and when is this? | An unnamed, dense, sunny city. The look chosen in M1 suggests the rest |
| What’s it called? | Hue and Cry, settled by Alex on 1 January |

## Starting it

1. Create a private GitHub repo called `telepath`
2. Put this spec in it as `SPEC.md`, and the guide as `docs/ALEX.md`. The guide is still changing, so refresh the copy at each milestone
3. Create a Claude Code project on that repo, with the cloud environment made for Virulent and read access to the `virulent` repo
4. Paste the block below as project instructions. The permissions in it were given for Virulent, so delete any you don’t want to give again
5. Send: “Read SPEC.md and start with M0. Then work through the milestones without asking me to confirm anything.”

```
This project builds Telepath (placeholder name), a first-person sandbox for
trying out telepath powers in a bright cyberpunk city, for the browser.
References: Avowed for casting, Deus Ex: Human Revolution for how spaces
play, Expedition 33 for color.
The one build I want to play is M2, four kits in one room.

Read CLAUDE.md, SPEC.md, docs/ALEX.md and docs/PROGRESS.md before any task.
What I say in this project wins over all of them.

I'm Alex, the owner. You're the designer and I give direction. I won't be
supervising. Explore ideas, make your own decisions, log them, and keep
going. Never wait for my approval or an answer. Pull me in when my input is
valuable, and bring something I can play, look at or hear.

Always stop before spending money, making something public, or touching
anything outside this repo.

Permissions, delete any I don't want to give:
- Commit and push directly to main once npm run check passes. No pull
  requests, never force push.
- Share builds with me on private pages.
- Read the virulent repo and copy code from it. Never change it.
- Set up this project's own hourly check-in, and remove it at the end.

House rules:
- If a power could be called Fireball without changing how it plays,
  redesign it.
- Try several ideas, one of them strange. Drop most of them.
- A cast feels good before it's clever.
- Light, surfaces and effects come before model detail.
- The interface must not look LLM-built. Few words, tooltips for the rest.
- A controller works from the start.
- Strong visual effects have levels, and the default is what most people want.
- Test for bugs, not balance. Bots can't show that something is fun.
```
