# The game outside the browser

Alex, 1 January 2027: "can you explore what would need to happen to get an offline build running in a more capable engine? we can keep prototyping in the browser but I want to see what performance is like properly using a gpu". The 5090 is in Living-Room, a Windows PC.

## Step one: today's game as a program

`npm run build`, then `npm run desktop`. It packs `dist` with Electron into `out/desktop/Telepath` and a zip. Nothing in the game changes, and it opens no connection.

| File | What it does |
|---|---|
| `tools/desktop.ts` | Fetches Electron, compares its sum, packs |
| `tools/desktop/main.mjs` | The window, the files of the game, and `--bench` |
| `tools/desktop/plan.mjs` | What is measured, and the page with the results |
| `tools/desktop/bench.js` | Runs in the page: stands in each place, draws as fast as it can, and times it |

- **`Measure.cmd`** or F8 measures: eight places and a flight, three sizes, normal settings and everything up. About five minutes. Results go to `results` beside the program, as a page and as JSON
- **Processor, ms** is our script for one frame. **Card, ms** is what the graphics card needed for it. Whichever is larger holds the frame rate down. **Card busy** and **Watts** come from NVIDIA's own tool
- `npm run desktop -- linux-x64 --try` tries the whole way in the cloud with one tiny picture. Its numbers mean nothing
