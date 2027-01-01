# Battlefield artwork

The game loads local WebP sheets from `web/art/`. Keep the folder beside `art.js` when copying the playable page. No server is required.

## 3D models

People, animals, buildings, trees and the land itself are 3D models, defined in code and rendered to sprite sheets by the programs in `tools/figures/`. All use the game's own camera: 30 degrees down, sun from the upper left.

| Path | What |
|---|---|
| `tools/figures/render.cpp` | People, deer, dog, hens, wild animals, and the goat with its mill: posed bodies, clothes, tools and weapons |
| `tools/figures/build.sh` | Renders them all, about 15 minutes on 4 cores, into `web/art/people/`, `web/art/nature/` and `web/people.js` |
| `tools/figures/buildings.cpp` | Buildings, with real walls, frames, rafters and tiles inside |
| `tools/figures/build-buildings.sh` | Renders them all, about 3 minutes, into `web/art/buildings/` and `web/buildings.js` |
| `tools/figures/trees.cpp` | Trees, grown branch by branch and then given leaves or needles |
| `tools/figures/build-trees.sh` | Renders them all in under a minute into `web/art/nature/` and `web/trees.js` |
| `tools/figures/land.cpp` | Ground, rocks, gold, stone, cliffs, bushes, small plants and birds |
| `tools/figures/build-land.sh` | Renders them all, about 3 minutes, into `web/art/nature/`, `web/soil.js` and `web/land.js` |
| `tools/figures/plants.h` | What trees and land share: growing, rock shapes and ray tracing |
| `tools/figures/cards.py` | The pictures on the start screen's cards, in `web/art/cards/`, put together from screenshots of the game and two soldiers rendered large |
| `tools/figures/turntable.py` | Films every model turning once round, about an hour, into `web/art/turn/` |
| `tools/figures/fire.py` | The looping flames and smoke in `web/art/fire.webp` |

Each person has 5 facings, mirrored to make 8. Deer have all 8, because their long shadows cannot be mirrored. Riders (`s24`–`s26`) are a person and a horse posed together by `rider()`; the page draws the shadow under them. Siege machines (`s37`–`s39`) are built by `siege()`, with two of `figure()`'s people as their crew: frames 0 to 4 of the blow wind the machine up and 5 to 7 let go, and in its fall `wreck()` drops every timber to the ground. They are rendered at 2.5 instead of 3.5, as they are three times the size of a person. The fall of someone struck down is a sheet of its own (`-fall`): 8 frames, ending with the body on the ground. `pack.py` leaves a sheet alone when its rendered frames are missing, so one animation can be redone without the rest. The goat, beam and stone of the mill are one model in 128 steps of a full circle. The spy balloon, with its villager and gun, is one model in 64 steps.

Each building has 7 stages: 10%, 50% and 100% built, 10%, 50% and 100% destroyed, and rubble. `web/buildings.js` also lists where each stage burns, where its flags fly and where its chimneys smoke; the page animates those. Shadows of buildings and trees have sheets of their own, so that they lie on the ground under everything else. The first sheets load before play; the rest follow in the background.

Walls are drawn one tile at a time. `wa0`–`wa15` are the sixteen ways a piece can join its neighbours (1: +x, 2: -x, 4: +y, 8: -y), `wa16` and `wa17` the short pieces that join a wall to a tower, `lad0` and `lad1` the ladder on either visible face. The four that turn a corner (5, 6, 9, 10) carry a round tower, made by `drum()`, with a ladder of its own, `lad2`. A gate is modelled for a wall running along x and along y, shut and open (`gatex`, `gatexo`, `gatey`, `gateyo`). `wall` is a corner put together for the turntable.

To add a building, write its function in `buildings.cpp`, name it in `main`, then add the name to `build-buildings.sh`, `pack_buildings.py`, `turntable.py`, `NAMES` in `web/art.js` and the list in `web/turn.js`.

### Trees

Every kind is also rendered felled (`log0`–`log13`), fallen to the left and to the right: with its crown, stripped to the trunk, and as the last short log.

There are 14 kinds, each grown three times: oak, spruce, beech, silver birch, elm, Scots pine, weeping willow, poplar, copper beech, apple in blossom, dead oak, rowan, field maple and hazel. The simulation only knows that wood stands on a tile. `grows` in `web/art.js` picks the kind from the map seed and the position, so that forests form groves and willows stand by the rivers. A stump matches the bark of its tree.

### Land

The ground is eight patches that repeat without a seam: grass, dry grass, meadow, dirt road, cobbles, river bank, water and bare rock. Each is modelled blade by blade and stone by stone, and carries the height of every spot. `web/ground.js` lays them over one another by that height, so that grass grows over the edge of a road and pebbles show through shallow water. It lights the hills, scatters plants, and lays town streets into the ground as they appear. It works in pieces, first what is in view.

The patches are kept in `web/soil.js` because the page reads their pixels, which browsers forbid for picture files when the game is opened straight from disk.

The simulation makes the hills (`raise_hills` in `sim/world.blood`), so that they are the same for both sides. People walk over them at the usual pace. Buildings need nearly level ground, and nothing crosses a cliff. Fords are tile 7: water shallow enough to show the river bed, joined to the main road by a worn trail.

Birds are for looks only (`web/birds.js`): rooks, doves and geese cross the map, a buzzard circles a hill, and some fly up when a tree falls.

Wild animals are for looks only too (`web/wild.js`). Each has three sheets in one: standing (12 frames), walking (8) and running (8), in 8 facings. An alligator's third set is swimming, sunk so far into the ground that only its back and eyes show. To add one, write its function in `render.cpp`, name it in `wild`, call it from `animal`, add the name to `build.sh`, `pack.py`, `turntable.py`, `rest` in `web/art.js` and the list in `web/turn.js`, and say where it lives in `web/wild.js`.

### Turntable

The Models button, or a click on the portrait of whatever is selected, opens the turntable (`web/turn.js`). Each film is one VP9 WebM of a full turn with a key picture every second, so that dragging can wind it to any angle.

## Memory

Unpacked, the sheets come to over 500 MB, more than Chrome will keep on the graphics card at once. `web/art.js` therefore cuts each frame from its sheet when it is first drawn and sends only frames to the card. Sheets and frames that have been idle longest are dropped beyond a fixed allowance (`SHEETS` and `CUTS`).

The ground, the icons and the small painted sprites are canvases made with `willReadFrequently`, which keeps them in main memory. Without it they live only on the graphics card and turn black if it resets.
