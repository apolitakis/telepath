# What others have learned

Read before M0, 2026-12-31. Each point says what it changes here.

## Casting in first person

- **Freeze the hand, not the camera.** Avowed pauses the weapon for a moment on contact, tuned per weapon, then lets it speed through. Its team moved the shake from the camera to the interface, because camera shake disorients in first person ([Obsidian on Avowed](https://gamedeveloper.com/art/what-obsidian-entertainment-learned-making-avowed-a-first-person-fantasy-game), [PC Gamer on its hit stops](https://pcgamer.com/games/rpg/if-youve-been-worried-about-avowed-not-looking-punchy-enough-obsidians-combat-designer-has-a-hitstop-animation-superpower-that-might-reassure-you)). *Here:* a hit holds the hand and the target for a few frames. The world and the view keep moving.
- **A cast that fails needs its own animation.** Weak weapons bounce off strong enemies in Avowed. *Here:* a helmet that shuts you out makes the hand recoil, so no message has to say so.
- **Effects in first person sit in the middle of the screen,** so they need more detail and less size than in third person. *Here:* a cast is a thin bright line with a burst at the far end, and the near end stays clear of the crosshair.
- **Soft aim help** lines players up without taking the skill away. *Here:* minds are caught by the nearest angle, a little wider on a controller.
- **Weak at the start reads as bad.** Avowed's team worked on how the weakest attack feels first. *Here:* Spike comes before every kit.

## Powers over minds

- **Linking people is the most open-ended power in Dishonored 2,** and the hardest to test. Its best uses came from linking to a decoy and hurting the decoy ([Game Informer](https://gameinformer.com/b/features/archive/2016/05/09/breaking-down-the-new-and-enhanced-powers-of-dishonored-2.aspx)). *Here:* Wire goes further when you are the decoy and feel it too.
- **Possession has no price in the parts we read about,** so it is mostly travel. *Here:* your body stays behind, and the host's wounds reach you.
- **Testers combined powers in ways Arkane hadn't predicted** ([GamesRadar](https://www.gamesradar.com/uk/dishonored-2-testers-are-already-combining-powers-in-ways-arkane-hadnt-predicted)). *Here:* powers change the five parts of a mind and never each other, so combinations come for free.

## Minds you can read

- **Seeing builds up.** In Splinter Cell: Blacklist a signal grows while you are in view, faster the more of you shows. View cones are shaped like a coffin, sharp ahead and weak at the sides ([Tommy Thompson](https://gamedeveloper.com/design/bringing-balance-to-stealth-ai-in-splinter-cell-blacklist)).
- **Sound travels through doors, not walls.** Its guards measure along the way sound would walk. *Here:* hearing uses the same map as walking.
- **Guards say what they noticed,** from vague to exact, and remark on a missing colleague. *Here:* short barks, plus posture and where the head turns.
- **Things remember when they changed.** A light that went out five seconds ago is suspicious, five minutes ago isn't. *Here:* that is the "remembers" part, and it lasts half a minute.

## Color

- **Each place owns its colors and shapes** in Expedition 33, whose art director joked about wanting a realistic SpongeBob ([Creative Bloq](https://www.creativebloq.com/3d/video-game-design/clair-obscur-expedition-33s-art-director-jokes-how-he-wanted-to-make-a-realistic-version-of-spongebob)). Its team drew on Art Deco, theater sets and circus ([ArtStation Magazine](https://magazine.artstation.com/2025/05/sandfall-interactive-clair-obscur-expedition-33-art-blast/)). *Here:* odd, large, theatrical shapes over correct small ones.
- We found no technical breakdown of its lighting. Bounced color baked in Blender is our own bet.

## In the browser

- **WebGPU in Three.js is still slower for many separate objects.** One test measured 9.7 ms of processor time a frame against 4.5 ms for WebGL, and a first frame five to ten times slower ([Three.js forum](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)).
- **The private page** allows mouse capture, sound and full screen only from a click.

## The three questions M0 had to answer

| Question | What we found | Answer |
|---|---|---|
| Collision: Rapier 0.21 | 4.3 MB. 0.08 ms a move, 0.003 ms a ray. Its walker stuck on our stairs with all four settings tried | Our own. The block is upright boxes, so a small solver does it, starts at once and gives the same result everywhere |
| Paths: Recast 0.44 | 1 MB and 0.6 s to start. Good paths, but it answers with a path to the wrong place when it can't get there | Our own grid over the same boxes. Doors open and close in it without rebuilding |
| Drawing: WebGPU | Not measured by us, because cloud machines have no graphics card. The forum's numbers above speak against it, and nothing we plan needs it | WebGL2. Decide again with the engine in M5 |

## Which engine for the 5090

Read for M5, 2026-12-31. The comparison is in the proposal, linked in `docs/PROGRESS.md`.

- **Unreal 5.9** came out on 10 December 2026. Many moving lights with real shadows (MegaLights) are [production-ready since 5.8](https://irendering.net/lumen-vs-path-tracer-unreal-engine/), and Claude can work in the editor through [an experimental plugin](https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available)
- **Unreal 6** comes [without Blueprints and Actors](https://www.unrealengine.com/news/an-update-on-blueprints-and-the-path-to-ue6). Unreal 5 stays supported meanwhile. *Here:* rules in plain C++, and as little as possible in Actors
- **Money:** free until a game earns $1 million, then [5% of the rest](https://www.unrealengine.com/news/whats-changing-in-the-unreal-engine-eula-with-5-9)
- **Unity's HDRP** is [in maintenance, with no new features planned](https://unity.com/topics/render-pipelines-strategy-for-2026)
- **Godot** has path tracing only in [NVIDIA's own version](https://ziva.sh/blogs/godot-ray-tracing)
