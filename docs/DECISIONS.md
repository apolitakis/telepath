# Decisions

One line each: what was decided, why, and how to undo it. Newest first.

- **The gates of the shrine are red from the start,** 2027-01-02. The city's neon begins gray and wakes as you grow, but paint and paper lanterns aren't neon, and one red hill in a gray city is a place to go to. Undo `awake` at `gates` in `src/landmarks/landmarks.ts`
- **Guards in far houses come with you and go with you,** 2027-01-02. So a city of 28 square miles can have guarded houses without paying for anybody you can't see. A new shift replaces those you knocked out once you have been away. Undo `watches` at `CROSS` in `src/app/main.ts`
- **Union Central and the bathhouse are open to everybody,** 2027-01-02. No door, no guard and no goal. Quiet rooms make the loud streets louder, and a place without a purpose is where the next idea can go. Undo by closing `DOORS` in their files in `tools/landmarks/towers`
- **The opening is the tutorial,** 2027-01-02. It plays at the first press of Play instead of the offer to start the tutorial, and each power is asked for when the room needs it, with full Focus. The long tutorial stays on the title. Undo: take the line with `prologue()` out of `begin` in `src/app/main.ts`
- **The flat is a real place on the crossing,** 2027-01-02. Third floor of the tower northeast of it, so the first thing you see is the best view in the city, and you can fly back to it later. A map of its own would have needed a second loading bar right after the first
- **Nobody fails the opening,** 2027-01-02. You take hits but can't be knocked out until you have landed, and whoever jumps out at once has escaped too. Undo `mercy` in `src/app/opening.ts`
- **A ropeway runs over the roofs, 620 meters long,** 2027-01-02. Alex liked the train and asked for more real city things. Its 19 cabins never stop, so nobody waits for more than 13 seconds, and the door is a bar that one can jump over. Undo: `...ropewayBoxes()` in `src/content/mile/index.ts`, the cabins in `HOISTS`, and `Ropeway` in `src/render/mile-streets.ts`
- **The large shrine has five places in it,** 2027-01-02. Alex liked the park in a clip and asked for more detail on its theme. All large shrines got it, one of them 500 meters east of the crossing. Undo `src/content/mile/shrine.ts` and `src/render/dress/shrine.ts`
- **Lanterns in parks give light,** 2027-01-02. Only street lamps did, so lawns were black next to burning lanterns. `glowsOf` in `src/content/mile/places.ts` says what shines and how strong
- **Act one ends on the roof of the Floating Garden,** 2027-01-02. It is a ring around a round hole 168 m up, with a pond, beds and nothing to hide behind for long. Undo `src/content/duel.ts`
- **Mako fights with your powers and your rules,** 2027-01-02. A moment in which the hands light up, a price in Focus, and breath after it. Every move warns with a shape and a sound of its own: two lines, a ball, a twist, a circle on the ground. Undo `src/sim/rival.ts`
- **A blow takes a seventh until Mako is out of Focus,** 2027-01-02. Otherwise whoever presses fastest wins. What misses, a bullet stopped and a move broken off all cost Mako Focus
- **Nobody falls to their death in this fight,** 2027-01-02. Over the edge you are back on the roof with a little less health, and so is Mako. A fall of 168 m would be the quickest way to end it, for both
- **The electric blue belongs to Mako,** 2027-01-02, the blue on your kitchen tiles in the first hour. No power of yours has it as its lead color
- **Mako wears an orange jacket, silver hair and a headset,** 2027-01-02. One sees it from the other end of a roof, against all that blue, and dark suits belong to those who work for the Office. Four fifths of the sparks are blue and a fifth are other neon colors, as Alex asked for all powers. Undo `mako` in `CAST` in `src/render/real.ts`
- **Mako's face stays in the corner as the bar,** 2027-01-02. The portrait of the one who called you for a whole act falls apart as their health goes. Undo `fights` in `src/ui/caller.ts`
- **The name of a neighborhood shows as you enter it,** 2027-01-02. Alex asked for it "like gta has". It stands at the bottom right, once a minute at most for each, and keeps quiet in lessons and races. The square mile says its seven quarters, since the map already names them. Undo with the setting Area Names, or `start: 0`
- **Manhattan's neighborhoods come from the city's planners and OpenStreetMap,** 2027-01-02, 64 with the parks, and replace 34 rough boxes. Undo `hoods.json` and `districtAt` in `src/content/island/places.ts`
- **The quarter called Ironworks in the square mile is Foundry Row 鋳物町 now,** 2027-01-02. The district by the docks has the same name, and both would have shown
- **The Vault stands in the Old Battery, and the story goes there,** 2027-01-02. Alex's new story has a government that takes people with magic away and studies them. Of the ten structures for the districts this one was made for that. Its rooms are kind and its doors have no handle inside, because the agent who believes in it shouldn't be lying. Alex hasn't picked among the ten yet. Undo: take `vault` out of `OUTER` in `src/content/mile/lots.ts`, and the four houses are back
- **Your own color is the only magenta one among 1,900 drawers,** 2027-01-02. So one sees it from the foot of the shaft and needs no marker. Undo `OWN` in `tools/landmarks/towers/vault.ts`
- **Your drawer speaks whenever you find it,** also before anybody told you of the Vault, 2027-01-02. Coming within reach is enough, no button. Mako tries to keep you out, which is the best reason to go. Undo `tower`, `hall`, `drawer` and `dead-line` in `src/content/story.ts`
- **The Office of Public Calm is 平穏庁 everywhere,** 2027-01-02. 公安局 is what real police offices in China are called, and names here are invented
- **Landmarks outside of the square mile load on the way there and then stay,** 2027-01-02. Each is a megabyte, and the smog hides them for the first 400 meters. Undo `come` in `src/render/lots.ts`
- **Light in the landmarks' files is a fifth smaller and a hair less exact in hue,** 2027-01-02, never in brightness. It makes room for ten more. Undo `LAZY` in `src/landmarks/thin.ts`
- **The large shrine has five places in it,** 2027-01-02. Alex liked the park in a clip and asked for more detail on its theme. All large shrines got it, one of them 500 meters east of the crossing. Undo `src/content/mile/shrine.ts` and `src/render/dress/shrine.ts`
- **Lanterns in parks give light,** 2027-01-02. Only street lamps did, so lawns were black next to burning lanterns. `glowsOf` in `src/content/mile/places.ts` says what shines and how strong

- **The story only reacts,** 2027-01-02. Callers comment on wanted levels, powers and Keepsakes, and change none of them, so the sandbox plays the same with Story Calls off. Undo with that setting, or `start: 0` in `src/app/settings.ts`
- **Hale never lies, and Mako's lies are true in a second way,** 2027-01-02. So the reveal at the end of act one is fair, and the one who hunts you turns out to be the honest one. `docs/STORY.md`
- **When you are knocked out you wake in the world next door,** 2027-01-02. It explains the restart, and it is the secret of the sparks in plain sight. Nobody in the game understands it yet
- **The story waits after Mako's promise,** 2027-01-02. The Vault, the roof and the fight have their words, and nothing brings them until they are built
- **No fall kills you from full health,** 2027-01-02. Alex asked for fall damage, "but not a lot". You can leap onto the highest ledge you reach and leap off it again for free, and the safe height grows with the leap. To undo: `fallHurts` in `src/sim/health.ts`
- **A crash costs what the wall takes from you,** 2027-01-02. So grazing a tower is free and flying straight into it isn't, and a faster player isn't more fragile. Time trials are free of it, since they are about the line you fly. To undo: `crashHurts` in `src/sim/health.ts`
- **An empty ring still ends the power, and the next press costs health,** 2027-01-02. Alex: pushing on "works but at an attenuated level and drains health". If it went on by itself, a held button would knock you out before you noticed. To undo: `spend` and `drain` in `src/sim/lucid.ts`
- **The game over is a lost connection,** 2027-01-02, as Alex asked: the body falls, the picture breaks up, black. The page says Connection Lost and Reconnect, and never why there is a connection. To undo: `src/app/signal.ts`
- **Flight instruments are three plain numbers and an easter egg,** 2027-01-02. Heading, pitch and speed, as Alex asked after the version with scales and a horizon looked too much like a fighter jet. They fade in beside the minimap once you have held Sprint in the air for a moment, and go again when you slow down. No setting, hint or tutorial mentions them. A PULL UP warning before crashes was built and is out again at Alex's word. Undo `AFTER` and `STAYS` in `src/ui/gauges.ts`
- **Manhattan is a sandbox,** 2027-01-02. Alex: "manhattan should be a sandbox for fun mode for now". All powers at the top, endless health and Focus, every weapon, a clear afternoon at the start. Undo `strength` on `ISLAND` and `god` in `src/app/main.ts`
- **Manhattan has a private page and a build of its own,** 2027-01-02. The game's page is the quick version, and the island takes 9 MB and its models 12. `PAGE=manhattan npx vite build` builds it. The plain build is the whole game with every map, and `npm run page` leaves the island out
- **Shops in Manhattan keep their real names, as plain letters and without logos,** 2027-01-02. They come from open map data, and the page is private. Look at it again before anybody else can see it. Undo `name` in `src/render/island/lettering.ts`
- **The advertisements of Times Square are made up,** 2027-01-02. Real ones belong to somebody, and change every week anyway
- **The sun sets along the cross streets every day in Manhattan,** 2027-01-02. In the real one it does so twice a year, and it's the evening everybody wants to see. Undo `ISLAND_COURSE` in `src/content/hours.ts`
- **Rooms behind windows are real near you,** 2027-01-02. Alex flew up to a window and asked for interiors in higher fidelity close by, lazy elsewhere. They are drawn into their own picture, and the glass shows it, so nothing can stick out or clip. The setting Building Interiors has Low (flat as before), Medium (24 m, where it starts) and High (42 m). To undo: set `start` of `rooms` in `src/app/settings.ts` to 0
- **You can't go into the rooms,** 2027-01-02. The glass is solid and stays whole. Breaking a window and landing in an office would be a fine next step, but then rooms need floors and walls in the rules too
- **A real train waits in the crossing's station,** 2027-01-01. It was gray walls with holes in them. Now it has steel sides, doors, plush seats, racks with forgotten things, straps, a ceiling with a fan and adverts, and a driver's wall whose driver has been back in a minute since March. Its sign says it goes to Yesterday. The platform got a board with the next trains, name signs, stop buttons and a real kiosk. What one sees comes from files, and the train's boxes in `src/content/district.ts` only stop people and rays. To undo: `train` in `src/render/dress/district.ts`
- **Every new sign is in Japanese and in English,** 2027-01-01, as Alex asked. In this city the two countries have become one. `words` in `tools/forge/carriage.py` makes a sign's text smaller until it fits
- **Six landmark towers on a viewer page, none in the game yet,** 2027-01-02. Alex asked for mockups of landmark skyscrapers, drawn from real ones, as places to go. They stand in the real square mile, so what Alex sees is what the city would look like, and nothing in `src` outside `src/landmarks` knows them. How they're made: `docs/LANDMARKS.md`. Undo by deleting `src/landmarks`, `tools/landmarks`, `art/landmarks` and `landmarks.html`
- **Each landmark has one idea that can be told from a mile away,** 2027-01-02. A hole in a garden, floors that hang, rooms bolted on, a lamp-lit crown, a turning gap, two towers that meet. Each also has at least one place inside or on top where that same idea is under your feet
- **Landmarks keep their light at the corners of their shapes, not in pictures,** 2027-01-02. A tower of a million triangles fits in 3 to 6 MB with its light and is done in half a minute to two minutes. Undo in `tools/landmarks/bake.cpp`
- **The city around a landmark stands lower,** 2027-01-02. Towers of 300 meters next door hid all but the Crown. Only the viewer does that so far. Undo `allowed` in `src/landmarks/around.ts`
- **God Mode is on H,** 2027-01-01. Alex asked for a shortcut that gives all weapons and endless health and focus. Ammo never runs out either, since two of the guns can't be reloaded, and the guard's weapon gets a shelf above the others. Hits are still felt. It stays on through restarts, and replaces Invulnerability in the debug menu, where a controller finds it. Undo `god` in `src/sim/world.ts` and `deify` in `src/app/main.ts`
- **One thread updates the private page, and only when nobody plays,** 2027-01-01. About ten threads pushed builds, and the page reloaded while Alex was playing. Undo `src/app/stay.ts`
- **No paint. Where a power went off, things have their own colors and better light for a while,** 2027-01-01. Alex saw the paint that stayed: "the effect should be more like a filter and less like paint". It has no edge and goes after 24 to 40 seconds. Restored Color under Video turns it down or off. Undo `relight` in `src/render/vivid.ts`
- **Every power throws out neon sparks,** 2027-01-01. Alex: "always good to include". They keep their color however many there are. Numbers: `SPARKS` in `src/render/vivid.ts`
- **Somebody is building a bar on the mall's roof,** 2027-01-01. The notes said a bar would open there one day, and the roof was empty. Half built says more than finished: tiles that stop, a lamp left on, one letter of the sign lit. To undo: `roofbar` and `worksite` in `STOOD` in `src/content/district.ts`
- **The Registry looks like a place that keeps memories,** 2027-01-01. The building at the heart of the story was black boxes on steel. Now there are shelves with jars, files, film and somebody's bear, a wall of numbered jars where some are still awake, the vault machine, clerks with forms to keep or forget, a table where parcels are weighed (21.0 g) and sorted, and a guards' post with one dead camera. Same places and sizes as the boxes, so nothing plays differently. To undo: `records`, `cells`, `desk`, `sorting`, `post` and `plinth` in `src/render/dress/night-rooms.ts`
- **Pictures in models are AVIF,** 2027-01-01. The private page holds 256 MiB. AVIF with full color came out 20 to 35% smaller than WebP and closer to the original, so models can go on getting more detail. A browser takes about 2.5 times as long to open one, once, at the start. To undo: `squeeze` in `tools/forge/glb.py`
- **The game is called Hue and Cry,** 2027-01-01. Powers bring the color, and a hue and cry is the crowd that raises the alarm and gives chase. Alex: "hue and cry sounds cool i like it". Every place a player reads it takes it from `src/content/name.ts`. The repository, the page's address, the program's folder and saved settings stay `telepath`, so nothing gets lost. People in the city still say telepath, since that's what you are
- **A whole round works with a controller alone,** 2027-01-01. Alex sometimes plays on a television. Notes are typed with letters on the screen, and the Windows program has Quit to Desktop on the title and the pause menu. `node tools/pad.ts` plays through it all with a pretend controller. Undo `src/ui/typing.ts` and `pages.out`
- **With a controller, menus and prompts are 1.3 times as large,** 2027-01-01. A controller most likely means a couch, where the smallest text has to be about 26 pixels high on a full HD screen. Interface Scale still works on top of it. Undo `COUCH` in `src/ui/fit.ts`
- **Pressing the right stick crouches, and pressing it again stands up,** 2027-01-01. Holding it down while steering with it wore out the thumb. Holding still works, and so does flying down with it. Undo `TAP` in `src/app/controls.ts`
- **At the gun shelves the stick points straight at a gun,** 2027-01-01. Turning your eyes to one was slow, and let go too early it took the wrong gun. Your view goes back to where it was. Undo `browse` in `src/app/controls.ts`
- **Vibration is a setting,** 2027-01-01. High at the start, and it can be lower or off. Undo `vibration` in `src/app/settings.ts`
- **The particles are color that people gave away,** 2027-01-01. Alex asked for an inner logic and for powers that color a gray world. The Registry takes what is too much for people, it hangs in the air, and a telepath gives it back. `docs/VIVID.md`
- **Burst and Stream are on from the start, both on the right hand,** 2027-01-01. Alex asked for a shotgun and a flame breath to try. A press bursts, holding on pours, and with bullets in the air the same button still sends them back. No new button, so the controller stays as it is. Undo the line with `burst` in `push` in `src/sim/lucid.ts`
- **Whoever is full runs over,** 2027-01-01. Without it Stream would be a fireball in the sense of the house rule. Undo `overflow` in `src/sim/vivid.ts`
- **The Windows program draws every pixel of the screen it is on,** 2027-01-01. Alex plays on a 3440 x 1440 screen and sometimes on a 4K television. Undo `force-device-scale-factor` and `follow` in `tools/desktop/main.mjs`
- **A build stores light as the difference from a guess,** 2027-01-01. It makes room on the private page for 10 MB more of things, and every bit of the light comes back. The crossing takes about a second longer to open on the slow cloud machine. Undo `packLight` in `tools/pack.ts`
- **The gun recordings are FLAC,** 2027-01-01. The private page holds 256 MiB at most and was full. FLAC keeps every sample and takes a third of the room, so nothing sounds different, and no detail had to go. Three models that no map shows stay out of the build. Undo with `git log -- tools/pack.ts public/sounds`
- **The delivery van has real windows,** 2027-01-01. Next to the new cars its painted glass looked flat. Now there is a cab with a plaster gull, and shelves of parcels that are addressed to places in the city. Undo with `git log -- art/props/van.py`
- **Every market stall belongs to somebody with a trade,** 2027-01-01. Six heaps of bottles and fruit said nothing about the city. Eight sellers now deal in second-hand hands, fish, skewers, spices, machine parts, masks, keys and greens, and every one of them has something that isn't quite goods. Undo with `PLAZA` in `src/render/dress/night.ts`
- **Menus, prompts and tutorial text grow with the screen and keep to the middle 16:9,** 2027-01-01. Alex plays at 3440 by 1440, where everything was drawn as small as on a laptop and the menu sat at the far left edge. Above 900 pixels of height the interface grows by the same share, and Interface Scale under Accessibility makes it smaller or larger. Undo `fit` in `src/ui/fit.ts` and `zoom: var(--ui)` in `src/ui/theme.css`
- **What all lit materials share goes to the card once a frame,** 2027-01-01. On the 5090 the crossing was held up by the processor, not the card. `everywhere` in `src/render/light.ts` is one block instead of a list sent with each material, and bones are worked out once for the mirror and the picture (`src/render/bones.ts`). Same pictures to the last pixel, half the processor's work. Undo by reverting the commit that added `tools/cost.ts`
- **A wider screen than 16:9 shows more at the sides,** 2027-01-01. The field of view was the width of any screen, so Alex's 3440 x 1440 was zoomed in. It now names the width on a 16:9 screen. Undo `Math.min(16 / 9` in `src/render/view.ts`
- **Menus and tutorials are written the way shipped games write them,** 2027-01-01. Alex asked for a conventional tone. Every line a player reads was reworded to the rules in `docs/WRITING.md`: the input and the action, standard names, Off to High. What people say and think in the world keeps its own voice. Undo by reverting the commit that added `docs/WRITING.md`
- **Settings have five tabs, and the pause menu is short,** 2027-01-01. Twenty-five settings in one list under the pause was the least conventional part of the layout. Now: Resume, Restart, Settings, Controls, Debug Menu, with Gameplay, Controls, Video, Audio and Accessibility inside Settings, Back one level up, and the buttons at the foot of each page. City Theme moved to the debug menu only. Undo `group` in `src/app/settings.ts` and `fill` in `src/ui/pages.ts`
- **The title reads left to right, and its button says Play,** 2027-01-01. The word stood on its side and was cut off on a screen 720 pixels high. Undo `.strip.title h1` in `src/ui/theme.css`
- **Power names stay, the words around them change,** 2027-01-01. Feeling is Emotion on screen, a system is a power set, a half is a power, Mixed hands is Custom. Renaming Spike or Borrow would be design, not tone. Undo in `src/content/kits.ts` and `systems.ts`
- **On a wider screen the arms are farther out,** 2027-01-01. Alex plays at 3440 by 1440, where they stood halfway to the middle. Climbing hands stay on the real edge. Undo `aside` in `src/render/arms.ts`
- **Cars are worth looking into, and somebody repairs them,** 2027-01-01. The garage held twelve of the same taxi with black glass. Now a tiny car from the sixties, a black wedge from the eighties and the taxi share one builder with seats, dashboards and clear glass. A mechanic has a corner on the first floor, with the wedge in the air. Undo `RACK` and `parked` in `src/content/district.ts`
- **Your hands hang out of view until you use them,** 2027-01-01. Alex: nobody holds their hands up like that. Standing, walking and crouching show no hands. A sprint swings fists at the edges, a fall, a dash and a hard landing bring the arms out at the sides, and a climb plants them wider apart. Undo `src/render/arms.ts`, and `down` in `POSES`
- **A hand stays up for a second after a power, then sinks,** 2027-01-01. Without it, powers in a row would make the hand go up and down each time. Undo `LINGER` in `src/render/arms.ts`
- **A cast starts right under the edge of the picture,** 2027-01-01. From the hip a hand would take a tenth of a second to be seen. Undo `near` in `src/render/hands.ts`
- **A hit throws your hands up,** 2027-01-01. The ink on them is your health, and hands at your sides don't show it. The ink at the edge of the view stays as well. Undo `hurt` in `src/render/arms.ts`
- **Every sound is taken apart when it ends,** 2027-01-01. Alex's sound broke up after a minute or two, because finished notes kept the audio thread busy. Frame rate on Everything now shows whether the sound keeps up. Undo `note` in `src/audio/release.ts`
- **Lift carries you almost 300 meters up in one go,** 2027-01-01. It was 220, and the bigger city gets towers of 350, which now take one rest on a lower roof. Hanging still lasts 33 seconds. Undo `HANG` and `CLIMB` in `src/sim/flight.ts`
- **Five powers at the start: Leap, Fly, Bullet Time, Stop Bullets, Strike,** 2027-01-01. Alex called flying a keeper and asked for far fewer powers, closer to The Matrix, with the rest behind a setting. The setting Available Powers goes from Basic to All, which brings back lifting, pushing, the slam, wall runs, taking guns, Spike, mind reading, the stands and the other five systems. Undo: `start: 1` at `powers` in `src/app/settings.ts`
- **Strike is the main button with the basic powers,** 2027-01-01. Spike reads as mind magic, and without it the button did nothing. You lunge up to nine meters at whoever you look at, from the ground, the air or out of flight, and a fist sends them flying. It costs focus, but works without any, so nobody is ever helpless. Undo `strike` in `src/sim/lucid.ts`
- **Wall runs are off with the basic powers,** 2027-01-01. They caught jumps that were meant to become flights. Undo `tricks` in `gaitOf` in `src/sim/powers.ts`
- **You fly like a plane, and Shift is only a boost,** 2027-01-01. Alex's clip: the body rolled the wrong way in turns, and the flat pose of the fast flight should be the normal one. Now everybody lies flat at 19 meters a second with the arms out as wings, the inner shoulder drops as steeply as the curve is tight, and the nose leads. Shift adds speed up to 34, tucks the arms in and tears sparks off the hands. Undo `CRUISE` and `FAST` in `src/sim/flight.ts`, `WING` in `src/render/flier.ts`
- **Going ahead, left and right steer a curve,** 2027-01-01. A plane has no sidestep, and a controller can fly with one stick this way. Hanging in place they still drift. Undo `src/app/steer.ts`
- **The horizon tilts a quarter as far as you do,** 2027-01-01. Off at Calm, half at Full, under the setting Speed. Undo `TILT` in `src/app/behind.ts`
- **Six shops in the mall sell things only this city needs,** 2027-01-01. They all had the same gray shelf. Now they sell lamps that remember a room, sweets that taste of an afternoon, fish that forget your secret, hats lined with foil, second-hand sounds, and televisions whose programs are about you. Each has its own counter, walls and a name in bent neon. The station's kiosk has full shelves too. Undo `TRADES` in `src/content/district.ts`, `NAMES` in `src/content/district-city.ts` and `trades` in `src/render/dress/district.ts`
- **The coat hangs on a small simulation, not on a played wave,** 2027-01-01. Six chains of four links know gravity, the wind of your own speed, your legs and the ground, so a stop, a curve and a landing each look like themselves. Each link bends only so far, because a hard turn folded the coat over your back. Undo `blow` in `src/render/real.ts`. The numbers are at the top of `src/render/tails.ts`
- **Your own line of light is the same cyan from outside as in your own eyes,** 2027-01-01. A guard's visor shows who rules them, and nobody rules you. Undo where `people.ts` sets `visor` to white
- **The game starts with Lucid,** 2027-01-01. Alex asked for a default close to The Matrix and Star Wars, with the other systems kept. High leaps, flight, wall runs, bullet time, bodies and bullets held in the air. Undo by moving `lucid` down in `src/content/systems.ts`, the first one is the default. All ideas, also the dropped ones: `docs/LUCID.md`
- **Everything in Lucid is paid from one store,** 2027-01-01. Flight came with one already, and one ring around the dot is easier to read than three. It fills on the ground, and when a bullet just misses you. Undo `COST` in `src/sim/lucid.ts`
- **Lucid slows the clock, not the people,** 2027-01-01. Everything stays repeatable from a seed, since the rules never learn of it: the game just asks for fewer ticks. You move almost twice as fast as the rest. Undo `pace` in `src/sim/lucid.ts`
- **Whoever sees it is afraid,** 2027-01-01. Without that it would be a superhero's kit in a telepath's city. Undo `awe` in `src/sim/lucid.ts`
- **Flying works with every system,** 2027-01-01. Alex asked for it before this kit existed. A row in the page of tools leaves it to Lucid alone. Undo `wings` in `src/sim/powers.ts`
- **Nobody says “Nobody” to your face,** 2027-01-01. Somebody who was stunned had to recognize you again from nothing, and lost track of you while you stood there. Undo `there` in `src/sim/people.ts`
- **From high up the city goes on past the map,** 2027-01-01. Where the built houses end, the pale sky showed under the horizon, which nobody saw before flying. Now roofs, streets and lamps lie there, painted in the sky's shader. Undo `beyond` in `src/lab/art/grow/air.ts`
- **WAKE UP hangs down the front of the tower too,** 2027-01-01. From the street the roof's edge hid the sign over the lifts, so nothing said where to fly. Undo `FRONT` in `src/content/skydeck.ts`
- **The arcade has four games that exist nowhere else,** 2027-01-01. Plain boxes with one glowing sheet stood there. Now you thread a line through strangers' thoughts, play a detective mole, drive the last bus or win by forgetting. Three claw machines are full of plush moles, and the prizes include other people's memories. Undo `GAMES` and `CRANES` in `src/content/district.ts`
- **Small things inside a room vanish sooner when you look from far outside,** 2027-01-01. From 25 meters on, a window shows little of them, and the crossing was over its limit of triangles. Undo with the line about `room` in `src/render/things.ts`
- **The noodle room looks lived in,** 2027-01-01. Lamps hang over the tables, the dishes hang as tablets, regulars keep their bottles and the photos show this street. The shop in the crossing gets the same things. Undo `dining` in `src/render/dress/night-bar.ts` and the props in `src/content/night.ts`
- **A jump in the air takes off, and you see yourself from behind while you fly,** 2027-01-01. Alex asked for both. No new key: Jump and Crouch go up and down, Sprint is fast, Dash is a burst, and standing still lets you down. The view goes back into your head when you stand. A setting keeps it in your own eyes, or farther back. Undo `mayFly` in `src/sim/flight.ts`, `src/app/behind.ts`
- **Flying costs breath, not a key held down,** 2027-01-01. Lift goes with time, height and the boost, never with gliding down, and is back three seconds after you stand. Empty, you fall, and falling never hurts. Undo the numbers on top of `src/sim/flight.ts`
- **The hands don't cast while you fly, but Listen works,** 2027-01-01. From outside nobody sees what a hand aims at. A test for now: the kit that flies may want one power in the air. Undo `HANDS` in `src/sim/world.ts`
- **One tower can be landed on, the lowest at the crossing,** 2027-01-01. Alex asked for one skyscraper. Its roof is at 103 m, WAKE UP stands on it in letters that show from the street, and every other tower is higher than the air you can fly in. Undo `src/content/skydeck.ts`, and `DISTRICT_AIR` for how high the air goes
- **R reloads, and Start over has no key,** 2027-01-01. Alex saw both on R. Reload is what hands expect there, and starting over in the middle of a fight by accident costs the most. It's the first line on the pause page now, so Esc, down, Enter, also on a controller. `tests/controls.test.ts` fails when two things share a button. Undo in `ACTIONS`, `src/ui/prompts.ts`
- **The player has a body: a long dark coat, and nobody in particular in it,** 2027-01-01. Flying is seen from behind. The hands, the sleeves and the thin line of light are the ones you already see in first person. Six chains of four bones carry the coat's tails, so the wind can move each half by itself. Undo `you` in `tools/scan/people.py` and in `CAST`
- **Leads keep within a fifth, and four tracks have none in a fight,** 2027-01-01. Alex liked the tracks less with full melodies, and they play behind action. Cut strings, a dirty wire, metal, a ride and a low horn fill Fight and Losing instead. The music takes a quarter more processor time there. Undo with the songs in `src/audio/songs` before this change
- **The listening page can play any instruments alone,** 2027-01-01. Alex heard a lead that only played one note, and was right. Picking one that rests here skips to the next part that has it. Undo `solo` in `src/listen/main.ts`
- **Water ripples and blurs what lies in it,** 2027-01-01. Alex found the reflections jagged, too sharp and without any waves. Near things stay crisp, high ones blur, gusts cross the puddles, and every step leaves a ring. Water drips from cables here and there, but it doesn't rain. Undo `mirrored` in `src/render/night-paint.ts`, or calm it with `much` in `src/render/ripples.ts`
- **The demonstration plays the real game with an invisible player,** 2027-01-01. Alex asked to see every power without touching anything. A film would be wrong after the next change, and this can't be: a test plays every scene and asks for what it should show. 28 scenes in `src/content/demo.ts`. Undo by taking `watch` out of `src/app/main.ts`
- **In the demonstration the hands aren't yours until you ask,** 2027-01-01. Next, next system, and one key that hands you the same people and powers. It has no mouse capture, so it can run on a second screen. A clip or a note holds it, and it goes on by itself once the clip is left. Undo `perform` in `src/app/main.ts`
- **Street things come as a set with a story each,** 2027-01-01. A lamp, traffic lights, a delivery van and a bus stop for the crossing, all with invented names. The bus stop sells your memories, and the van promises quick delivery and quick forgetting. Undo by deleting the cards and scripts in `art/props`
- **The noodle bar has a kitchen that works,** 2027-01-01. A stove with soup that has been topped up for 41 years, a cold counter with toppings, shelves of stock and a sink with a mountain of bowls stand behind the counter, and a grill is still hot on a table outside. Undo in `PROPS`, `src/content/night.ts`
- **The night corner gets street things of its own,** 2027-01-01. Phone box, post box, hydrant, road works, van, bicycles, newspapers, two street lamps and two trees. They stand along the edges and block the way as boxes, so the break-ins play as before. Undo in `STANDS`, `src/content/block.ts`
- **A clip can carry a note, written into the file itself,** 2027-01-01. Alex asked for it. The words stand under the picture and in the GIF's bytes, so they can't get lost on the way to the page or the chat. Undo `noted` in `src/app/clip.ts`
- **Esc closes the menu as well as opening it,** 2027-01-01. Alex asked for it. Browsers keep the mouse for about a second after Esc, so the game asks again until it gets it, and a click always does. Undo `chase` in `src/app/main.ts`
- **Eyes and hands move with the frame, not with the tick,** 2027-01-01. At 240 pictures a second the 60 steps of a crouch showed, and the smoothing for stairs fought it: the view turned back 28 times in one crouch. Undo in `look`, `src/app/main.ts`
- **In a climb the hands stay on the edge,** 2027-01-01. Alex saw them rise into the sky. They reach up, lie flat where the real edge is, and go down past your eyes as you come up. A climb takes about a third longer, so that it can be seen. Undo `onEdge` in `src/render/hands.ts`
- **Edges are smoothed after the film curve, and haze follows them,** 2027-01-01. The haze was worked out at half size and laid over a sharp picture, so a dark board before it came out in steps. Edges is a setting, and its highest level draws the picture half again as large. Sharpness starts at the screen's own pixels now. Undo `rise` in `src/render/night-air.ts` and `edges` in `src/render/finish.ts`
- **Thin round things shine softly,** 2027-01-01. A pipe three pixels wide showed its brightest side in every other pixel, as a row of dots. Undo `bends` in `src/render/night-paint.ts`
- **Plants grow in earth, without their pots,** 2027-01-01. Pots stood sunk in solid planters. `bed` in `src/render/dress/green.ts` makes a rim, earth and plants for any planter. Undo there
- **A second map, the crossing, beside the plaza,** 2027-01-01. Alex asked for a larger, connected map with several skyscrapers and sidewalks between them. Two streets cross, a tower stands on every corner, and the station, the street, the skywalk and the roofs each join all four. The plaza stays as it is. Pick it under Place, or with `?map=crossing`. Undo by taking `CROSSING` out of `src/content/areas.ts`
- **Cars keep left in the crossing, and every light is red for them,** 2027-01-01. The traffic light is a model with one state painted in, so everybody on foot crosses at once, in any direction. Undo `SIGNALS` in `src/content/district.ts`
- **Every corner of the crossing can be reached on four levels,** 2027-01-01. Towers in a row with empty sidewalks between them would only be longer. Now each way has a second one above or below it, and `tests/district.test.ts` walks them
- **Each large screen shows something else,** 2027-01-01. A face, an eye that looks for somebody, and an afternoon at the sea that somebody sold. Undo in `src/render/night-city.ts`
- **Baked light lies in files of its own beside the page,** 2027-01-01. The guide gives a page 16 MiB, and ours was at 16.2 and growing with every look. Now it is 1.6 MB and opens sooner, and a map's light is fetched on the way there. Undo `unpack` in `src/render/light.ts`
- **Every wall of the city is as solid as it looks,** 2027-01-01. Alex walked through a window near a rooftop. Round towers let you in by 3.5 meters and cut corners by 0.9, because all walls were upright boxes. A box may now carry its outline from above (`plan`, `src/sim/solid.ts`), and posts and balconies keep you off as far as they stand out (`COAT`, `src/content/mile/tower.ts`). `tests/tower-walls.test.ts` flies at every kind of tower
- **Cloth and paper never mirror,** 2027-01-01. Alex's clip showed the washing on the roof shining like polished tin: the shader gave cloth the same mirror as steel. Now it scatters light, glows from behind and has threads and creases (`woven`, `src/render/night-paint.ts`). Flat sheets became shirts, trousers, towels and socks on pegs (`src/render/dress/washing.ts`), coarser on balconies. Awnings, tarps and door cloths follow the same rule
- **The check allows the crossing 15 million triangles instead of 13.5,** 2027-01-01. It stood at 13.35 before the washing, and Alex wants detail over thrift. Alex's own clip shows the plaza, at 6 to 8 million, running above 200 frames a second
- **Props that the camera can't see aren't drawn, and far ones are drawn with fewer triangles,** 2027-01-01. The crossing went from 22 to 12 million triangles in its longest view. How far small things show is a setting. Undo in `update`, `src/render/things.ts`
- **Five more tracks beside the first five, and The Long Way Up plays first,** 2027-01-01. Alex called it the best so far and asked for more with that feeling. Wide and tense tracks take turns. Undo in `src/audio/songs/index.ts`
- **People going sideways close and part their feet,** 2027-01-01. Legs that crossed turned long coats inside out. Coats and jackets now swing with the legs at the sides and with the hips in the middle, and armor plates don't bend at all. Undo `Math.max(0.045` in `src/render/people.ts`, `skirt` in `tools/scan/people.py`
- **The build may be as large as it needs,** 2027-01-01. Alex said not to worry about file size. The check stops at 900 MB, only to catch a mistake. Undo `LIMIT_MB` in `tools/check-build.ts`
- **The powers are taught on a rooftop across the canal,** 2027-01-01. Alex asked for a tutorial with its own map. A roof is small, looks down on the market where the game begins, and has no door to get lost behind. The first lesson is a course to climb, and after it stands with the powers start the others in any order. The lift goes down to the city. Undo `HIGH` in `src/app/main.ts`
- **Steam and mist are volumes, not pictures of puffs,** 2027-01-01. Alex wanted far more detail in the smoke. Every pixel walks through them, and each side takes the color of the sign it faces. The Smoke setting turns them back into flat puffs, and puddles always mirror the flat ones. Undo `src/render/smoke.ts`
- **The smog drifts in banks,** 2027-01-01. An even haze looked like a gray filter. Undo `bank` in `src/render/night-air.ts`
- **P makes a GIF of the last five seconds, and the game waits meanwhile,** 2027-01-01. Alex asked for something small enough to send. A GIF plays in every chat, and the line below the picture says where it was and what was pressed. It holds 480 by 270 at 12.5 a second. Undo `src/app/clip.ts`
- **When in doubt, more detail,** 2027-01-01. Alex's rule until Alex says otherwise. What might cost too much becomes a setting that can be turned down. It's in `docs/ALEX.md` and `CLAUDE.md`
- **Five synth tracks replace the three sunny ones,** 2027-01-01. Alex asked for John Carpenter, synths and Mass Effect to match the night. Pulsing basses, sequencers, slow brass and machine drums, all our own tunes. Undo in `src/audio/songs` and `instruments.ts` before this date
- **Tracks sit in D, G or A minor, not all in D,** 2027-01-01. Five in one key sound like one. Minds and powers use notes that all of them have. Undo in `src/audio/songs`
- **A track plays twice, then the next one begins,** 2027-01-01. The list goes round, and a fight is never cut off. Undo with `ROUNDS` in `src/audio/index.ts`
- **The vault's walls hold the memories the company bought,** 2027-01-01. A bare room hid what the whole break-in is about. Warm cells are still somebody's. Undo `cells` in `src/render/dress/night-rooms.ts`
- **Dim neon keeps its color,** 2027-01-01. Its white core was as bright on a faint tube as on a strong one. Undo in `nightDress`, `src/render/night-paint.ts`
- **A finished build squeezes its models,** 2027-01-01. It was 1.4 MB below the 100 MB limit, and zipping loses nothing and saves 13 MB. Files in `public` stay as they are. Undo by taking `pack` out of `vite.config.ts`
- **Three rival ways to make the night city, on one street corner,** 2026-12-31. Alex asked for several techniques at once. A corner is small enough to finish and holds everything the city needs. Undo by deleting `src/lab`
- **The sunny block stays as a second city,** 2026-12-31. Alex called it not bad, and tests walk it. Undo with `CITIES`
- **Unreal 5.9 for the full visuals step, with the rules in C++ and no Blueprints,** 2026-12-31. It lights a room live, Unity's high-end renderer gets no new features, and Unreal 6 drops Blueprints. Nothing is built yet, so undo by choosing again. Sources are in `docs/RESEARCH.md`
- **The stolen memory cries out when it's lifted, unless whoever lifts it is calm,** 2026-12-31. Running out with it was easier than getting in. Now the way out needs a power too, and the best one is somebody else's calm. Undo with `woken` in `src/sim/world.ts`
- **Taking a second feeling gives them the first,** 2026-12-31. It used to vanish, and in this game nothing does. Undo in `take`, `src/sim/powers.ts`
- **In the break-in people think about ways in,** 2026-12-31. Listen should be how you plan, not only how you find people. Undo with `knows` in `src/content/situations.ts`
- **Borrow stands in the middle, and is the system I'd build on,** 2026-12-31. One gesture reaches a feeling, a memory, legs and a self, and what you give does the rest. The other kits stay beside it to compare. Undo in `src/content/kits.ts`
- **A lock opens from inside, for anybody you ride, and with a fallen guard's keys,** 2026-12-31. So fighting, lying and climbing each get past the same door. Undo in `shutTo`, `src/sim/world.ts`
- **The picture softens before the game slows down,** 2026-12-31. A sharp picture that stutters is worse to aim in. Undo in `src/app/pace.ts`
- **Every press answers, even one that finds nobody,** 2026-12-31. The hand closes on nothing, and a mind that is there but too far says so. A silent press felt broken to the first players. Undo with `fizzle` in `src/sim/powers.ts`
- **A lie wears off, and friends are told the truth by what they see,** 2026-12-31. Somebody made your friend forgives one bullet, turns back at the second thing you do, and holds about 5 seconds. Say it again and it holds longer. Undo in `turnCoat` and `contradict`, `src/sim/powers.ts`
- **A feeling you carry works on you,** 2026-12-31. Fear makes you fast and loud, calm slow and hidden. So Take has a price that changes how you move, not a number. Undo in `CARRIED`
- **Tied minds count as one,** 2026-12-31. Fear in one is fear in both, and a wound runs along the wire. With yourself on the wire, it runs to you. Undo in `together`
- **While you ride, your own body stands empty,** 2026-12-31. A wound to it throws you home. That is the whole price of Ride. Undo in `losesHost`
- **An officer's helmet shuts you out, and there are ways around it,** 2026-12-31. A bullet or a shove knocks it off, and the officer lifts it for a moment when the street is calm.. Undo in `helmet` and `unhelm`, `src/sim/people.ts`
- **Kits come in halves, one for each hand,** 2026-12-31. Four kits then make sixteen pairs, and mixing is the first thing a player tries. Undo in `src/content/kits.ts`
- **Trade replaces Swap, and a fifth kit, Memory, comes in,** 2026-12-31. A power has to make somebody move in the second it lands, and Swap only flipped a switch. Undo in `src/content/kits.ts`
- **Tied people walk to each other, and whoever is knotted to you walks when you walk,** 2026-12-31. A wire was a rule nobody could see. Undo in `wire` and `stepKnots`, `src/sim/powers.ts`
- **Listeners hear casts and a crowd covers them,** 2026-12-31. It turns bystanders from scenery into a place to work. They only hush you, and then go back. Undo in `ring`, `src/sim/powers.ts`
- **A drone has no mind of its own,** 2026-12-31. It acts out what its pilot feels, so you fight it by finding the person. It never goes under a roof. Undo in `src/sim/drone.ts`
- **The Chorus shares sight, speech, feelings and wounds,** 2026-12-31. Three times the danger, and one cast reaches all three. Undo by taking `choir` off in `src/content/people.ts`
- **Falls hurt people, and not you,** 2026-12-31. Otherwise Knot and Ride would have nothing to do with rooftops. Undo in `landed`, `src/sim/people.ts`
- **Gold light is yours, white is what others believe, black is a gun on you,** 2026-12-31. Three kinds of ghost and line were hard to tell apart. Undo with `WIRE` in `src/render/powers.ts`
- **Some things get one line of words, once,** 2026-12-31. The fresh player missed what can't be drawn, like what the Chorus shares. Undo in `first`, `src/app/main.ts`
- **Nobody notices you around the place you start,** 2026-12-31. The stands are there, and choosing should be calm. The first shot also comes two thirds of a second after somebody sees you. Undo with `HAVEN`
- **Bullets are slow, and a gun draws its line in black ink before it fires,** 2026-12-31. You can step aside of anything you see coming. Undo in `src/sim/people.ts` and `src/render/thoughts.ts`
- **Ink on your hands is your health,** 2026-12-31. Nothing to read in a corner. Undo in `src/render/hands.ts`
- **A white line runs from each guard to where they think you are,** 2026-12-31. You see a lie work, because the line points to the wrong place. The other ideas are in `docs/IDEAS.md`, round 2. Undo in `src/render/thoughts.ts`
- **Three Spikes and a mind is out, and the ring above a head shows how many,** 2026-12-31. A Spike also gives away which way it came from. A second one too soon costs more. Undo in `src/sim/spike.ts`
- **A room's color comes from where a wall stands, not from its box,** 2026-12-31. So no box moved, and the light of the other looks still fits. The rooms are data in `src/content/rooms.ts`, which the baker reads too. Undo by emptying that list
- **A gold dish throws sun onto the stand in the locked room,** 2026-12-31. The sun never gets there by itself. It's only in the baked light, so nobody casts a shadow in it. Undo with `mirrors` in `src/content/looks.ts`
- **Dishes and machines on the roofs' boxes can be bumped into in every look,** 2026-12-31. Only the Festival draws them. Undo with `tops` in `src/content/block.ts`
- **Listen slows the world and takes its color,** 2026-12-31. Then thoughts are the only color left. Undo in `src/render/view.ts`
- **People are sculpted by code, in plain solid coats,** 2026-12-31. Guards wear yellow and violet, officers green with a brass bell. Nothing in the dressed plaza has those shapes. Undo in `src/content/people.ts`
- **All songs and pitched sounds share the key of D,** 2026-12-31. A mind keeps one pitch whatever plays, and never clashes with the music. Undo in `src/audio/songs` and `sfx.ts`
- **Long Noon plays in the game, and two rivals wait on the listening page,** 2026-12-31. Strings and hand drums sound like daylight, where a club track sounds like the night we avoid. Undo with `SONG` in `src/audio/index.ts`
- **The city is the Festival of the dead net,** 2026-12-31. It gives telepathy a reason, and thoughts stand out best on its dark blue floor. The reasons are in `docs/IDEAS.md`, round 1. Undo by choosing another look, since all three stay until M4
- **A look may hang things on the block, but nobody can bump into them,** 2026-12-31. The rules never have to know which look is on. `tests/looks.test.ts` finds hard things where people walk. Undo by adding boxes to `src/content/block.ts`
- **Shiny things mirror one picture of the plaza,** 2026-12-31. It's taken once when a look goes on, so it costs almost nothing, and people don't show in it. Undo in `reflected`, `src/render/light.ts`
- **Danger is black ink** creeping in from the edges, 2026-12-31. The world is so bright that black is the one color free to mean only this. Undo in `src/render/finish.ts`
- **The interface is one strip of saffron paint** with indigo type, square corners, Dela Gothic One and Schibsted Grotesk, 2026-12-31. It's cut from the world's own paint. Undo in `src/ui/theme.css`
- **Hold Shift to run, tap it to dash,** 2026-12-31. A first press answers at once and one key less to learn. X and a side button also dash. Undo in `src/app/controls.ts`
- **Light is baked by our own tool in Node, not in Blender,** 2026-12-31. The block is all upright boxes, so a small ray tracer gives sun, sky and bounced color in about two minutes with nothing to install. The numbers are in `docs/RESEARCH.md`. Undo by writing the same two files from Blender
- **Own collision and pathfinding, not Rapier and Recast,** 2026-12-31. Rapier got stuck on our stairs and adds 4.3 MB. Recast gives half a path without saying so. Undo behind `src/sim/solid.ts` and `src/sim/paths.ts`
- **WebGL2, not WebGPU,** 2026-12-31. The rich look comes from baked light, which both do equally well, and no machine here can compare their speed. Undo is a new renderer, so decide again in M5
- **Full visuals on a 5090 is a later step, after M5,** 2026-12-31. Alex asked for it once a system feels good. M5 now recommends an engine with that machine in mind. Undo by removing the last milestone row in `SPEC.md`
- **Alex approved the spec as written,** 2026-12-31. Everything not marked MUST may still change for a good reason, logged here

## Power systems, lessons and tools (M6)

- **Five systems on one key.** Borrow, Suggest, Mirage, Choir and mixed hands. `G` goes through them where you stand, and the page of tools (`Tab`) says what each one costs. Halves of all of them still mix from the stands
- **Verbs follow from what you point at.** Person, door, place, prize, or yourself (feet or sky). The wheel picks between two tones, so ten verbs need one button
- **Each hand says what it would do now,** in two to four words under the hand. It can be switched off
- **Lessons wait.** One step at a time, done when it has worked and not when a text was read. People in a lesson don't knock you out. The first visit goes through first steps and then the system that is on
- **The page of tools** changes the system, who's here, what everybody feels, time, minds, hits and the city, and adds people
- On a controller the cross holds next power (up), lesson (left), note (down) and minds (right). Freezing and starting over moved to the page of tools
- Pages are dark now, with one lit yellow button. The saffron belonged to the sunny city

## The scanned corner

- **People come from one measured body and one set of tools,** not from bought or scanned characters. Free scans of whole people with a license for a sold game didn't turn up, and one skeleton for all six keeps the animation simple
- **Our own cloth solver instead of Blender's.** Blender's gave weak folds and was slow. Ours takes about 12 seconds a garment
- **Light is baked, lamps only steer it.** It looks best for the least work per frame. The price is that lamps can't move

## The night city (M6)

- **Three techniques, one city.** Grown towers and signs, scanned people, forged props. The table is in `docs/NIGHT.md`. Undo per part
- **Smog, steam and a wet ground, but no falling rain.** The project says "no rainy neon night", and Alex's newer words ask for dark and neon, not for rain
- **Color only from signs, screens, a few painted things and the powers.** The city under them is gray
- **The build is a folder, not one file.** People, hands, props and surfaces are files beside `index.html`, because models and pictures inside the page would make it a third larger and slow to open. The private page holds the same folder
- **Models load without breaking the private page's rules.** Pictures inside a model go through an image element. `npm run check` plays the build under rules as strict as the page's
- **A small light over your shoulder on every face,** as strong as the light around it. Without it nobody had a face at night. Undo in `skinOf`, `src/render/real.ts`
- **Stands, and the post with the wheel, are gone during a lesson.** Undo in `show`, `src/app/main.ts`
- **Powers are made of sparks the graphics card moves,** up to 24,000, and each feeling moves in its own way. How each one moves is a table in `src/render/sparks.ts`. Ribbons stay for what has to be read: wires, threads and signs. Settings have Few, Normal and A storm
- **What you carry tints the edge of the view a third as much at night, and hardly your hands.** Color should be an accent, and it was a filter
- **Shade under people is worked out from nine capsules,** not from a shadow map. Night lamps are large, so their shadows are soft, and this costs no extra drawing. Undo in `beside`, `src/render/night-paint.ts`
- **People without a gun do something with their hands:** let them hang, pockets, crossed arms or a phone, and change every 19 seconds. It's only drawn, so nobody sees or hears less because of a phone. Undo in `IDLE` and `PHONE`, `src/render/people.ts`
- **The Listener wears ears and the Chorus a mask,** so both can be told from far away in dark clothes
- **The plinth in the vault is a machine that keeps a memory awake,** not a glowing block
- **Hair is drawn by code, not taken from a model.** Strips of strands grow out of the scalp in layers, each person with a cut of their own: gray combed back, a wet black bob, a bleached one with grown-out roots, short curls, cropped gray. Undo in `tools/scan/hair.py`
- **Clothes are tailored by code too.** The cloth falls by simulation, then gets the folds of wearing, and every seam, cuff, strap and button is laid on it as a piece of its own. Plates and straps keep about half their triangles, so a person near you has 65,000 to 100,000. Undo in `tools/scan/tailor.py` and `LEAN`, `tools/scan/people.py`
- **The sneakers are our own drawing.** The free ones had a real brand's stripes on them. Undo in `sneaker`, `tools/scan/shoes.py`
- **Goods in machines are brands of this city,** with names, flavors and prices that belong to it: a drink called MUTE, plugs against other people's thoughts, a train ticket to Yesterday. No real brand, and nothing that looks like one. Undo in `tools/forge/brands.py`
- **The light inside machines is a photo for one place to stand,** not worked out live. Highlights on cans don't move when you walk past, and in exchange a bottle looks like a bottle. Undo by leaving out `shine`
- **Two machines beside the drinks sell things:** snacks, and toys in capsules. Full recycling boxes stand next to them, as they do in Japan
- **Towers are built from copied parts,** because Alex asked for more polygons and sharper surfaces on them. Six kinds of fronts, each with its own frames, sills, balconies, railings, cooling units and pipes, drawn whole within 40 meters and as outlines to 180. They wear the street's photographs. Undo with the setting Towers on Plain, or per part in `PARTS`, `src/lab/art/grow/fronts.ts`
- **Windows on the towers mirror one picture of the city,** taken once from the middle of the map, so cars that fly past don't show in them. Undo in `mirrors`, `src/render/night-city.ts`
- **Signs color the wall they hang on,** each part by its four nearest. They are plain lamps without shadows. Undo in `glows`, `src/render/night-city.ts`

- **The face on the big screen is an android,** because Alex offered it and a mask of porcelain forgives what skin doesn't. The back of its head is a stack of white leaves with a light that reads through them, since its company keeps memories. Undo in `FACE`, `src/lab/art/grow/screen.ts`
- **It is a film, not a model in the game.** Blender's light on porcelain can't be had live at 60 frames a second. It costs 4 MB to download and 190 MB on the graphics card, a quarter of that with Sharpness on Fast
- **The big screens speak plain English,** in Bodoni and Jost, and the city's own script stays on the neon. Random blocks read as a fault. The picture no longer slips sideways either, for the same reason
- **The company in the tower is called the Registry on its screen,** as the situations already call it
- **Signs are painted twice as fine,** 4096 pixels for all of them. Undo in `pictureOf`, `src/render/dressing.ts`

## The square mile

- **The crossing is now the middle of a square mile.** Alex asked for it on 1 January, with room to fly up on top of the buildings. 15 by 15 streets, about 1,850 houses, 400 towers up to 325 m. The air goes to 400 m. Undo by leaving out `mile` in `src/content/area.ts`
- **You can land on every roof,** because drawing and rules read the same plan. Towers over 200 m have a lower roof close by to rest on, since lift carries you a bit over 200 m in one go
- **The barriers at the ends of the crossing's streets are gone,** and so are the painted towers behind them. You can walk out of it
- **Light out there is worked out when the map opens,** not baked. A bake of this size would take hours and a file the private page can't hold. It is a little simpler: no shadows of houses, only of cars, trees and bins
- **Four kinds of quarter,** so that you can tell where you are: glass and the tallest towers around the crossing and in two more places, homes, old streets full of signs in the north-east, and works with few lights in the south-west
- **Details come as you come near,** and the settings Building Detail and Prop Draw Distance move how near. Crowd Density sets how many people there are. Nothing was left out for speed
- **Ninety people walk the streets around you, wherever you go.** They are real minds, so powers and guns reach them. Whoever you leave behind, out of sight, becomes somebody else ahead of you, unless a power of yours holds them. Undo with `passers` in `src/content/district-people.ts`

- **Most cars fly, and a good third of the parked ones still have wheels.** The old taxi, van, coupe and tiny car stay, so the street has a past. Undo in `parkAlong`, `src/content/mile/cars.ts`
- **Traffic starts on High,** since Alex asked for more cars and has the computer for it. Medium and Low leave out cars in the air and detail sooner. Those that have landed always stay, because they are solid
- **Cars follow a clock, not rules of their own.** They don't swerve for a flying player, and you pass through those in the air as before. What stands on the ground is solid
- **Five lanes around the crossing are gone,** because they went through the towers of the square mile. Six higher ones over its two streets replace them

## Guns

- **The player can hold a gun, and has seven to choose from.** Alex asked to try one on 1 January and on the same day for a bigger roster, with powers still the better answer. The setting Firearms turns all of it off. The rules are in `src/sim/guns.ts`, the numbers in `src/content/guns.ts`, what each is made of and how it is held in `src/render/armory.ts`, the cards in `art/props`
- **Every gun has one job.** Pistol: none in particular, and easy. Revolver: armor, in two hits, and everybody hears it. Twin machine pistols: a lot at once, thrown away when empty, and no hand left for a power. Shotgun: moves people, opens locks. Carbine: bursts that climb, so aim low. Marksman's rifle: through armor, a body and half a meter of wall, and too heavy for an untrained hand. Dart gun: silent sleep for bare skin. A guard's gun: what it always was
- **Hold the gun button to choose.** `Z` or right on the cross, a fifth of a second. The world stops, shelves rush in, the gun you look at comes closer, and letting go takes it. A short press still draws and puts away. Undo in `reach`, `src/sim/guns.ts`, and `src/render/shelves.ts`
- **Rounds are free, loading isn't.** Every gun remembers how many it has left while it hangs on the shelf
- **Borrowed training brings the rifle closer.** There is no scope to look through. While you Listen to a trained mind the view narrows and turns slower. Undo with `zoom` in `src/app/main.ts`
- **Darts need bare skin.** On a guard only the neck from behind, from within 3 meters. The others forget what they were angry about before they sleep
- **The bullet goes where the barrel points, not where you look.** The dot shows it. Nothing is rolled behind your back: a miss is a hand that wandered
- **Listen steadies it.** Only a trained mind within 18 m helps, a helmet doesn't stop it, a Listener who shuts you up does
- **Four plates on a guard, each with its own count.** Under a broken one is yellow fiber, so you can see where to aim from across the plaza. A pistol needs about 8 hits in the chest for a guard and 3 for a bystander
- **The gun and Spike share a button.** With the gun in your hand it fires, put away it's Spike. No sixth thing to hold in mind
- **Keys:** `Z` or right on the cross takes the gun out, puts it away, and takes one from a fallen guard. `R` or X loads it. `R` does nothing else, and Minds on a controller moved to the page of tools
- **No guns during lessons**
- **Two hands on the gun, worked out by contact.** Alex's clip of 1 January showed a hand stuck to the side of the pistol. Poses with one number per finger can't hold a thing, so `tools/grip/solve.py` lays the palm on and bends each joint until it touches, for both guns and the magazine, into `src/assets/grips.json`. The left hand helps while it has nothing to do and lets go to cast, carry or load. It changes nothing in the aim. Delete `tools/grip`, `src/render/grips.ts` and `src/assets/grips.json` with the guns, but riding a guard uses them too
- **The guns are recordings, not synthesis.** Alex found the synthesized ones weak and left the method to Claude. Eight guns come from a free library, with several takes each and echoes from the walls that really stand there. The old sounds are beside the new ones on the listening page, and `src/listen/old-guns.ts` holds them in case Alex likes them better. 17 MB of WAV in `public/sounds`
- **Big guns boom.** Alex: "bigger guns like revolver and marksman rifle need a lower boomier thump". The shotgun got it too, as the third big one. Undo or deepen with `boom` and `speed` in `tools/bang/recipe.py`
- **Catching a bullet is a dull thump.** Alex asked for "a less colorful thump type sound for intercepting bullets", so the glassy ring is gone. It is beside the new one on the listening page. `stopped` in `src/audio/lucid.ts`
- **No paid library.** They would add closer microphones and more takes, and the free one is enough to judge by
- **Hits are dark and dry, not a fountain.** Sparks and splinters from armor, a small stain on cloth

## Bodies that fall

- **Fallen, thrown and held bodies are simulated,** each with joints, weight and muscles, because Alex asked for it on 1 January. Research, the trial of three libraries and how it works: `docs/RAGDOLL.md`. To go back: `git revert` of the commit that added `src/sim/doll.ts`
- **Our own solver, no library.** It holds joints tighter than Jolt and Box3D did on the same body, one seed gives one fall, and nothing has to load. It takes about three times as long as Jolt, which is fine for the eight or so bodies of a fight
- **The body decides where the person is.** From the fall until they get up, the rules follow the doll, so a shot at a leg hits the leg, and whoever slid down the stairs wakes up at the bottom
- **Hold takes the part you point at,** and it lifts the fallen too. Undo in `seize` and `bodyAhead`, `src/sim/limp.ts`
- **Anybody who falls more than about a floor goes limp,** pushed or not, and it hurts as if they were thrown. Undo with `TRIP`, `src/sim/people.ts`
- **No setting for it.** It's part of the rules, and a body at rest costs nothing

## Police

- **No stars. The police know what they are told.** A witness calls, and what gets through makes the threat grow: Disturbance, Dangerous person, Telepath, Threat to the city, Act of war. Nobody sees you, nobody comes. The rules are `src/sim/alarm.ts` and the numbers `src/content/alarm.ts`
- **What a caller feels is how they tell it.** Fear counts 1.7 times and may skip a step, calm is a false alarm and takes one back, longing forgets why they called. So every kit has a way to stop a call
- **Police who go silent are news too.** Knocking a squad out quietly buys time, and not for long
- **What you did decides who comes.** Fly, and a gunship comes a step early. Use powers on minds, and the officer wears a helmet
- **Every vehicle has one person inside, and no other brain.** Scared gunners pull back, calm ones hold fire, sad ones land. Pull them out with Hold, or ride them and drive
- **After 20 seconds without news the drawing fades,** about a step in 15 to 40 seconds
- **They hunt anywhere in the square mile.** Squads and tanks more than 110 m behind go home and new ones land near you. The gunship follows a street for five seconds after losing sight, so a corner is what shakes it off. Tried in `tests/chase.test.ts`
- **Off in lessons, in the demonstration and on the rooftop.** The setting Police turns it off everywhere. Wanted Level in the debug menu goes straight to a step, `?wanted=5` too
- **Vehicles hover** because the plaza has stairs and canals, and no street a wheel could use. Six models of our own, with no real maker's marks: `art/props/patrol`, `gunship`, `doorgun`, `hovertank`, `tankturret`, `tankgun`
- **To delete it:** `src/sim/alarm.ts` and `vehicles.ts`, `src/content/alarm.ts`, `src/render/vehicles.ts`, `src/audio/engines.ts` and `police.ts`, `src/ui/wanted.ts`, then what no longer compiles

## Ground that breaks

- **Every landing above 17 m/s breaks the ground, in every power system,** 11 with Hammer. That is a full leap or about 8 meters of falling. The width goes from 1.2 to 7 meters with the speed. The event is `crater` in `src/sim/world.ts`
- **It changes what you see, not what you stand on.** Nobody trips in a hole and no roof falls in, so no map can be broken by playing
- **With Hold or Push, a landing above 23 m/s knocks over whoever stands close.** It hurts little. `quake` in `src/sim/lucid.ts`
- **Hammer no longer brakes a fast fall.** From a tower you used to come down slower by throwing yourself down. Undo in `freeBody`, `src/sim/player.ts`
- **The last 14 places stay broken until you leave the map.** Environment Damage in the video settings lowers that to 8 or 4, with fewer chunks and plainer cracks
- **The camera doesn't shake for it.** The knees bend deeper and a controller rumbles
- **To delete it:** `src/render/craters.ts`, `crater-paint.ts` and `fracture.ts`, then what no longer compiles

## Walking, and what pops in

- **A foot stays where it lands.** The rules count steps, not meters, and a step is 0.62 m times the root of the speed: 0.7 m in a stroll, 1.3 m in a run. `src/render/gait.ts` moves a carrying foot back exactly as fast as the body goes ahead and holds it to its spot in turns. Before, feet went 0.6 m while the body went 1.6. `node tools/steps.ts` draws eight moments of a walk and measures how far flat feet slide
- **Sideways steps are half as long,** because legs that cross would turn a coat inside out
- **The wall around a roof was missing for whoever stood on it,** and came up only 3 m in front of them: parts are left out when seen from behind, and a parapet is seen from both sides. That was most of the popping on roofs
- **Nothing pops in, it grows.** Posts, sills and balconies grow out of their wall over the last sixth of the way while the glass stops painting them, parapets grow up from the roof, and cars, trees and hydrants from their foot. How far it all reaches stays as it was, since a MacBook has trouble with the crossing. On High, parts now reach 420 m instead of 320 and small things 900 m instead of 520. The settings are Building Detail and Prop Draw Distance. `node tools/pop.ts` measures how much of a picture changes at once
- **Whatever is hung up has something behind it.** `tests/looks.test.ts` checks it for air conditioners and street lamps
- **A bicycle that is ridden has whole chrome.** Rust sits in joints, under tubes and down by the wheels. Only the wreck rusts all over

## Day and night

- **The city has a day, and it starts at night.** Alex asked for a cycle, keys and a hazy sun on 1 January. `[` and `]` go through Dawn, Morning, Noon, Afternoon, Sunset, Dusk and Night, and the sun is seen moving there. How it works: Day in `docs/NIGHT.md`
- **24 minutes for a day.** The setting Day/Night Cycle has 48, 24 and 6 minutes, and Off. Night with the cycle off is the permanent night. To make that the default, set `start: 0` for `cycle` in `src/app/settings.ts`
- **Pale days, strong mornings and evenings.** By day the smog takes the color out of the city, so that signs and powers keep it. The setting Smog makes it thicker or thinner
- **The sun is live and the lamps stay baked.** Baking every hour would have needed the private page's whole space. To undo everything: `git revert` of the commits that added `src/render/day.ts`
- **No button on a controller.** All are taken, so the time of day is in the settings and the debug menu there

## Time trials

- **Eight trials, each from a marker in the Crossing's square mile.** Alex asked for them on 1 January. Use starts one, and a 3, 2, 1 follows while you hang over the marker, already flying. How they work: `docs/TRIALS.md`
- **A bar runs down past the medals.** One clock shows the time left, and the bar under it which medal that still buys
- **Gates restore Focus,** about what boosting there costs. Undo with `REFILL` and `LIFTED`, `src/sim/race.ts`
- **Bullet Time is allowed and never cheats the clock,** which counts your own seconds
- **The police stay out of it.** No trial starts while you are wanted, and nobody is sent while you race
- **You always race somebody.** Your best run flies along as a ghost, and before there is one, a sample run does. Two settings under Gameplay: Racing Line and Ghost
- **Courses name streets and roofs, not coordinates,** so they move along when the city is rebuilt, and `tests/trials.test.ts` flies each of them

## 2 January 2027: the crossing's mall

- **The mall is next after the station.** It was two floors of bare tiles with boxes for counters, and the skywalk leads straight into it
- **The escalator stands still.** A moving one would carry the player and everybody else, which is a rule and no prop. It says so on a red sign. To make it run, the steps would need a place in `src/sim`
- **Each shop has its own counter with its trade on it,** half done: a lamp in repair, a hat on its block, a television with its back off
- **The upper floor is a food court.** Hats, records and televisions don't fill a floor. Two counters with wax food, tables with seats on arms, a station for trays and two moles to ride on
- **The mall keeps the joke of yesterday.** "See you yesterday", the Yesterday Kitchen, the last train to Yesterday: people here sell memories, so the past is where things are. Signs are in Japanese and English, as Alex asked

## 2 January 2027: the skywalk over the crossing

- **The skywalk goes onto main with the mall.** A count of props per 8 m found none on it, and one new light and one check serve both
- **Things people leave there, no shops:** a fortune teller's table, a guitar without its player, binoculars, umbrellas to rent, a signpost whose last arm points to Yesterday
- **The strange one is a shrine for whoever digs below the city,** at the end of the west arm. Two stone moles in red bibs guard it. It costs nothing and explains nothing
- **Twenty-eight red paper lanterns hang around the hole over the crossing,** so that the ring is seen from the street and from the air. They are the one strong color up there
- **Light models share the corners of the whole ones** in a build, 12 MB less on the page. Sharing the pictures too would have saved 17 MB more, but then everything in sight would lie on the graphics card at full size

## 2 January 2027: the roofs of the crossing

- **Roofs come next,** since players fly and a count of props found the podiums, the garage's top deck and two low roofs almost bare
- **What people keep up there, not only machines:** homing pigeons, vegetables in fish boxes, washing, a tent of foil for somebody who wants to dream unheard
- **Real cooling towers replace three boxes with slits.** Two lattice masts have cupboards that say Now listening

## 2 January 2027: the parking house

- **The garage comes after the roofs,** since it had cars and little else. Six things: a drum kit and its amplifiers, a charging post, a machine that takes money, a car under a cloth and a robot that washes the floor
- **A band rehearses in two parking bays,** with towels on the drums and a pillow in the kick, so that nobody hears. Its name is The Quiet Loud. It's the strange one of the six, and the reason to walk up to level 1
- **Screens say what they are for in both languages,** and light what stands before them, since the garage is the darkest place of the crossing

## 2 January 2027: sidewalks of the whole city

- **Each district has its own sidewalks.** Ten kinds of things stood in all nine, in the same mix. Now there are 28, and a table says how often each comes: newspaper boxes and steam chimneys in Old Battery, trash cans of zinc in High Garden, Jizo statues in Lower Town, cable reels and tires in the Ironworks
- **Most of the 28 were there already,** in the crossing. Only eight are new, since each costs about 0.4 MB on the page. Alex asked for more detailed props wherever possible, and a walk through the city passes thousands of these
- **People need to get past.** Whatever is too deep for a sidewalk gives way to something flat, `SHALLOW` in `plan.ts`. `tests/walks.test.ts` walks every street

## 2 January 2027: the Memory Bank furnished

- **The break-in now shows what is being robbed.** The office on the plaza had desks and bare concrete. It has machines that take memories and pay them out, two chairs where they are taken, shelves, a break room with a fight over a pudding
- **Two thirds are things we already had,** from the Registry and the roofs, so the page holds only ten new files
- **Nothing stands in the ways in:** the pipe to the west window, the plank from the workshop, the duct, both doors upstairs. The thief of `tests/break-in.test.ts` still gets through with every kit
- **The plain blocks on the roofs are machines now,** with the same size, so every climb works as before
- **Felt screens stand between the desks upstairs.** They hide somebody who crouches, and nobody who stands
- **The test of a lie that sends a guard away now plays eight times.** It rested on one throw of the dice: before this change five of sixteen failed it, after it three

## 2 January 2027: the Registry furnished

- **Half town hall, half airport.** A hall 30 meters wide had one desk in it, and it's what you see first at the crossing after the streets. Now you walk in through a detector that asks for your memories, past a monument to the first one anybody kept
- **Thirteen things of its own,** and the rest is the Memory Bank's, since the two belong together. Card: `art/props/registry.md`
- **Only the monument glows hard.** The hall is 20 meters deep, and the eye needs one place to go
- **Listening desks, an index of cards, number machines** tell what the city does with memories, without a line of story. Undo in `REGISTRY`, `src/content/district.ts`

## 2 January 2027: what people do with the crossing's empty corners

- **Under the tower on stilts it never rains, so people sell there.** The square beside the start was bare stone. Now lamps, televisions, hats and records stand on shelves back to back, as if they fell off the mall, with bulbs and red lanterns over them
- **Somebody lives on the old house.** Three tents, a fridge, two massage chairs that look at the city, and a mole from the arcade that got away. It's a good place to land, and the cords hang high enough to fly under
- **Tomatoes on the market's roof,** for the stalls below, under two lamps on poles
- **The park is for those who forgot the way home.** It was hedges and fog. Now nine stone men with red caps stand along the hedge, four stone lanterns around the water, and tables for chess. The fog stays, since they look best in it
- **The mall's upper floor got what malls keep upstairs:** claw machines, a photo booth, seats at the rail. And behind the lifts, where nobody looks, somebody never went home
- All of it is made from things that existed, since the private page is nearly full. Undo in `STOOD`, `FLEA` and `BULB_CORDS`, `src/content/district.ts`

## 2 January 2027: a garden on the plaza

- **The garden was a slab with a square post for a tree.** Now a camphor tree stands there that is older than the city, with a rope of straw, and somebody left a memory in its hollow so that it isn't alone
- **Here people ask for things back.** The plaques at other shrines wish for luck. These say "My first kiss" and "Where I put the keys"
- **One light in the tree, two lanterns, three paper ones,** and the rest stays dark. It's the quiet corner between the market and the street
- **The robot rakes the gravel at night.** You can walk over it. A day when its rows really get disturbed would be nice, and would need gravel that remembers feet. Undo in `STANDS`, `src/content/block.ts`
- **The terrace beside the noodle bar is where the evening goes on.** Three tables stood in the dark there. Now it has a bar, a drum kit with amplifiers, a street musician's things, and bulbs and red lanterns on three cords. All of it was already made for the crossing, so it cost the private page nothing. The window to the kitchen stays free, since it's a way in
- **The noodle kitchen has things on its walls:** orders over the window, bottles, two fans, and a fridge, another shelf and vegetables below
- **Models are packed in steps of an eighth of a millimeter, not a sixteenth.** The garden put the page 2.4 MB over its limit, and this made room without taking anything away. Hands and guns keep the fine steps, since they're held up close
- **Behind the Memory Bank is where its goods go when nobody asks.** In front it buys and sells. At the back stands a pallet with jars of them, labeled "Lies" and "Promises", a sign says RETURNS, and across from it somebody's table offers to guess your thoughts, with nobody at it. All of it was made already for the crossing. Only the sign and the light are new

## 2 January 2027: a limit for video memory

- **Large pictures get a share, the nearest things first.** A thing used to fetch them at 8 meters and keep them for good, so a long walk filled the graphics card. Now what was seen longest ago gives its place to whoever is near
- **Nothing is made smaller for everybody.** Ultra has no limit. High, where it starts, holds 2 GB, about sixteen of the largest things at once
- **Pictures are opened beside the game,** one thing at a time, so that walking up to something no longer holds up a frame. They sharpen a moment after you arrive

## The city of 25 square miles

- **Rules instead of files.** A tile of 400 meters is worked out from its place when you come near. That costs 6 MB instead of 95 GB, and the whole city fits on the page. Undo means baking, place by place
- **Nine districts, not five,** since each costs one entry in a list. Alex's three examples are Canalside (Tribeca), High Garden (Chelsea) and Old Battery (the Financial District)
- **The square mile stays as it was,** in the middle, with its own plan. Time trials, police and lessons go on there
- **28 square miles of land in a harbor,** not a square that ends at a wall. Past the shore is water, and flying stops 300 meters out
- **Shops follow what was measured.** Each picks its trade by what stands near it, with factors from 533,000 real places. No real names
- **Signs are written, not painted.** Eight typefaces in one picture of letters, so that 300,000 shops can each have their own sign
- **Streets without a number in crooked parts,** numbers everywhere else, and South Streets below 1st
- **The map counts the shops in view,** since counting all of the city would take ten seconds. Undo with `tally` in `src/ui/citymap.ts`
- **Flying cars grow in and shrink away where their street ends,** at the edge of the mile, instead of flying into houses. Undo with `ENDS`, `src/content/mile/size.ts`
- **Streets are as full as their district.** Up to 160 people around you in Kagura, 90 in Midtown, 17 in Ironworks, and in the fullest parts they gather on the streets you can look down. The numbers are in `THRONG`, `src/content/city/walks.ts`, and Crowd Density turns all of them up or down
- **Travel to a street ends on its sidewalk,** looking down its longer side

## Landmarks in the city

- **The Loop and The Crown stand in the square mile,** before Alex has picked, since both change the skyline and both have a hall a mission could use. To take one out, delete its entry in `LOTS`, `src/content/mile/lots.ts`
- **Floating Garden is the third,** north of the crossing. Flying is what Alex likes best so far, and its garden has a hole of 26 meters to fly up through
- **The Twist is the fourth,** east of the crossing. The gap between its halves turns as it rises, so flying up through it from the lobby to the sky is a way of its own, past five bridges and a cloud of glass leaves
- **All six are in,** since Alex said so on 2 January. Hung House is open underneath, and its escalators lead flyers through the glass belly into a hall of twelve floors. Ten Thousand Rooms has alleys with lanterns between its shafts. Its open room can only be seen through the window so far
- **Room for them came from the landmarks' own files:** surfaces that the night city already has aren't sent twice, light goes in steps of 3.5 percent, and the boxes for the rules are packed to a quarter
- **Ten more are drawn,** 2 January. Alex: "put them in the game and design 10 more". Each has a block of its own in the square mile, so nothing has to move later. Night Ship, Moon Cage, Tollgate and White Sail go first, since each does something no house in the city did: a pool in the sky, a walk up to the moon, a road through a house, and colors one sees from everywhere
- **Houses around the newer towers may be 1.6 times as high** as around the first six. By the old rule, a third of the middle would have stayed under 60 meters
- **The Stack, Standing Forest, Eightfold and The Cocoon follow,** and around them houses may be 2.2 times as high. At 1.6, no ordinary tower in the square mile would have passed 211 meters, and at 3 one couldn't see The Stack from the next street
- **Eightfold's highest ledge has openings in all four sides,** so a flyer lands there and looks down at the golden weight. The Cocoon's tip is open web, and one drops through it into the Silk Room
- **The Pair and Willow are the last two.** The bridge of The Pair is open in the middle of its lower floor, so one can fly in or straight through. Willow is an open net around four pods, and one flies between its strands
- **Room for those two came from all sixteen files:** Zstandard instead of zlib, directions in steps of 9 hundredths, and the boxes of light in steps of 4.7 percent
- **Moon Cage is a radio station that caught the moon,** and the moon glows by itself. Lit by lamps from outside it was a gray ball that nobody would have seen from the next street
- **A place the game needs moves to another yard when a landmark takes its block,** as the batting center did for Hung House. Undo in `src/content/mile/plan.ts`
- **Each has a strange way in.** One of the three holes in The Loop's floor has no glass, so you fly up into the hall from below. The Crown's club has a door to the ledge with the eagles
- **Towers around them are lower,** within 300 meters, so that they can be seen from the street and the air
- **Skyline, the time trial, is 3 to 4 seconds shorter for each medal,** because lower neighbors make it faster
- **No Off in their setting.** They would still be solid, and nobody should fly into a tower they can't see

## 2 January 2027: what the crossing has, in the whole city

- **19 more kinds of things on sidewalks and in alleys, and no new file.** The detailed props of the crossing stood on one map corner out of 576. Now a district gets those that fit it: claw machines and meal tickets in Kagura, fish tanks, stone lanterns and New Year pines in Lower Town, jars of memories in Old Battery, a fridge and a bookshelf for everybody in High Garden, pallets in the Ironworks
- **Parks, shrines, markets and playgrounds got theirs too,** in `src/content/mile/places.ts`: wishing walls where three wire fences stood for them, rows of stone men, moles to ride, fortune tellers at the gates, a whole row of machines at the fairground
- **Tents only where an alley is wider than three meters.** Kagura's and Lower Town's are one meter wide
- Undo in the tables of `src/content/city/sidewalks.ts` and in `places.ts`

## Speed

- **Nothing was taken out of the picture.** Graphics Quality has six levels, and High is the game exactly as it started before, so only who chooses another level sees a change. Alex asked for the lists first, and the coordinator said to go ahead with defaults left alone
- **A level sets fifteen options and leaves the others.** Crowd Density stays out, because it only applies after a restart. Texture Quality is in, and its Low saves a little more after a restart
- **Low and Lowest keep the light in the haze and a still reflection.** Without them the street was dark and flat, which is another game and not a lower setting
- **No setting for shadows of what moves.** Switching them off gave under 1 ms, and that was before the crowd's shadows became one draw each
- **A far person is about three draws, not ten, and looks exactly as before.** Alex allowed the push on 2 January if nothing looks different without choosing a faster setting. One draw for a whole body moved a few dozen pixels a picture, on hair and where layers meet. So its parts are drawn in runs in the file's order with the hair between them, and the pictures match main's to within what main differs from itself. The numbers are in `docs/SPEED.md`
- **Lighter far people are a setting, Character Detail,** and not the default. Low draws each in one piece, with a third of its triangles from 20 m and a tenth from 45 m, and a sixth in its shadow. Performance, Low and Lowest choose it. Undo with `bodies` in `src/app/settings.ts`
- **Shadows of the nearest bodies keep every triangle.** By day a lighter outline left a patch of light on a guard's hip
- **The check draws with the Mac's own chip on a Mac.** In software its browser part never finished there
- **What it was measured with, and what is left:** `docs/SPEED.md`

## 2 January 2027: a railway you can ride

- **The Loop Line, over the streets around the crossing.** Alex liked the train that waits in the station and asked for more real city things. That one never leaves. This one runs, on steel legs over four streets, 130 meters out from the middle
- **The same cars, and doors that open.** No new model was needed, so it adds nothing to the page but code
- **You can do with it what you'd want to:** ride on the roof, walk from car to car, jump off at full speed and keep it, fly alongside. Being hit by one costs four points of health for each meter a second and throws you off the track
- **People ride too,** about thirty in the train and eight on the platform. Only the train nearer to you has them, since nobody can look into both
- **No ticket and no gate.** A barrier between a player and a train is no fun
- **The view turns with the car in a corner,** by the same angle and no more. Without it you'd look out of another window after each corner
- **Two time trials moved a little** so that nobody has to fly through a beam: Street Level goes under the track, Free Fall ends over it
- **Buses gave way** on those four streets, and the flying cars that used to stop there stay parked
- To take it out, empty `TRAINS` in `src/content/rail.ts` for the trains alone, or revert its commit for all of it

**Streets that work like a real city's,** 2027-01-02. Alex: "feel free to do more real city stuff like that and we can always pare back as needed"

- **Cars drive and stop at red, and everybody on foot crosses at once.** That's what a crossing like this is known for. Undo: Street Traffic in the settings, or `streets` at `CROSS` in `src/app/main.ts`
- **People walk over the crossing itself now,** corner to corner too. Until today their ways ended at its rim, and the place where the game starts was the emptiest in the city. Undo the last loop in `src/content/mile/walks.ts`
- **A car hurts, and it doesn't wait for you.** It throws you out of its way at three quarters of what a train does. Cars that always stop would make the road a sidewalk
- **Cars that used to land at the curb of those streets stay parked,** since they'd come down on those that drive. On all other streets they still come and go
- **The police turn all lights red** while one of their vehicles is out, so tanks and patrols don't drive through moving cars
- **Pigeons, and guards hear them take off.** A city without animals looks like a set. They also show you how loud you are. Undo `roosts` at `CROSS` in `src/app/main.ts`
- **Window washers and glass elevators on the walls.** Alex likes real city things and likes to fly, and nothing lived between the awnings and the roofs. Undo `hoists` at `CROSS` in `src/app/main.ts` and `climbers` in `src/render/mile-streets.ts`
- **An evening chime that stops the street.** It costs the page next to nothing, it says who owns this city without a word, and it's the one moment in which a telepath can walk past everybody. The melody is our own, not the song that towns in Japan use. Undo `speaker` at `CROSS` in `src/app/main.ts`
- **Somebody lives behind the windows, and you overhear them.** The rooms were finished but empty. It needs no new files, since the people are the four from the street. A single thought shows without a button, because whoever hangs at a window on the thirtieth floor should find out by accident. Undo: `moveIn` in `src/render/rooms/plan.ts` for the people, `voices.indoors` in `src/app/main.ts` for the thoughts
- **Bushes far away have half the triangles.** The crossing was 2,000 over its limit, and the limit stays where it is. Their leaves cover 97% of what they did

**Powers that grow,** 2027-01-02. Alex: "start weaker; fewer types of keepsake and multiple powers scale on the stats". All of it in `docs/GROWTH.md`

- **Flight has to be earned now.** Alex made it the step change of Leap. It takes 30 gloves and 30 watches, or fewer with rare ones. Undo for one player: Power Growth on the Gameplay tab. For everybody: take `strength` out of `CROSS` in `src/app/main.ts`
- **Level 10 is how the powers were before.** So everything that was tuned until today stays right in the middle, and lessons, rooms and time trials stay there
- **A power's level is the mean of two stats.** So a lot of one kind carries a power over the middle even if the other is behind, and nobody gets stuck looking for the last kite
- **Only the main city has Keepsakes.** Alex wants Manhattan as a sandbox, and there everything is at the top
- **Some 110 more of each kind than anybody needs.** The last hundred would be a chore
- **Finding changes a street for good,** as a filter over its own colors. Alex ruled out paint that stays
- **Lightning goes from person to person,** never from the hand, and carries the feeling along
- **Saved twice,** in the browser and on the private page, since Alex plays on two computers
- **Flight tops out at 72 m/s instead of 55,** at Tempo 20, and level 10 stays at 34. Alex, 2 January 2027: "flying top speed could also stand to be a little higher (but scale with power that you build up over the course of the game)". Past 34 a turn grips better, the view widens and the wind gets louder
- **A Platinum medal per time trial,** for upgraded flight. Gold is measured at level 10 and gets easy with more Tempo, which is the reward, so those who have grown need a goal too. Flying everyone at the same speed would have taken away what they earned



## 2 January 2027: building sites

- **Seven, on lots that were only parking,** so no house had to go and every street keeps its front
- **Drawn by code alone.** The private page has 1.7 MB of room left, and a crane is straight lines anyway
- **Wood, steel and raw concrete, and one color per site:** the light strip on its crane. The rest of the color comes from what hangs on the hook
- **The load never changes.** Swapping it would pop, and a crane that lifts the same tree forever is funnier
- **Both ends of the load are open.** One can fall off, and that's the point of riding it

**Notes from playing offline,** 2027-01-02. Alex left clips from the PC with the 5090. The headlights went to the performance pass, these are the other glitches

- **Roofs and ramps are slopes now.** The rules knew only upright boxes, so a leaning roof was stairs of 25 cm. A box can have a leaning top now. That also makes the spiral ramp in Tollgate walkable
- **The white thing in The Twist is a bridge again.** Up close it was a blank plank with paper-white leaves the size of a door. It has a wooden deck, stone edges and warm lines of light, and the leaves are smaller and turn from gold to silver on their way up. Undo in `tools/landmarks/towers/twist.ts`
- **Six towers had floors lying in one plane,** not only White Sail's carpet. `tools/landmarks/flicker.ts` finds them
- **The rings of landing pads keep two pixels of width** however far away they are, and pale as much as they grow
- **Steel far from the middle of the map** compared pixels by numbers that were too coarse there. Relief finer than a pixel now blurs what is mirrored instead of sparkling
- **A broken pixel turns black before the glow sees it.** One of them could bloom into a white blob on Windows, and never did in the cloud
- **Street trees have bark with furrows,** twice as fine as before, at the same number of triangles
- **Nothing far from the crossing shakes anymore.** Shaders counted every corner from the middle of the map. Three kilometers out that is half a millimeter off, more than a label's height over its parcel, so labels came and went with every step. They count from the eye now, see `docs/WORLD.md`
- **Puddles on high roofs mirror the sky.** They showed a picture taken 16 m over the crossing, so towers stood in them that aren't there
- **The red bridge spans the whole pond** and its ends stand on the path. Its legs stand in the water, and the middle is high enough to go under
- **Where guards think you are isn't shown.** Alex: "more distracting than helpful right now I would remove for now". Last Known Position on the Gameplay tab brings it back, and `start: 1` at `known` in `src/app/settings.ts` does for everybody
- **Flight tops out at 72 m/s instead of 55,** at Tempo 20, and level 10 stays at 34. Alex, 2 January 2027: "flying top speed could also stand to be a little higher (but scale with power that you build up over the course of the game)". Past 34 a turn grips better, the view widens and the wind gets louder
- **A Platinum medal per time trial,** for upgraded flight. Gold is measured at level 10 and gets easy with more Tempo, which is the reward, so those who have grown need a goal too. Flying everyone at the same speed would have taken away what they earned

**The color of powers,** 2027-01-02. Alex: "birthday cake / sprinkles color scheme and not as neon vibrant ink drenched colors", and "different lead colors". The whole of it in `docs/VIVID.md`, The colors

- **One color leads in everything a power throws,** and no two leads are neighbors on the wheel. A power that grows into another stays near it: magenta runs through the silver of flight, and green goes cold when bullets stop
- **The color of a feeling gives way to the color of the power.** Whoever a Stream fills runs over in ultraviolet, whatever they feel. Two codes at once were the reason for three hues. Undo `INK_OF` in `src/render/vivid.ts`
- **Sparks do the work and ink is an accent,** after Alex saw it the other way around. Four of five sparks have the lead color and the fifth is another neon. Leap and Bullet Time got sparks of their own, since ink had carried them alone

## 2 January 2027: water around the city and through it

Alex: "add water bodies to the edge of the map with a few features (e.g., lighthouses, an airport, a harbor) and think about where it would make sense to have rivers flowing through the city for more variety"

- **Rivers separate districts.** The first plan cut through them, and Alex wanted them "cleanly separated across the rivers". So the districts moved, not the rivers
- **No canals between the rivers.** They were in for an hour. Alex: "it doesnt make a ton of sense to have them from a city design point of view". Borders there follow streets now and zigzag by whole blocks
- **Five lighthouses, each another kind,** so one knows which shore one sees. Their light turns at different speeds, as real ones do
- **The airport lies on an island** and not on land, so its runway doesn't need a hole in the city. Planes come over the sea
- **Everything is built by code.** It costs the page a few kilobytes, and boxes and picture can't differ
- **Lamps have streaks in the water.** The mirrored picture holds only what is large, and a river at night is known by its lamps
- **Swimming, and no drowning.** The game starts without flight, and the weak Leap doesn't promise a way over a quay. So you swim with your head over the water, Sprint is faster, and nothing in the water hurts. A fall, a dive or a crash into it is always a splash and never costs health
- **Out at any wall.** Swim against a quay and hold forward, or jump, and you climb hand over hand over the railing. It needs no power and no focus. Ladders hang beside the lamps and show that it works, but nobody has to find one
- **The tide brings you back.** More than 50 meters from land, swimming toward it gets faster, so the farthest way back takes about a minute. Nobody gets set back on a shore by a black screen
- **Open: other people in the water.** Whoever you throw in lies on the bed under the surface. They should float, and be fished out

Undo one place: take its line out of `REGIONS` in `src/content/city/shore/index.ts`


**Neon that wakes up with progress,** 2027-01-02. Alex: "start neon on the buildings desaturated and randomly re-saturate them as progress grows". How it works: The neon wakes up in `docs/GROWTH.md`

- **Progress counts levels, not Keepsakes.** By number of Keepsakes, Flight would come at a tenth of the way and the city would still be gray. By levels every find shows at the start, and the last color comes with the last level. Undo in `progress` in `src/sim/growth.ts`
- **Each sign wakes whole.** Half a color on all of them would be a slider. One red sign in a white street is a find
- **The big screens stay in color from the start.** The Registry bought everybody's, and its screens are where it went. Undo: `wake` in `growScreen` in `src/lab/art/grow/boards.ts`
- **Nobody is told,** as Alex wants. Only the debug menu has a switch, City Neon

## 2 January 2027: building sites

- **Seven, on lots that were only parking,** so no house had to go and every street keeps its front
- **Drawn by code alone.** The private page has 1.7 MB of room left, and a crane is straight lines anyway
- **Wood, steel and raw concrete, and one color per site:** the light strip on its crane. The rest of the color comes from what hangs on the hook
- **The load never changes.** Swapping it would pop, and a crane that lifts the same tree forever is funnier
- **Both ends of the load are open.** One can fall off, and that's the point of riding it
**Faster on the 5090,** 2027-01-02. Alex: "see what we can scale back most productively", "we can very safely pare back how many there are". Numbers in `docs/SPEED.md`

- **Traffic Density starts at Medium,** which is 55% of the flying cars. They are still seen from as far as 1,200 m, since rows of lights over the avenues make the skyline and a far car is now 30 triangles. Undo: `start` of `traffic` in `src/app/settings.ts`
- **Ultra keeps everything.** It sets Traffic Density to High and Reflections to Full
- **Reflections leave out far people and props.** Wet ground blurs them to nothing. Undo: Full
- **The street's mirror fades out between 45 and 75 m up.** The same picture that windows use takes over, and side by side nobody could tell
- **Headlights are light and no longer two cones.** The bright rings in Alex's clip came from a broken number at the cones' rims, and even unbroken the cones showed where they overlapped. New: light on the road in front of a car, which costs two triangles
- **Whoever chose a level of Graphics Quality gets what it means today.** Otherwise Alex's saved High would have kept the old number of cars. Single options changed by hand stay as they are

## 2 January 2027: Manhattan's landmarks, bridges and far shores

- **Eleven landmarks first, by shape and not by fame.** They are the ones that the skyline or a street view can't do without. The list of what's missing is in `docs/MANHATTAN.md`
- **The far shores stand on their own numbers,** real outlines and heights of Brooklyn, Queens, the Bronx and New Jersey, cut down to blocks. Nobody can land there, so they cost one draw each and no rules
- **Bridges end at the far bank.** They can be walked and flown around, and no cars run on them yet
- **Liberty is there and has no place in the travel list.** Flying out to it is the better way to find it
**Doors and elevators,** 2027-01-02. Alex: "let's add interactable doors wherever we intend the player to go into an interior, also do some elevators (the elevators can instantly teleport you where you're supposed to go no need to make the player go in them)". All of it in `docs/DOORS.md`

- **Elevators don't wait.** The doors open as you look at them, and one press puts you on the next floor. No fade before it, only the picture coming back after
- **Doors are built when the game starts,** from the numbers that say what blocks the way. So no tower had to be baked again, and the page grew by no files
- **Glass and not wood at the street.** You see the lobby from outside, which is why one wants to go in
- **Revolving doors are gone in the game.** One walked through them like through ghosts. They stay on the landmarks' own page
- **Fast bodies burst doors open.** A door that stops somebody at 20 meters a second would be a wall
- **The covered market, the garage and the shops inside the mall stay open.** They have no fronts in real life either
**The glass of the opening,** 2027-01-02

- **Panes of the other world hang in the wrecked room.** They show the same flat whole, by day, with trees where the crossing is. Alex's twist is that magic reaches other dimensions, and here it's in plain sight before anybody has said a word. Undo: empty `GLASS` in `src/render/flat.ts`
- **The health bar stays away in the opening** until the first hit, since nothing can hurt you before
- **Elevators by rule, not by hand:** the famous houses and the tallest of every 260 meters, 286 in all, so that a roof is never more than a few blocks away. They stand on the sidewalk like a subway elevator does, and the map shows them as arrows
- **A wall asks the neighbor as it is built, not the city's number for it.** Alex flew through houses with whole walls missing. The data says one height for each neighbor, its highest roof, and a wall was left away up to there even where the neighbor steps back: 18,200 of 45,000 houses had a hole. `pack.ts` now measures what really stands before each wall, and `node tools/manhattan/walls.ts` looks for holes, turned outlines, missing roofs and storeys in the air in 8 seconds, without drawing
- **Leaning fronts lean.** The map data draws One Vanderbilt and the like as parts whose tops slope for 300 meters. They were drawn as tents, which made Alex's stone spikes. Now they're glass planes with a line at every floor (`leaning.ts`), and steps for what is solid and for the far view
- **Parks have pavilions.** All buildings in Central Park are real, but the scan saw treetops over them and made storeys of those, and they wore the fronts of apartment houses. Now the city's height counts, and they have brick, green windows and sloped roofs (`pavilion.ts`)
- **Undersides** for parts that stand out over nothing, such as the deck of 30 Hudson Yards
- **Flying starts gently from a hover, and builds.** Alex, 2 January 2027: "you're a little too nimble from rest and I would like a little less acceleration when you're stationary in air so you can maneuver a bit and more easily land on stuff". What you want is capped by what you have: `EASY` and `HARD` in `src/sim/flight.ts`. At full strength a push of a quarter second went 10 m and now goes 1, the same at every level, and Sprint is the strong push. You also stop shorter at low speed, brake when you lean back, and the button for down slows over the last meters. The top speed stays. Rejected: a walking mode for the air, which is one more thing to press
