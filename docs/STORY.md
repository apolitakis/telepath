# The story

Alex's premise, 2 January 2027. It replaced the first version of the same day, in which people sold their memories.

## The world

Some people are born with **hue**: they can bend reality, and it throws colorful sparks. Nobody knows why. Whoever practices it is taken away and studied by the **Office of Public Calm**, 平穏庁. Whoever sees hue has to call them, by an old law called hue and cry, which is why strangers reach for a phone. A secret group of exiles, **Afterglow**, fights the Office and hides its own.

**The truth:** the sparks are light from other worlds, and hue is the ability to reach into them. Anybody could learn it.

## What happened to you

You were gifted, and you worked out the truth. You told Mako, your oldest friend, and wanted to tell everybody. If anybody can learn hue, nobody is special, and there is nothing left for a few people to own. Mako panicked and attacked you with it. Your apartment blew up, and you lay there nearly dead. Mako told Afterglow that you were.

You wake up without a memory and with hardly any power.

## Who calls

| Who | What they seem | What they are | The rule for their lines |
|---|---|---|---|
| **Mako**, 真 | Your oldest friend, who guides you | All of that, and the one who tried to kill you | Helps you well, and means half of it. Nearly everything Mako says is true in a second way. 真 means truth |
| **Hale**, 平穏庁 | The one who hunts you | Thinks that turning yourself in is best, and runs a decent house for it | **Hale never lies to you** |
| **Hato**, 鳩 | Somebody on the roofs with pigeons and everybody's number | Exactly that | Knows Keepsakes, time trials and everything you can see from above. Says what is strange about them without getting further |
| **Iris**, 虹彩 | Nobody, until the end of act one | Runs Afterglow, and taught you | Only a dropped call before that, as **Unknown** |

Nobody in act one says what the sparks are. Nobody mentions how the city itself looks or changes as you grow: that is for the player to notice.

## Act one

| | What happens | Calls | Built |
|---|---|---|---|
| 1 | You wake in the blown-up apartment. Two cups stand on the table. Public Calm is at the door, and Hale talks you into lying still. The door breaks, your first power happens, and you leap out through the hole in the wall | `hale-door` `hale-breach` `hale-sparks` `hale-edge` `hale-gone` | The words |
| 2 | The phone rings in the city. Mako finds out that you remember nothing, and is relieved | `hello` | Yes |
| 3 | You learn to hide, to stop a call, to find Keepsakes, to fly. Mako is a little too surprised each time you get back up. Hale says that somebody blew a hole in your home, and that Public Calm knocks | `hue` to `ten`, `hale-knock`, and the small talk | Yes |
| 4 | Somebody else reaches your phone for a moment. Mako wants you to promise to hang up on them | `unknown` | Yes |
| 5 | Mako says it was one of your own, and will take you there once you are strong enough | `plan` | Yes |
| 6 | Hato tells you of the Vault, the windowless tower in the Old Battery where people with hue are studied, and Mako wants you to stay out. A drawer holds what was swept up from your floor, and touching it gives back one sentence of that night. Whoever finds it early hears it early | `tower` `hall` `drawer` `dead-line` | Yes. Nobody guards the shaft yet |
| 7 | Mako asks you to a roof, alone. Iris gets through, too late. Mako tells you everything, and you fight | `meet` `warning` `reveal`, then `duel-…`, `beaten` and `after` | Yes, a first version |

**Act two** begins with Iris, and with what you knew. Not written.

## The fight

Mako asks you up once you have heard the plan and been in the Vault. A blue light then stands over the Floating Garden and its place is on the minimap. Iris gets through as you come near, Mako talks, and whoever hits first has heard enough.

- **Rules:** `src/sim/rival.ts`. Four moves, each with a warning. Get out of the way, or hit Mako in that moment and break it off. Everything costs Mako Focus, and without it they stand there and breathe for three seconds
- **Three worlds:** the hour you came, dawn, and the end of a day. Knocked out yourself, you are back on the roof in the world you had reached. Whoever flies away can come back to it
- **Words:** in the first world Mako calls out their own moves, out of habit. In the second they talk about that night. In the third the calls are lies
- **The course of it:** `src/app/duel.ts`. Nobody else calls, and the police stay out
- **Look and sound:** `src/render/rival.ts` and `src/audio/rival.ts`
- **To try it:** Mako Fight in the debug menu, or `?map=crossing&fight=1`, up to 3 for the later worlds. What you hear there doesn't count for your story. `node tools/duel.ts 6` has bots play it

## Mako's slips

They have to be fair: a player who hears them again after the reveal should groan.

- "You picked up." Mako rang to find out who would
- The relief when you remember nothing
- "You're up. You're... up." after every time you were knocked out
- "Faster than I'd like", "You couldn't do that before"
- The blue on your kitchen tiles, which only somebody who was there has seen
- "I told them you need rest. So don't expect any calls"
- "There's nothing in it for you", about the one place that holds a piece of that night
- "It was one of us. Somebody you trusted. I'll take you to them myself." Every word is true

Mako's advice in a chase is always good. A hint that kills the player would be found out at once, and would make prompts untrustworthy too.

## Being knocked out

The picture breaks up, and the screen says Connection Lost. You lost your grip on this world, and caught hold of the next one, in which you didn't die. That is the truth about hue, in plain sight from the first hour. Nobody understands it: Hato saw you fall and then didn't, and Hale has a page about your death that is blank now.

## How it works

- `src/content/story.ts` has the callers and every call: when it comes, after which others, how long it waits, whether it cuts in, and its lines. The list is in order of importance
- `src/app/story.ts` watches the world each tick and decides who speaks. It runs in your time, so Bullet Time doesn't slow a caller. Under a menu a line stops, and begins again after
- `src/ui/caller.ts` draws the face and the words. Each line has its own way of falling apart
- What you heard is kept like the Keepsakes, in `telepath.story` and the page's database
- Nobody calls in lessons, demos, time trials or off the crossing: `callable` in `src/app/main.ts`. Settings: Story Calls and Subtitles

**A moment that only the game knows,** such as a door that breaks, is a call with `when: CUED`, and `story.cue('hale-breach')` brings it. `story.onOver` tells when somebody has said everything.

**To try it:** the debug menu has Story Call and Reset Story. `?call=reveal` has somebody call at once. In a tool, `telepath.call('reveal', 2)` lets two seconds of it pass without drawing the city.

## To add a call

Write it in `CALLS` at the place of its importance. `when` reads `Facts`, and what it can't say yet is one line in `facts()`. Give an everyday call `again` and at least two takes. Callers never name a button and never explain a rule that a prompt explains. Keep a line under 100 characters, and much shorter where somebody may be shooting.

## The portraits

`tools/story/portraits.py` lights five people from behind in Blender and writes `public/calls/*.webp`. They are bodies the game already has, with a headset, a bun, headphones and one of the city's pigeons.

## Voices, later

Alex said on 2 January to only show the words for now. What is ready for when that changes:

- The third part of every line in the script says how it is meant
- `src/audio/calls.ts` plays dry recordings through the telephone, radio or loudspeaker of each caller. Now it only makes the sound of a line that opens
- `node tools/story/pack.ts <folder>` takes `<id>.wav` for each line, and writes `public/calls/calls.mp3` and the list in `src/assets/calls.json`. About 1.1 MB for 90 lines
- 380 samples for an older cast are on the A40, in `~/lab/telepath-voices`, with a README and `picks.json`. Nobody has listened to them. By measurement Qwen3-TTS follows a description best (Apache 2.0, 7 s a line). VoxCPM2 is faster, and its pitch jumps between takes. Kokoro, which Walk NYC uses, can't act. Before rendering everything, test that a designed voice stays the same person from line to line
