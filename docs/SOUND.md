# Music and sound

Everything but the guns is synthesized in `src/audio`, which came from Virulent. The guns are recordings, see Guns below. Nobody has judged it by ear yet. Alex does that on a private page: https://claude.ai/artifact/Jw8WkVXR38HpMzho4C7Tc9. It plays the game's own code, so what it plays is what the game plays.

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
| `guns.ts` | The guns and what bullets hit, from recordings |
| `samples.ts` | Loads the recordings and picks a take, never the same one twice in a row |
| `walls.ts` | Which walls stand around a shot, and how they answer |
| `sfx.ts` | Everything else. Spike has three casts and three hits, and `TASTE` says which the game plays |

On Alex's page a click on an instrument plays it alone, and more clicks add others. It rests at some levels: alone it then plays as loud as at the nearest level that has it. Only that page pays for it, with `new Player(mixer, true)`.

Loudness can't show a wrong note: the lead once played an A for every note, and everything measured well. `tests/music.test.ts` holds every pitched instrument to its note, so add a new one to `pitched` there.

**Leads stay small.** The music plays behind a fight, so a tune keeps within a fifth, with at most 13 notes in eight bars, and sits well under the bass. Deep Survey, Nobody Home Upstairs, Curfew and Last Train Down have none at Fight and Losing. What makes those levels fuller is rhythm: `wire`, `chop`, `clang`, `ride`, `braam` and sequencers of odd lengths. A test holds the range.

**Everything that ends is let go.** A source that stops leaves its gains and filters connected, and the audio thread works them out until the browser happens to collect its garbage. That once broke up the sound after a minute. `note` in `release.ts` takes a sound apart when its last source ends, so: make every node through the mixer's `ctx`, inside the function of the sound, and give every source an end. A test checks each instrument and sound. `node tools/endure.ts` plays a loud fight for half a minute and fails if the sound can't keep up. In the game, Frame rate on Everything shows the nodes at work and the seconds lost.

`npm run sounds` renders it all to `out/sounds` with pictures and loudness. `-- jab curfew` renders only names with those words.

## Callers

`src/audio/calls.ts` makes the sound of a line that opens, and the music and the street step back while somebody talks. It can also play recorded lines through the telephone, radio or loudspeaker of each caller, but there are none yet, see Voices, later in `docs/STORY.md`. With recordings, `npm run sounds -- call-` renders each caller with effects and dry.

## Trains

`src/audio/rails.ts` makes the two nearest trains of the Loop Line out of oscillators and noise: wheels over the joints in the rails, a motor whose pitch climbs in steps, a cry in tight corners, air in the doors and a chime. Each station has a melody of its own for when a train leaves, as in Tokyo, where every platform has one. Nobody has listened yet.

## Streets

`src/audio/streets.ts` makes the six nearest cars on the road: air under them, wind with their speed, a motor that sings as it pulls away or brakes, and a horn if you stand in the way. While people may cross, a bird calls from the two masts next to you by turns, as in Japan, and twice as fast when time runs out. `npm run sounds -- street-` renders a corner through one turn of the lights and a walk in the road.

## Keepsakes

`src/audio/finds.ts`. Each kind is heard within 24 meters, the three nearest at once: a music box plays a tune, a glove is a speed bag in triplets, a kite is paper in the wind, a watch ticks and a lantern is glass. Finding one answers in its own sound. A level adds three notes and a low swell, and a step change a chord that opens over the street. `npm run sounds -- keepsake arc shard` renders them. Nobody has listened yet.

## Walls

`src/audio/hoists.ts` makes window washers' cradles and glass elevators near you: a winch, rubber on wet glass, a hum that climbs with the speed, and two bells when the elevator stops. `npm run sounds -- wall`. The cabins of the ropeway are in there too: a hum on the cable, a clatter at every mast, and the bells as one comes in. `npm run sounds -- rope`

`src/audio/garden.ts` makes what one hears in the shrines: wind in the bamboo, water, and a cane that fills, tips and knocks on a stone every 14 seconds. `spoutAt` in `src/content/city/wishes.ts` says where the cane is, for the sound and for the picture. `npm run sounds -- garden`

## The evening chime

`src/audio/tune.ts` plays an own melody of five tones through the four nearest speakers on poles. Each is as late as sound needs from there, which makes the echo over the roofs that such speakers have. The music steps back meanwhile, since the two are in different keys. `npm run sounds -- tune`

## Guns

Shots, slides, bolts and cases are cut from real recordings, all free of conditions (CC0, see `docs/CREDITS.md`). A listening study found that people prefer recorded gunshots to synthesized ones ([paper](https://core.ac.uk/download/77040887.pdf)), and the old synthesized guns agreed with it. They live on in `src/listen/old-guns.ts`, for the listening page only.

**How a shot is built,** the way sound designers describe it ([Splice](https://splice.com/blog/design-weapon-sound-video-games/), [Violet Recording](https://violetrecording.com/how-to-design-weapon-sounds/), [Game Audio wiki](https://gameaudio.fandom.com/wiki/Gun_design_chatlog)): each layer has one job.

1. `crack`, the first 30 ms, without bass
2. The body: a close microphone, squeezed and distorted
3. `bloom`: a raw recording is a needle of 10 ms and then silence, so its first 28 ms are smeared into noise that dies slowly. Without it every gun is a kick drum
4. `thump`, 40 to 120 Hz, and only a little
5. `boom`, only for the revolver, the shotgun and the rifle, since Alex asked for a lower, boomier thump on 1 January: a slow swell at 36 to 46 Hz right behind the crack. It is added after the squeezing, which would flatten it, and has overtones, since a laptop plays nothing that low
6. In the game: the slide or bolt, brass on the ground, echoes, and the air of the place

**Echoes come from the real walls.** `around()` in `walls.ts` sends 16 feelers out from a shot. Each wall throws back the same gun through a far microphone, after the time sound needs, from its own side. A roof gives the sound of a room. Fast guns get fewer echoes, or they turn into mush.

**A guard's shot** fades from the close microphone to the middle one to the far one over distance. Slow time plays everything deeper and longer.

**A new gun:** add it to `SHOTS` and `HANDS` in `tools/bang/recipe.py`, bake, add it to `VOICES` and `LOADING` in `guns.ts` and to `FIRING` in `src/listen/firing.ts`. Until then it sounds like the pistol. A happening says which gun it was in `gun`, and `how` is how long a movement takes, in seconds.

**Baking** takes half a minute and needs numpy, scipy, soundfile and ffmpeg. It writes `public/sounds/*.flac` and `src/assets/gun-sounds.json`:

    git clone --filter=blob:none --no-checkout https://github.com/buddingmonkey/FreeFirearmsSFXLibrary lib   # then check out only the folders in recipe.py, all of it is 3.4 GB
    npm pack game-sound-effects@0.2.6                                                                       # then unpack it
    python3 tools/bang/bake.py lib package/public/sounds

With names of guns at the end, such as `revolver rifle`, it makes only their shots again and leaves the rest as it is. `src/listen/tries.flac` holds the big guns as they were and a deeper version, for the listening page. It goes once Alex has chosen.

The files are FLAC: every sample of a WAV at a third of its size, where MP3 adds a delay at the start. `npm run sounds -- gun-` renders every gun in a street, a plaza and a room. If the files don't load, every sound has a plain synthesized stand-in.

## Alex's notes

1. They are in the page's database (slug `913a269b-4242-4fda-a9c8-16c5a6a67b9e`), collection `notes`: `about` says the place in words, `song`, `bar` (from 0) and `level` say it exactly, and `build` is the commit that was playing
2. Change the sound and check it with `npm run sounds`
3. Write what was done into the note's `answer`, in one plain line. It shows under the note
4. `npm run listen` builds the page into `out/listen`. Publish `index.html` and `sounds/*.flac` over the same page, never a new one, and keep its declared `db` and `comments`

For a matter of taste, keep the old version beside the new one so that Alex can switch between them.
