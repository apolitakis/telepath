# Six counters for the mall's shops

`tilllamps`, `tillsweets`, `tillfish`, `tillhats`, `tillrecords`, `tilltv`. Written in `tools/forge/till.py`, on top of the train's and the mall's words.

## What they are
Shop counters 3.00 m wide and 0.70 deep with the top at 1.00, as in the small shops of an old shopping arcade. Who buys stands at -z, who sells at +z. Origin on the floor under the middle.

## What a real one has
- A top worn pale where elbows lie, a strip of metal along its edge, a dark foot set back so that shoes fit under it
- A tray for the money, because nobody hands it over directly. A bell, a register whose back shows the sum
- Open shelves on the seller's side: bags, folders, boxes, a bin full of paper
- The trade's own work lying on it, half done

## What each shop adds
| Counter | On it |
|---|---|
| Lamps | A board with sockets to try a bulb, a lamp in repair, a magnifier with a ring of light |
| Sweets | A scale with a dial of 600 grams, lollipops, glasses, cones of paper, a brass register |
| Fish | Tiles, a basin for scooping goldfish, four bags with a fish each, food in tubs |
| Hats | A hat on a block, foil on a roll to line it with, a kettle, pins, boxes, a mirror |
| Records | Two turntables with a mixer, a crate of singles, headphones on a tree, stickers |
| Televisions | A set with its back off and its valves glowing, a scope, a basket of remotes |

## Mistakes to look for
- An outline that runs clockwise makes `extrude` face inward: black holes in `tools/forge/peek.py`
- The bags and the water are in `panes()`, because the painted part knows no glass
