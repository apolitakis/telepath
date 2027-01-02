# Health, and the end of it

Alex asked for this on 2 January 2027. All numbers are at the top of `src/sim/health.ts`, and `tests/health.test.ts` holds the promises below.

## What hurts

| What | Rule |
|---|---|
| Falling | Free from as high as two full leaps on top of each other: 9 meters at the start, 17 with the powers as first built, and more as Force grows. Every meter above costs 0.8, and no fall costs more than 60 of 100 |
| Diving, or landing with Crouch | Free from any height |
| Flying into things | Only the speed a wall takes from you counts, so a graze is free. Nothing below 15 m/s (`CRASH`), 37 at full speed, 70 at most. Whoever has grown faster isn't more fragile for it |
| Powers without Focus | See below |
| Time trials, God Mode, the rooftop, Manhattan | Nothing from falls, crashes or powers in a trial. God Mode and places with `strength: 'full'` cost no health at all. On the rooftop and in the demonstration you keep at least 30 |

Running into something in flight sets `player.blow`, a power without Focus adds to `player.owes`, and `stepHealth` turns both into health once a tick. Everything else calls `w.hurtPlayer`, with a cause for the last page.

## Resting

Stand still with no power running, and 1.25 seconds after the last scratch 30 health comes back each second. On the move it's 5 a second, after 4 seconds.

## Powers without Focus

Running out ends a power as before. Press again and it works, weaker, and your health pays what Focus can't: a full ring is worth 60. `spend` and `drain` in `src/sim/lucid.ts` do the sums, `weaker` in `src/sim/growth.ts` says what is left of each number, and `strains` on a leap, a flight, a stream or slow time remembers that it began that way. The ring around the dot turns red and shows health meanwhile.

## Going down

1. `goDown` makes a body of you (`w.fallen`), and it falls like anybody's: `docs/RAGDOLL.md`. `out` is told once
2. The view leaves your head and circles the body: `Behind.fall` in `src/app/behind.ts`
3. After a third of a second the picture and the sound begin to break up, in fits, each worse than the last. `broken` in `src/app/signal.ts` says how badly, `src/render/signal.ts` draws it, and `line` in `src/audio/mixer.ts` does it to everything you hear
4. At 2.8 seconds it cuts to black and silence, and half a second later the page Connection Lost says what it was. Reconnect starts again with all Keepsakes

The same break-up shows for a moment after a hard blow, and every three seconds below 25 health. It costs nothing while nothing is wrong. Screen Distortion set to Off turns it into a plain fade.

Changes in the picture go square by square, about ten a second, so that the screen as a whole never flashes.

To look at it: `node tools/play.ts "map=plaza" "health 0, film 200"`. `focus 0` empties the ring.
