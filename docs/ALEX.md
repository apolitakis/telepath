# How Alex likes games made

Dec 31, 2026 · @Alex Politakis

Give this guide to Claude at the start of a new game. It collects what Alex asked for while building Virulent, a browser roguelike, up to 31 December 2026.

- **Words in quotation marks** are Alex’s own
- **Rules without quotation marks** put Alex’s messages, or the requirements in the Virulent spec and project instructions, in Claude’s wording
- **Lines that start with “Inferred”** are Claude’s reading of how Alex reacts. Drop them as soon as Alex says otherwise

Whatever Alex says in the new project wins over this page. The last section is a block to paste into a new project’s instructions.

## Detail, the standing rule for Telepath

Alex, 1 January 2027: “commit as a general matter of design principle that when in doubt, add more detail / fidelity until I tell you otherwise. if you're nervous about performance, make a visual element a setting that can be turned down later rather than skipping the addition of more detail / effects”

- Between a plain version and a richer one, build the richer one
- A cost in frame rate is a reason for a setting, never a reason to leave something out. The richer level is the default
- It holds for models, textures, light, smoke, particles and sound. Words on screen stay few, which is another rule

## The short version

1. **Decide and keep going.** Bring Alex in where their input is valuable or blocking, with something to play, look at or hear
2. **Get a complete game running first,** then make it deep
3. **Make simple builds work and strange builds win.** Depth comes from trade-offs, not from more things to manage
4. **Spend on light and effects before models.** Aim for a premium, high-resolution feel
5. **Put loot and events in the world.** The player walks up to them, and no screen ambushes anyone
6. **Write very little on screen,** and let tooltips explain the rest
7. **Support a controller from the start**
8. **Offer levels for strong visual effects.** The default is what most people would want
9. **Test for bugs while the design still moves.** Balance comes later

## Working together

Alex sets direction, then expects work to carry on without supervision.

**Decisions**

- Make the call, write one line in a decisions log (what, why, how to undo it), and continue
- Put questions in a file with the default you took. A question never blocks work
- Always stop before spending money, making something public, or touching anything outside the repo
- Split work that can run side by side into parallel threads, and start the next piece without asking

**When to bring Alex in**

- “just let me know where my input is actually valuable or blocking. when it does make sense to look at scenes and react I trust you to pull me in”
- Name one build as the one to play. For Virulent that was the first complete run
- Bring something to react to: a playable page, a music player, or menu screenshots. Alex plays the builds, and asked for the other two
- For matters of taste, Alex’s suggestion was to share screenshots and drive “toward a style bible we agree on together”

**Starting something new**

- Look up what others have learned first, since “a lot of folks have already invested time in solving this problem”. Apply it as “step 0”, then have Alex review the result
- Reuse what worked in Alex’s earlier games. The interface rules came from Hard Water, and the music engine from Cytostorm
- Explain techniques in plain words. On graphics, Alex is “really not that literate on modern techniques”
- Alex has a workstation with an A40 graphics card for local work, but doesn’t “want to force fit that into the development process”

**Reading Alex’s messages**

- An example is a starting point: “this is maybe not the most creative example think of something better”
- An idea can be a trial: “im not sure that this will look cool but can you try to mock up a version”. Build it so that it’s easy to compare and to remove
- Inferred: a plain remark about something odd is a request to fix it, along with every other place that has the same fault
- Inferred: Alex takes big ideas back when they don’t pay off. Redesign around the new direction, and don’t leave remains of the old one

## Game design and tuning

Depth should come from choices that interact, while the player has few things to manage.

**Builds and items**

- The obvious build works on easier difficulties and struggles on the hardest
- The ceiling comes from sharp trade-offs, counterintuitive synergies, neglected stats made valuable, and characters who want very different things
- Study a reference game seriously before designing. Take its principles, never its stats, names or effects. For items the reference was Brotato
- Watch for Claude’s usual failure, which is tidy systems where poison items go with poison items and the best build is obvious

**Complexity**

- Extra things to manage must earn their place. Alex dropped parties of heroes because they added “more complexity to manage your party for no real gain”
- The replacement was to “escalate the complexity of the individual pathogens”, so that one character grows deeper during a run
- Mechanics have to make sense in the theme. A virus and a bacterium teaming up “makes no sense”. Where accuracy and fun conflict, fun wins

**Runs and campaigns**

- For a roguelike, Alex prefers about “2 hours per run” and does “definitely” want it “to feel roguelike and permadeath”
- Several runs may add up to “a bigger sense of progress”, as long as the core campaign doesn’t “feel like it’s 8 hours”

**Space**

- A place that looks like an exit must be one: “dont depict a recess like this unless it goes somewhere”
- Include a minimap, “so stuff like dead ends are less unintuitive”

**Testing and balance**

- While weapons and structure still change, don’t get “too hung up on testing for campaign balance”. Test “from the perspective of finding bugs”
- Bots can show that something is broken or lopsided. They can’t show that it’s fun
- Virulent’s spec says why: Alex’s previous immune-system game was built autonomously, was tested for survival, and wasn’t fun

## Visuals

Light, sharpness and effects come first, and model detail second. Alex’s words: “the detail and quality of the models matters but less than the lighting and a feeling of high resolution / more premium visual effects on top of the models”.

**The look**

- Be ambitious early. Alex’s note on the first full build was that the visuals “can be way more ambitious”
- Use dramatic lighting and particles, with “projectiles and weapon effects” that “cast light more dramatically”
- Vary the interiors of rooms
- Avoid surfaces that “seem low poly and low resolution”, walls included. Simple geometry is fine if light and surface carry it
- Tunic is a good reference for “an art direction (not necessarily style)”
- Alex agreed with models that light passes through, and said they look “a lot better”

**Impact and options**

- Big moments should feel big. The shake “when a bunch of enemies pop is good and worth including”
- Give visual effects several levels. Keep the strong one “as a more extreme option”, and set the default to what most people want, which is less

* Inferred: Alex likes danger that shows in the world itself. One idea on trial is walls that pulse with the host’s heartbeat, so that “you feel the whole structure you’re in pulsing more aggressively and dangerously”

**Speed**

- Push hard: “you can push much harder on performance before it becomes a problem and we can always add quality settings as needed”
- A stutter in a big moment is still a bug to fix, and the effect stays. Alex reported lag when crowds exploded
- Alex’s 120 fps readings come from “a pretty capable mac”, so they don’t speak for slower machines

**Making models**

- Claude sets up and runs the pipeline
- Alex thinks “image gen -> iteration in blender is worth exploring”, and welcomes open-ended trials of “a bunch of different techniques”
- Paid art tools need a yes for each one

## Music and sound

Music is original, composed by Claude, and follows the action. Alex called Virulent’s “very good” and had “very few notes”, so its approach is a good starting point.

**What worked**

- One track per area with five levels of intensity, from calm to crisis. Each level adds layers
- Level changes land on the next bar. Intensity rises fast and falls slowly
- A swell builds when a wave of enemies arrives, and lands on the downbeat
- Everything is synthesized in code, so there are no samples to license
- Sound effects are short and dry, and sit slightly under the music

**What Alex corrected**

- A “weird metal on metal line” sounded “out of place”. The suspects were an alarm and a clashing cymbal at the top level, and removing both fixed it
- Heart monitor beeps had to come in “tastefully and subtly”, but the first version was “not audible at current volume”
- The beeps changed pitch between tunes, “which I dont think quite makes sense”. The next version was “too high”
- Inferred: a sound borrowed from real life should behave like the real thing, so a monitor keeps one pitch
- Inferred: measurements don’t settle loudness or pitch. Let Alex choose by ear

**How to get notes**

- Build a private page that plays every track and level with the game’s own engine, and let Alex write notes on it
- Put switches or loudness steps on the page, so that versions can be compared while the music plays

## Interface, controls and text

The interface must not look LLM-built, and the world should do as much of its work as possible.

**In the world**

- Show choices and most drops “as a rarity-colored drop on the ground like diablo loot rather than just flashing this screen up”
- Turn each event into a thing in the room that the player walks up to, “not ambushing you as soon as you walk into the room”. Alex wants it depicted “in an interesting visual way”

**On the screen**

- Wherever a choice changes stats, a “brotato-style stat viewer on the right hand side” is “required”, with a tooltip on each stat
- Give a tooltip to anything that “wont be intuitive to players”, and underline game terms inside descriptions so that they explain themselves

**House rules from Hard Water**

- Never put a framed box inside another. Separate rows with a thin line, and keep corners square
- Have one solid button per screen, and one highlight color with one meaning
- Write descriptions of about eight words that say what a player needs to know to choose. Write none where the label already says it
- Put formulas and edge cases in the hover text
- Carry over these principles, but give each game its own typefaces, palette and shapes

**Signs of an LLM-built screen** (Claude’s checklist)

- Rounded cards in a grid, or pills around ordinary words
- Purple gradients, frosted glass, or glow on everything
- Emoji as icons, or default web typefaces
- A subtitle under every heading

**Controls**

- Support a controller “out of the box”, from the title to the end of a run. Keyboard only won’t “feel right”
- One press moves the selection once. Alex caught a screen that needed several

**Text**

- Alex found “a lot of way too verbose phrases and ux guidance” in a playtest
- The full text rules are still being agreed. Claude’s first pass is `docs/WRITING.md` in the Virulent repo, and Alex hasn’t reviewed it yet

## Tweets Alex shared as inspiration

**[Meng To’s Bloodborne-like action game](https://x.com/MengTo/status/2136478194568188283)**

- **Why Alex sent it:** as an example of the “really impressive things” people have achieved with Opus 5.6 visually. Alex wanted to know “what other stuff they’re giving to 5.6 to help”
- **What the tweet credits,** according to Virulent’s art guide: Seedream 5.0 Pro for concept pictures, Muse Video 2 for movement to copy, and Tripo3D for models
- **What Virulent does in the same way:** work toward a target picture, fix one cause at a time, compare before and after, and let a fresh agent judge
- **Related tools Claude found:** [Meng To’s published skills](https://github.com/MengTo/Skills) and [dream-loop](https://github.com/achimala/dream-loop), a similar loop by someone else

## What belongs to Virulent only

Don’t carry these over unless the new game calls for them.

| Area | Virulent’s choice |
| --- | --- |
| Theme | Pathogens inside a human host, with real immune cells as enemies |
| Structure | One hero who evolves, over 6, 8 or 10 floors, with a mini boss halfway and a big boss at the end |
| Gear | 3 weapons, 3 organelles, unlimited mutations |
| Look | Bright, saturated colors, and simple models so that hundreds of enemies fit on screen |
| Music | Techno and electronic, with a heart monitor in the two highest levels |
| Camera and combat | 3D isometric, with weapons that fire by themselves as in Brotato |

Still undecided in Virulent on 31 December 2026: the text rules, walls that pulse with the host’s heartbeat, and the shape of the campaign.

## Block to paste into a new project

Fill in the brackets. The permissions were given for Virulent only, so keep just the ones you want to give again.

```
This project builds [game], a [genre] about [theme], for [platform].
Reference games: [name, and what to take from each].
A full run or session takes about [length].
The one build I want to play is [milestone].

Read the guide "How Alex likes games made" before any task: [link or file].
What I say in this project wins over the guide.

I'm Alex, the owner, and I won't be supervising. Make your own decisions, log
them, and keep going. Pull me in when my input is valuable or blocking, and
bring something I can play, look at or hear.

Always stop before spending money, making something public, or touching
anything outside this repo.

Permissions, delete any I don't want to give:
- Commit and push directly to main once the checks pass. No pull requests,
  never force push.
- Share builds with me on private pages.

House rules:
- Get a complete rough game running first, then make it deep.
- Simple builds work on easier difficulties and struggle on the hardest. The
  ceiling comes from trade-offs and characters who want different things.
- Light, sharpness and effects come before model detail.
- Loot and events are things in the world that the player walks up to.
- The interface must not look LLM-built. Few words, tooltips for the rest.
- A controller works from the start.
- Strong visual effects have levels, and the default is what most people want.
- While the design still moves, test for bugs, not balance.
```
