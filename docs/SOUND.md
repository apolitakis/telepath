# Music and sound

Everything is synthesized in `src/audio`, which came from Virulent. Nobody has judged it by ear yet. Alex does that on a private page: https://claude.ai/artifact/Jw8WkVXR38HpMzho4C7Tc9. It plays the game's own code, so what it plays is what the game plays.

## Using it

    const sound = new Sound(settings);              // reads volume and music, 0 to 10, as they change
    sound.wake();                                   // from a click or key
    sound.update({ dt, tension, ears, minds, listening, inside, wings });  // every frame, also while paused
    sound.happen(world.happened);
    sound.skip(1);                                  // the next track, -1 for the one before. Also sound.choose(id)
    sound.track                                     // { id, title, mood } of what plays now

- **Tension** 0 nobody suspects anything, 1 somebody does, 2 they are looking for you, 3 a fight, 4 you are losing. The music follows on the next bar line, at once going up and one level at a time coming down
- **Tracks** play twice through and hand over on a bar line, but never in the middle of a fight. So compare `sound.track.id` to know when to show a title
- **A new sound:** write it in `sfx.ts` and add its name to `SOUNDS`. A happening whose `what` is that name plays it, from its place. Names without a sound stay silent. See below for one that should come from the middle
- **Whose sound it is:** things in `OWN` come from the middle when `who` is 0, and things in `HANDS` always do
- **A feeling on the move:** `take`, `throw` and `soak` also read `feeling` from the happening, and sound like it
- **Behind somebody's eyes:** `inside: true` dulls the world a little. Pass the host's ears
- **Drones:** `wings` lists `{ id, x, y, z, dive }` for each one in the air, `dive` 0 to 1. Leave them out while paused
- **A Listener's hand:** `hush` with `who` 0 quiets everything for about 4 seconds by itself
- **An aim** lasts `AIM` seconds in `sfx.ts`, and the shot belongs at its end
- **Everything with a pitch** keeps to D, A, C and F, which every track's key has. Tracks may sit in D, G or A minor, so a mind or a cast never clashes with the music

## Where things are

| File in `src/audio` | Holds |
|---|---|
| `songs/*.ts` | The ten tracks, in the order of `songs/index.ts`. Each lists its instruments, what they play, and how loud at each level |
| `song.ts` | What a song is made of, and how it becomes notes |
| `instruments.ts`, `synth.ts` | The synthesizers and drum machines, with an echo in time with the track |
| `player.ts`, `heat.ts` | Bar lines, and which level tension calls for |
| `feelings.ts`, `minds.ts` | The five feelings, and who is heard from where |
| `wings.ts` | The paper flutter of a drone, for as long as it flies |
| `sfx.ts` | Everything else. Spike has three casts and three hits, and `TASTE` says which the game plays |

On Alex's page a click on an instrument plays it alone, and more clicks add others. It rests at some levels: alone it then plays as loud as at the nearest level that has it. Only that page pays for it, with `new Player(mixer, true)`.

Loudness can't show a wrong note: the lead once played an A for every note, and everything measured well. `tests/music.test.ts` holds every pitched instrument to its note, so add a new one to `pitched` there.

**Leads stay small.** The music plays behind a fight, so a tune keeps within a fifth, with at most 13 notes in eight bars, and sits well under the bass. Deep Survey, Nobody Home Upstairs, Curfew and Last Train Down have none at Fight and Losing. What makes those levels fuller is rhythm: `wire`, `chop`, `clang`, `ride`, `braam` and sequencers of odd lengths. A test holds the range.

**Everything that ends is let go.** A source that stops leaves its gains and filters connected, and the audio thread works them out until the browser happens to collect its garbage. That once broke up the sound after a minute. `note` in `release.ts` takes a sound apart when its last source ends, so: make every node through the mixer's `ctx`, inside the function of the sound, and give every source an end. A test checks each instrument and sound. `node tools/endure.ts` plays a loud fight for half a minute and fails if the sound can't keep up. In the game, Frame rate on Everything shows the nodes at work and the seconds lost.

`npm run sounds` renders it all to `out/sounds` with pictures and loudness. `-- jab curfew` renders only names with those words.

## Alex's notes

1. They are in the page's database (slug `913a269b-4242-4fda-a9c8-16c5a6a67b9e`), collection `notes`: `about` says the place in words, `song`, `bar` (from 0) and `level` say it exactly, and `build` is the commit that was playing
2. Change the sound and check it with `npm run sounds`
3. Write what was done into the note's `answer`, in one plain line. It shows under the note
4. `npm run listen` builds the page into `out/listen/index.html`. Publish it over the same page, never a new one, and keep its declared `db` and `comments`

For a matter of taste, keep the old version beside the new one so that Alex can switch between them.
