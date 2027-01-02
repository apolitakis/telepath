# The food court over the mall

`foodstall1` and `foodback1` (noodles), `foodstall2` and `foodback2` (sweets), `foodtable1`, `foodtable2`, `traypoint`, `moleride`. Written in `tools/forge/court.py`.

## What they are
The upper floor of an old department store, where families eat after shopping. Counters are 3.00 m wide, and who sells stands 0.85 m in front of the kitchen wall. Tables are 0.86 m square, with four seats on arms of one pipe.

## What a real one has
- Food of wax behind glass, with a fork that hangs over the spaghetti and holds it up
- Lit boards with names and prices, orders on a rail, pagers in a rack with one missing
- A station where trays go back: bins by kind, tubs for bowls, water and glasses
- A ride for a coin beside it, and the lacquer gone where children hold on

## Mistakes to look for
- The glass is in `panes()`. Without it the food stands in the open
- `FOOT` in `src/content/district.ts` knows the tables with their seats as one box that light goes around
