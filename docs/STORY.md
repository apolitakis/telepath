# The story

Alex asked for it on 2 January 2027: remote voices, silhouettes in the corner, powers you can't explain, a shadowy government that comes when somebody sees you use them, and people who counsel you on hiding and growing. On the same day: running out of health looks like losing the connection to a simulation. This is the first version, one chapter that runs beside the sandbox. It reacts to what you do, and changes no rule, no wanted level and no growth.

## What you know

You woke up with powers. A woman called. She and two others help you, for reasons they don't give. They call you Twelve. The Office of Public Calm, 公安局, sends people in helmets after everybody like you. Its speakers stand on every corner.

## Who calls

| Who | What they are to you | What they don't say | Line |
|---|---|---|---|
| **Sunday**, 日曜 | Finds people like you and teaches them. Dry, warm, runs the line | How many there were, and how it ended | An old telephone on a wall |
| **Dispatch**, 指令 | Listens to the police band. Was the one who sent the cars | Sent eleven of them to people like you | Police radio with a squelch |
| **Hato**, 鳩 | Sees you from the roofs, loves every jump, talks too much | Says by accident what the others keep quiet | A mobile phone in the wind |
| **Withheld**, 非通知 | Calls when the others can't hear. Kind, and close | That it is you | No line at all. Two voices, and the first breath comes before it |
| **Public Calm**, 公安局 | The recording from the speakers. It is always satisfied | Whose voice it was | The horns in the street |

## Where it goes

**Chapter one, in the game.** You learn that no witness means no call, and that Keepsakes make you stronger. The callers let slip that there were others before you. Withheld asks who called first. The Registry keeps a memory in your name, and Sunday sends you to get it: that is the encounter Registry Break-In. The memory speaks. You called them, not they you. You sold what you knew so that nobody could take it from you, and Withheld is what you sold.

**After that, not written.** The line that drops when you are knocked out is the thread to pull. The same street at the same minute, and Nine, to whom it happened a lot. The city you run through is a memory that somebody keeps in a drawer, and the callers ring into it from outside. Twelve is the twelfth time it has been opened. Chapter one only hints at it, and no caller says simulation: they know a line, and that it drops. Alex may want something else here, so nothing in the game depends on it.

## How it works

- `src/content/story.ts` has the callers and every call: when it comes, after which others, how long it waits, whether it cuts in, and its lines. The list is in order of importance
- `src/app/story.ts` watches the world each tick and decides who speaks. It talks in your time, so Bullet Time doesn't slow a voice. Under a menu a line stops, and begins again after
- `src/ui/caller.ts` draws the face and the words. Each line has its own way of falling apart
- `src/audio/calls.ts` plays a dry recording through the telephone or radio of its character, and the music steps back
- What you heard is kept like the Keepsakes, in `telepath.story` and the page's database
- Nobody calls in lessons, demos, time trials or off the crossing. Settings: Story Calls, Voice Volume, Voice Effects, Subtitles

**To try it:** the debug menu has Story Call and Reset Story. `?call=vault` has somebody call at once. In a tool, `telepath.call('vault', 2)` lets two seconds of it pass without drawing the city.

## To add a call

No caller mentions how the city itself looks or changes as the player grows. That is for the player to notice.

Write it in `CALLS` at the place of its importance. `when` reads `Facts`, and what it can't say yet is one line in `facts()`. Give an everyday call `again` and at least two takes. Callers never name a button, never explain a rule that a prompt explains, and say a line in under five seconds where somebody may be shooting. Then record it, or it only shows as words.

## The portraits

`tools/story/portraits.py` lights five people from behind in Blender and writes `public/calls/*.webp`. They are bodies the game already has, with a bun, a headset, headphones and one of the city's pigeons. Withheld is the player's own body, which nobody is told.

## The voices

Record each line as `<id>.wav`, dry and mono, into one folder. `script()` in `src/content/story.ts` lists the ids, who speaks and how. Then `node tools/story/pack.ts <folder>` trims them, gives them one loudness and writes both files of the game. It names lines without a voice, which then play as words only.

**Now:** stand-ins from Kokoro-82M (Apache 2.0), rendered without a graphics card on 2 January 2027. Each voice is a mix of two of its styles. It can't act, so the directions in the script are for the next recording.
