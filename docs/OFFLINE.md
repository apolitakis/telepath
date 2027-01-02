# The game outside the browser

Alex, 1 January 2027: "can you explore what would need to happen to get an offline build running in a more capable engine? we can keep prototyping in the browser but I want to see what performance is like properly using a gpu". The 5090 is in Living-Room, a Windows PC.

## Step one: today's game as a program

`npm run build`, then `npm run desktop`. It packs `dist` with Electron into `out/desktop/Telepath` and a zip. Nothing in the game changes, and it opens no connection: the browser inside can't look up any name (`host-rules`), since it asked Google for a spelling dictionary at every start until 2 January. `--log-net-log=<file>` shows what it tries.

| File | What it does |
|---|---|
| `tools/desktop.ts` | Fetches Electron, compares its sum, packs |
| `tools/desktop/main.mjs` | The window, the files of the game, and `--bench` |
| `tools/desktop/plan.mjs` | What is measured, and the page with the results |
| `tools/desktop/bench.js` | Runs in the page: stands in each place, draws as fast as it can, and times it |

- The window opens on the screen the mouse is on, and every pixel of it is used: Windows' own enlarging is off, since a 4K television set to 300% would otherwise get a picture of 2560 x 1440. It follows when a screen is plugged in or changes its resolution. Measuring takes that screen too
- Clips go into `clips` beside the program without a dialog, and `window.close()` ends the program, so a controller is enough
- **`Measure.cmd`** or F8 measures: ten places and a flight, its own screen and three sizes, Graphics Quality on High and on Ultra. Its own screen gets two things more: High at noon, and a fast flight from the square mile to Kagura, where the city is built on the way and **Slowest 1%** is the number to read. About fourteen minutes. Then it sets one option after another to something else at four slow streets and over the roofs, and ranks what each gives (`SWAPS` in `plan.mjs`). Results go to `results` beside the program, as a page and as JSON
- **Processor, ms** is our script for one frame, and **Card, ms** the time from the card's first to its last piece of work in it. When both are nearly equal, one waits for the other and neither number says which. The size of 480 x 270 does: what a frame costs there is the processor's and the driver's, since there is next to nothing to paint. **Card busy** and **Watts** come from NVIDIA's own tool
- `node tools/cost.ts "<address options>"` tells what a frame costs the processor without a graphics card, for comparing two commits on one machine. The crossing went from 17.9 to 9.0 ms in the cloud on 1 January 2027
- `npm run desktop -- linux-x64 --try` tries the whole way in the cloud with one tiny picture. Its numbers mean nothing
