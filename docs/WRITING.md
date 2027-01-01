# Words on screen

Alex asked for this on 1 January 2027: tutorials and menus in a conventional tone, written and laid out the way shipped games do it. Every string a player reads follows this page. The research behind it is in `docs/RESEARCH.md`, Words on screen.

**The test:** would this line look at home in the menus of Avowed, Deus Ex or Cyberpunk 2077? If it reads like a poem, a riddle or a developer's note, rewrite it.

## Voice

- Speak to the player as "you", in the present tense, and start instructions with a verb
- Say what literally happens. "Return the bullets to the shooter", never "They go home"
- One idea per line. No metaphors, no jokes, no lore in instructions
- Refer to people by role: "the guard", "the bystander", "the target", then "they". Never "he", "her" or "this one"
- Use the word other games use: Resume, Restart, Settings, Invert Y-Axis, Camera Shake, Aim Assist, Objective

## Capitals and punctuation

| What | Style | Example |
|---|---|---|
| Menu rows, settings, their values, buttons, page titles | Title Case, no period | Flight Camera, Third Person |
| Names of powers, modes and the resource | Capitalized everywhere | Spike, Bullet Time, Decoy, Focus |
| Tutorial steps, prompts and messages | Sentence case, no period on one sentence | Hold [Space] to Leap |
| Descriptions under a menu | Full sentences with periods | Smooths jagged edges. |

A message of two sentences keeps the period between them and drops the last one: "Out of Focus. Stand on solid ground to recharge".

## Tutorial steps

A step has two lines, `say` and `why`, in `src/content/lessons.ts` and `demo.ts`.

- **`say`** is the instruction: the input, then the action. "Hold {jump} to Leap", "Aim at the guard and press {right}". Eight words is the aim, and a test stops it at 90 characters
- **`why`** is the result the player just saw, stated plainly: "The guard forgets you were here". Costs go here too
- Hold, press and tap mean three things: keep it down, push it once, push it briefly. Use the right one
- Teach one input per step. A step that needs two says them in the order they are pressed
- Never explain the fiction. The step says what to do, and the world shows why it matters

## Messages during play

- State what happened, then what to do about it, in that order: "Armor plate broken. Aim for the yellow areas"
- A refusal names its reason: "Out of range", "Blocked by helmet", "No target"
- No more than two short sentences. Most are shown once and never again, so they must stand alone

## Menus

- The title has Play, Tutorial, Power Showcase, Settings and Controls. The pause menu has Resume, Restart, Settings, Controls and Debug Menu. In the Windows program both end with Quit to Desktop
- Settings are in five tabs, in this order: Gameplay, Controls, Video, Audio, Accessibility. A new setting needs a `group` in `src/app/settings.ts`, or it shows only in the debug menu
- Levels are Off, On, Low, Medium and High. A level gets a name of its own only when those don't describe it, as in Third Person
- A setting's description is one sentence that says what changes on screen. Write none when the name says it all, as for Master Volume
- Back goes up one level. Esc or B on the top level resumes the game
- Every page shows the buttons that work it at its foot
- Numbers get a bar, choices get arrows, and a row that opens a page gets an arrow at its end

On a screen taller than 900 pixels the menus, prompts and tutorial text grow with it, and on one wider than 16:9 they keep to the middle 16:9 (`src/ui/fit.ts`). Check a new page at 1280 by 720 and at 3440 by 1440, which is Alex's screen: `WIDE=3440 HIGH=1440 node tools/menus.ts`.

## Names

| Say | Not |
|---|---|
| Power set | system, kit |
| Power | half |
| Emotion | feeling |
| Target | somebody, the one you picked |
| Select, then command | pick, then wish |
| Switch mode | turn the wheel |
| Stun | daze, break their thought |
| Link | tie, when explaining what Tie and Knot do |
| Illusion | thing that isn't there |
| Return to your body | go home |
| Encounter | who's here, situation |
| Debug Menu | page of tools |

The names of the powers themselves stay as they are. Renaming one is a design decision, and it goes in `docs/DECISIONS.md`.

## What stays out

These are the marks of a screen an LLM wrote. The first four come from published lists, and the last two are our own habit.

- Text that explains how the game was built, or reassures the player about something they never asked
- A description that repeats its label in other words
- Labels, badges and small headings that are there to look busy
- Emoji as icons, and dots or dashes as separators
- Riddles: a line the player has to decode before they can act on it
- Fiction in the interface. What people say and think in the world is written in `src/content/words.ts` and can be as strange as it likes. Menus and tutorials can't

## Checking

`node tools/menus.ts` takes a picture of every menu page and of a lesson, into `out/menus`. Read them as a player would, and add `xbox` to see the controller's buttons. `node tools/pad.ts` plays a round with a pretend controller, and needs a line for a new page or button.
