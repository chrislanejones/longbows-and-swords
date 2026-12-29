# Battlefield artwork

The game loads local WebP sheets from `web/art/`. Keep the folder beside `art.js` when copying the playable page. No server is required.

## 3D models

People, animals, buildings and trees are 3D models, defined in code and rendered to sprite sheets by the programs in `tools/figures/`. All use the game's own camera: 30 degrees down, sun from the upper left.

| Path | What |
|---|---|
| `tools/figures/render.cpp` | People, deer, and the goat with its mill: posed bodies, clothes, tools and weapons |
| `tools/figures/build.sh` | Renders them all, about 15 minutes on 4 cores, into `web/art/people/`, `web/art/nature/` and `web/people.js` |
| `tools/figures/buildings.cpp` | Buildings, with real walls, frames, rafters and tiles inside |
| `tools/figures/build-buildings.sh` | Renders them all, about 3 minutes, into `web/art/buildings/` and `web/buildings.js` |
| `tools/figures/trees.cpp` | Trees, grown branch by branch and then given leaves or needles |
| `tools/figures/build-trees.sh` | Renders them all in under a minute into `web/art/nature/` and `web/trees.js` |
| `tools/figures/turntable.py` | Films every model turning once round, about an hour, into `web/art/turn/` |
| `tools/figures/fire.py` | The looping flames and smoke in `web/art/fire.webp` |

Each person has 5 facings, mirrored to make 8. Deer have all 8, because their long shadows cannot be mirrored. The goat, beam and stone of the mill are one model in 128 steps of a full circle.

Each building has 7 stages: 10%, 50% and 100% built, 10%, 50% and 100% destroyed, and rubble. `web/buildings.js` also lists where each stage burns, where its flags fly and where its chimneys smoke; the page animates those. Shadows of buildings and trees have sheets of their own, so that they lie on the ground under everything else. The first sheets load before play; the rest follow in the background.

To add a building, write its function in `buildings.cpp`, name it in `main`, then add the name to `build-buildings.sh`, `pack_buildings.py`, `turntable.py`, `NAMES` in `web/art.js` and the list in `web/turn.js`.

### Trees

There are 14 kinds, each grown three times: oak, spruce, beech, silver birch, elm, Scots pine, weeping willow, poplar, copper beech, apple in blossom, dead oak, rowan, field maple and hazel. The simulation only knows that wood stands on a tile. `grows` in `web/art.js` picks the kind from the map seed and the position, so that forests form groves and willows stand by the rivers. A stump matches the bark of its tree.

### Turntable

The Models button, or a click on the portrait of whatever is selected, opens the turntable (`web/turn.js`). Each film is one VP9 WebM of a full turn with a key picture every second, so that dragging can wind it to any angle.

## Painted sheets

Gold and berry bushes use three columns and two rows. The grass texture is tiled under a seeded terrain layer that supplies colour variation and blends into roads and riverbanks.

## Source prompts

These original sheets and the meadow texture were generated with the built-in image generation tool, then encoded as WebP. The sheets use transparency. New generations can differ in framing, including the space between sprites.

### grass.webp

Square tileable seamless texture for an original realistic isometric medieval strategy game. Orthographic straight overhead aerial view of a gently mottled fine meadow grass sward in early summer, field of view 12 meters square. A rich natural mix of mid moss green and muted olive grassy meadow with soft patches of slightly lighter yellow-green dry tips, tiny clover and very sparse hints of warm earth beneath. Fine irregular short grass blades grouped in little tufts, painterly naturalistic texture with visible fine grain, very even moderate value, diffuse soft daylight, no cast shadows, no vignetting. Quiet ground texture suitable as a background under units, not busy. No horizon, no trees, no features like rocks, flowers or trails, no grid, no writing. Seamlessly repeating on all edges.

### resources.webp

Original small map resource sprites for a realistic historical strategy game. Landscape transparent RGBA sprite atlas. EXACTLY 3 equal width columns and 2 equal height rows. Six distinct fully isolated small objects, one per cell of this grid, all entirely visible and centered in their own cell, with ample transparent space between. No text, people, borders, platforms or backdrop. Sharp highly detailed naturalistic prerendered miniatures. Consistent orthographic isometric camera from high above, 30 degrees downwards. Warm afternoon light from upper left, dark shadows. Top row: three different small low squat rocky outcrops made up of angular weathered dark grey rocks with lots of very obvious shiny rich yellow-gold ore chunks and thick bright metallic golden veins woven through them, and a little gravel at their base. Each outcrop is twice as wide as tall. Bottom row: three different low dense rounded bushes of leafy brambles bearing very visible clusters of ripe red berries peppered across each bush, sunlit medium green leaves with dark green shadows. Each bush is twice as wide as tall. Nothing else.
