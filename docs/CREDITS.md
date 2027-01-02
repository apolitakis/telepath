# Credits

Everything in the game that somebody else made, and where it came from. All of it may be sold as part of a game. CC BY needs the name, so those names go on the game's own credits screen too. The others are here so that the origin of every file is known.

## Needs the name (CC BY 4.0)

| What | Where it's used | Who |
|---|---|---|
| Props from Amazon Berkeley Objects: fan `B07XGQ9RM3`, bin `B07YPTDRLV`, cart `B07TFQM3JZ`, steps `B07WQ4P35G` | `p_*` in `src/lab/art/scan/assets`, made lighter and repainted | Amazon.com, with the dataset by Matthieu Guillaumin, Thomas Dideriksen, Kenan Deng, Himanshu Arora (Amazon.com), Jasmine Collins and Jitendra Malik (UC Berkeley). `amazon-berkeley-objects.s3.amazonaws.com` |
| Leak and grime masks from Asset Library | Two of the three channels of `grime.webp` | Petar A. Mavrodiev. npm `com.mavrodiev.asset-library` 1.4.0 |

## Free of conditions (CC0)

| What | From |
|---|---|
| Surfaces `brick_wall_10`, `castle_brick_07`, `grey_roof_tiles`, `corrugated_iron_02`, `weathered_brown_planks`, on the houses of the districts | Poly Haven, `dl.polyhaven.org` |
| Surfaces `Bricks060`, `Concrete008`, `Concrete028`, `Concrete034`, `DiamondPlate001`, `Fabric019`, `Fabric031`, `Marble012`, `Metal009`, `Metal041A`, `PaintedPlaster004`, `PaintedWood009C`, `Plastic010`, `Rubber004`, `Tiles132A`, `Wood048` | ambientCG, by way of npm `com.mavrodiev.asset-library` 1.4.0 |
| Bark `bark_brown_02`, `bark_platanus`, `sakura_bark`, on the grown trees of Manhattan, in `art/bark` | Poly Haven, `dl.polyhaven.org` |
| Surfaces `clean_asphalt`, `rock_face_03` | Poly Haven, by way of the same package |
| Surfaces `concrete_pavement_02`, `large_floor_tiles_02`, `plaster_grey_04` in 2K, and `covered_car` | Poly Haven, `dl.polyhaven.org` |
| Cloths `poly_wool_herringbone`, `rough_linen`, `denim_fabric_05`, `jogging_melange`, in gray, on the people | Poly Haven, `dl.polyhaven.org` |
| Surfaces of the landmark towers, 27 of them in `art/landmarks/surfaces`, each under its own name there | Poly Haven, `dl.polyhaven.org` |
| Props `metal_stool_03`, `hanging_industrial_lamp`, `potted_plant_01`, `potted_plant_02`, `planter_box_02` | Poly Haven, by way of npm `fitout-assets` 1.2.0 |
| Rooms behind the windows: `hotel_room`, `childrens_hospital`, `lythwood_lounge`, `combination_room`, `st_fagans_interior`, `wooden_lounge`, `fireplace`, `anniversary_lounge`, `phone_shop`, `colorful_studio`, `hospital_room`, `reading_room`, `gym_01`, `comfy_cafe`, `vintage_measuring_lab`, `cinema_lobby` | Poly Haven, by way of the public `kubric-public` bucket, `assets/HDRI_haven` |
| The human body: base shape, targets, skins, eyes, lashes, shoes and skeleton, in `public/people` | MakeHuman and MPFB (Data Collection AB, Joel Palmius, Jonas Hauquier), by way of npm `ara3d-data` 1.4.0 and PyPI `anny` 0.6.2 |
| The android on the big screen, `public/screen/android.webp`: the shape of its mask, its lashes and brows | The same MakeHuman files. Everything else on it is our own, from `tools/screen` |
| The bodies in `src/lab/art/forge/people` | MakeHuman's base mesh and shape targets, CC0 since 2020. Skeleton, weights, clothes and skin are our own, from `tools/forge` |
| Every gunshot, and most of what hands do to a gun, in `public/sounds` | The Free Firearm Sound Library by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney (Still North Media, 2014), by way of `github.com/buddingmonkey/FreeFirearmsSFXLibrary`. Also at `opengameart.org/content/the-free-firearm-sound-library`. Which folder became which gun: `tools/bang/recipe.py` |
| Stone, steel, dishes, cloth, straps and punches under the bullets, in `public/sounds/hands.flac` | Kenney, Impact Sounds and RPG Audio, by way of npm `game-sound-effects` 0.2.6 |
| Brass cases on the ground, in the same file | Anthousai on Freesound, 337234, 337235 and one more, by way of the same package |

## Data that the city was planned with

Counts only, in `docs/CITY-DATA.md`. Nothing of the data itself is in the game: no names, no outlines, no places.

| What | From |
|---|---|
| Places, buildings, parks and street furniture of Manhattan and Tokyo, release 2026-12-16 | Overture Maps Foundation, overturemaps.org. Buildings and base map contain data from OpenStreetMap contributors (ODbL), places from Meta and Microsoft (CDLA Permissive 2.0) |

## Maps

Manhattan is built from open data: building footprints, heights, years, curbs, trees, streets, signals and the outlines of neighborhoods from NYC Open Data (City of New York, free to use), the laser scan of 2017 through NOAA Digital Coast (public domain), and shops, stations, streets and the names of neighborhoods from Overture Maps (CDLA Permissive 2.0 for places, ODbL for what comes from OpenStreetMap: © OpenStreetMap contributors). `tools/manhattan/pull.py` and `city.py` name every set. The mix of stores in the other city was counted from Overture too, without names.

## Code

| What | Where it's used | From |
|---|---|---|
| The fit of AgX, the curve that turns light into picture | `src/lab/art/forge/finish.ts` | Troy Sobotka's AgX, in the fit by Benjamin Wrensch (MIT, `iolite-engine.com`) |

## Fonts (SIL Open Font License)

The signs are drawn from Dela Gothic One, Zen Maru Gothic, DotGothic16, Yuji Boku, Yuji Syuku, M PLUS Rounded 1c, Noto Sans JP and Noto Serif JP, the words on the big screens and the claim below them from Jost and Bodoni Moda, and the goods, posters and labels also from Anton, Bebas Neue, Kaisei Decol, Mochiy Pop One, Pacifico, Reggae One, Russo One, Shippori Mincho B1, Yuji Mai and Zen Antique, by way of npm `@fontsource`. The signs of the landmark towers also use Zen Kaku Gothic New, Limelight, Poiret One and Rampart One. Only pictures and outlines of the letters are in the game, no font files. The landmark page carries one small cut of Dela Gothic One for the towers' names, `src/landmarks/names.woff2`.

Manhattan's street plates are drawn while you play from Overpass (Delve Fonts, after the letters of American road signs) and Inter (Rasmus Andersson), whose files are in `src/render/island`.

The lettering of the city's shop signs, `public/screen/letters.webp`, is drawn from Noto Sans JP, Dela Gothic One, Reggae One, Yuji Boku, M PLUS Rounded 1c, DotGothic16, M PLUS 1p and Zen Antique.
