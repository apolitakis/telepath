# Controls

Alex, 2 January 2027: one key for each power, the gun far away on an arrow, Dash only on Shift, Crouch on Control, a middle click that casts whatever is selected, and Tab to select it. A controller keeps what it had, since this "wont really work that well for controller but we can figure that out later".

## Keyboard and mouse

| Key | Basic powers | All powers |
|---|---|---|
| Space | Leap, and Flight later | The same |
| Left mouse | Strike | Spike |
| Right mouse | Stop Bullets | Left hand |
| Middle mouse | Quick Cast: whatever is selected | The same |
| Tab, held | The wheel that selects it | The same with Lucid or Vivid, otherwise it switches power sets |
| Q | Bullet Time | Listen |
| E | Burst | Right hand |
| F | Stream | The same with Lucid or Vivid |
| C | Black Hole | The same with Lucid or Vivid |
| X | Ground Slam, also out of flight | The same |
| Z | Lift | The same with Lucid |
| 1, 2, 3 | **Free for the next powers** | What Borrow, Mirage and Suggest switch between |
| Shift | Sprint and Dash | |
| Control, Caps Lock | Crouch | |
| V | Interact | |
| R | Reload | |
| Up arrow | Gun, held to choose | |
| ` | Debug menu | |

B and holding View on a controller are kept for switching the camera. T, G, H, N, P, K, L, M and the brackets are as before. Show Minds has no key anymore and is in the debug menu.

## Crouching on Control

- **On Windows in a browser, Control and W close the tab,** and no page can prevent it. All other combinations are caught. So there Caps Lock crouches as well, and it's the key the game names. If somebody does hit Control and W, the browser asks before it closes
- **In the program** nothing listens to Control, since its menu is gone (`tools/desktop/main.mjs`), and the game names Control
- **On a Mac** the tab closes with Command, so Control is safe in any browser, and the game names it. One combination stays: Control and the up arrow shows all windows, which only happens to whoever draws a gun while crouching

## How it works

- `ACTIONS` in `src/ui/prompts.ts` has the key and the controller's button for everything, and every text on the screen reads it from there. `{pour}` in a sentence becomes the right picture
- `SHARED` lists the two that have a key of their own but share a button on a controller: Stream with Burst, Lift with Stop Bullets. `right` and `left` in `src/sim/input.ts` still do both, depending on what you hold and aim at
- `src/app/controls.ts` turns keys into buttons. `meant` is where E becomes `burst` and the right mouse button becomes `stop`
- `src/sim/known.ts` says which powers you have. `dark` is filled by the opening alone. Stream comes at level 1 and Black Hole at level 2, a handful of Keepsakes, and both are worked out from the Keepsakes, so nothing new is saved
- `src/app/casts.ts` lists the powers with keys and their colors, for the wheel, the picture on the page of controls, and the small keyboard that lights up when you learn something. Setting: Power Keys
- **A new power:** a button in `BUTTON`, a line in `ACTIONS`, a line in `CASTS`. Take its key out of `FREE`
- `node tools/keys.ts` plays with real keys and a real mouse and takes pictures, into `out/keys`
