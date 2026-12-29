# Battlefield artwork

The game loads local WebP sheets from `web/art/`. Keep the folder beside `art.js` when copying the playable page. No server is required.

## People and buildings

Villagers, soldiers and buildings are 3D models, defined in code and rendered to sprite sheets by the programs in `tools/figures/`. Both use the game's own camera: 30 degrees down, sun from the upper left.

| Path | What |
|---|---|
| `tools/figures/render.cpp` | People: posed bodies, clothes, tools and weapons |
| `tools/figures/build.sh` | Renders them all, about 15 minutes on 4 cores, into `web/art/people/` and `web/people.js` |
| `tools/figures/buildings.cpp` | Buildings, with real walls, frames, rafters and tiles inside |
| `tools/figures/build-buildings.sh` | Renders them all, about 3 minutes, into `web/art/buildings/` and `web/buildings.js` |
| `tools/figures/fire.py` | The looping flames and smoke in `web/art/fire.webp` |

Each person has 5 facings, mirrored to make 8. Each building has 7 stages: 10%, 50% and 100% built, 10%, 50% and 100% destroyed, and rubble. `web/buildings.js` also lists where each stage burns. Shadows have a sheet of their own, so that they lie on the ground under everything else. The first sheets load before play; the rest follow in the background.

To add a building, write its function in `buildings.cpp`, name it in `main`, then add the name to `build-buildings.sh`, `pack_buildings.py` and `NAMES` in `web/art.js`.

## Nature

Trees and resources use three columns and two rows. The grass texture is tiled under a seeded terrain layer that supplies colour variation and blends into roads and riverbanks. Deer, the goat and its mill are drawn in code.

## Source prompts

These original sheets and the meadow texture were generated with the built-in image generation tool, then encoded as WebP. The sheets use transparency. New generations can differ in framing, including the space between sprites.

### trees.webp

Transparent background RGBA landscape sprite sheet for an original high detail realistic medieval strategy game, EXACTLY 3 equal columns x 2 equal rows, 6 isolated full grown forest trees, one centered in each cell, all complete, spaced apart, with wide clear transparent margins between individual trees. No lettering, gridlines, humans, grass platforms, ground or cast shadows. Detailed realistic prerendered cutout miniature trees, with visible branching textured trunks and root flares. Orthographic isometric camera looking DOWN by 30 degrees, see canopy tops. Early summer northern European woodland, warm sunlight striking from upper left, rich deep forest green shadowed boughs, clusters of tiny leaves sunlit on top. Naturalistic asymmetrical silhouettes with gaps. Top row from left to right: wide mid-green gnarled English oak, tall irregular deep green Norway spruce, lime green rounded leafy beech tree. Bottom row: tall narrow silver birch, dense dark green wide oak, tall irregular Scots pine with distinct layers of blue-green needles. Every tree stands separately, no overlap. Fill each cell.

### grass.webp

Square tileable seamless texture for an original realistic isometric medieval strategy game. Orthographic straight overhead aerial view of a gently mottled fine meadow grass sward in early summer, field of view 12 meters square. A rich natural mix of mid moss green and muted olive grassy meadow with soft patches of slightly lighter yellow-green dry tips, tiny clover and very sparse hints of warm earth beneath. Fine irregular short grass blades grouped in little tufts, painterly naturalistic texture with visible fine grain, very even moderate value, diffuse soft daylight, no cast shadows, no vignetting. Quiet ground texture suitable as a background under units, not busy. No horizon, no trees, no features like rocks, flowers or trails, no grid, no writing. Seamlessly repeating on all edges.

### resources.webp

Original small map resource sprites for a realistic historical strategy game. Landscape transparent RGBA sprite atlas. EXACTLY 3 equal width columns and 2 equal height rows. Six distinct fully isolated small objects, one per cell of this grid, all entirely visible and centered in their own cell, with ample transparent space between. No text, people, borders, platforms or backdrop. Sharp highly detailed naturalistic prerendered miniatures. Consistent orthographic isometric camera from high above, 30 degrees downwards. Warm afternoon light from upper left, dark shadows. Top row: three different small low squat rocky outcrops made up of angular weathered dark grey rocks with lots of very obvious shiny rich yellow-gold ore chunks and thick bright metallic golden veins woven through them, and a little gravel at their base. Each outcrop is twice as wide as tall. Bottom row: three different low dense rounded bushes of leafy brambles bearing very visible clusters of ripe red berries peppered across each bush, sunlit medium green leaves with dark green shadows. Each bush is twice as wide as tall. Nothing else.
