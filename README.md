<h1 align="center">
  <img src="docs/longbows-and-swords.png" width="760" alt="Longbows &amp; Swords — Built with Blood">
</h1>

<p align="center">
  <strong><a href="https://longbows-and-swords.vercel.app/">Play on Vercel</a></strong>
  · <a href="https://github.com/chrislanejones/longbows-and-swords">GitHub</a>
  · <a href="https://codeberg.org/chrislanejones/longbows-and-swords">Codeberg</a>
</p>

A small Age of Empires II-style RTS: lead the British or the French against the computer. The whole game
(map, pathfinding, economy, combat, fog, AI) is written in [Blood](https://github.com/anomalyco/blood) and
compiled to WebAssembly. JavaScript only draws, plays sounds and passes on clicks.

Open `web/index.html` in a browser. No server needed.

![A British village with a timber-framed Town Centre, farms and an archery range](docs/village.webp)

## Rules

- Every battle opens by asking which map and which side you want, then how hard the computer should play. It takes the other side.
  There are five steps. Easy: a handful of raiders about every six minutes. Moderately Easy: a few more, a little sooner. Medium: small raids every five, and they go home again. Moderately Hard: bigger ones every four, with a catapult or two. Hard: everyone it has, every three.
  You can change this in the menu in the middle of a battle.
- **Two Rivers** has open country between the towns and a river across each far corner. **The Great River** runs between
  the towns, and its three fords are the only way across. On **Islands** each town
  has an island to itself, with everything it needs, and small islands out at sea hold more gold. Each battle lays the land out afresh:
  rivers, fords, lakes, hills, woods, the road, gold, stone and berries all move. **Restart** keeps the same land.
- Start with five villagers, a slinger to scout with, and no buildings. Build the Town Centre first, then houses for population.
  Your settlers can see all the land round their camp until the Town Centre stands. It stays on the map after that.
- The beaches of Islands have crabs, lobsters and mussels for villagers to gather on foot; a dock takes them in, as a mill or the town does.
  Each home island also has one shipwreck on its shore, with 500 gold in it. Send a villager to salvage it, and put a mining camp close by.
- Only Islands has the **Dock** (150 wood). It stands in the water against the shore, and looks much the same for both sides. It builds four ships.
  The **Fishing Ship** (75 wood) nets shoals and brings the catch to the dock. The **Transport Ship** (125 wood) carries ten people, horses
  or machines: right-click it to board, then right-click the far shore to land. The **Galley** (100 wood, 30 gold, Second Age) shoots arrows at ships
  and at whoever stands near the shore. The **Cannon Galleon** (200 wood, 150 gold, Fourth Age) has a great gun that outranges towers and castles. Only arrows and stones can hit a ship, villagers mend them, and everyone aboard a sunken transport is lost.
  The computer fishes too, settles the gold islands, and lands its raiders on your beaches.
- Food comes from berries, deer, fish and farms; wood from trees; gold from mines; stone from
  the pale rocks near each town. A mining camp takes both gold and stone.
- The land has hills to cross, cliffs that block the way and rivers with fords less than a foot deep.
  Wading is slow. Buildings need nearly level ground.
- Two villagers can work one farm.
- Villagers struck at work fight back, then return to it: farmers with pitchforks, everyone else with a dagger.
- The **Menu** button, or **Esc**, stops the battle and opens the menu: restart, new battle, resign, models, controls and
  settings (sound, keys, game speed, scrolling), plus diplomacy, trade and scores. Settings are remembered. **P** pauses without the menu.
- **Models** shows every person, building, animal, tree and rock on a turntable. So does a click on a portrait.
- First Age: axemen and slingers, the same on both sides. The Second Age (500 food) is the only upgrade, and the Town Centre goes on training meanwhile:
  axemen become swordsmen, slingers become archers and light riders become mounted swordsmen. Longbows reach further; crossbows hit harder but reload slower.
- The **Archery Range** also trains the **Javelin Thrower** in the Second Age (35 food, 35 wood, no gold). Arrows hardly hurt him and he makes short work
  of archers, on foot or on horseback, but he cannot stand up to blades.
- Knights join the barracks in the Second Age: plate armour and a two-handed sword, slow and dear, but the best fighter there is.
- The **Stable** trains cavalry: light riders with a spear in the First Age, who become mounted swordsmen in the Second, when horse
  archers join them. All are quick and run archers down, and none is any good against buildings.
  The Third Age adds the **Lancer** (90 food, 65 gold): his first blow after a run hits more than twice as hard.
- **Walls**, gates and towers are on their own page of the villager's menu, once the Town Centre stands. Drag to lay a line of wall
  (5 wood a piece); it turns one corner, fells the trees in its way, and has a ladder halfway along. Wherever a wall turns, a round tower stands on the corner. Any piece can have another for 5 wood.
  Right-click a wall to send people up: everyone on foot can climb and walk along the top, archers and slingers shoot further from there,
  and those above are harder to hurt. Horses cannot climb. Whoever stands on a piece that falls comes down with it, and is hurt.
- A **gate** opens for its own side and nobody else. A **tower** is built from stone (100, and 50 wood; you start with 100), shoots by itself, holds five villagers, slingers or archers, and has stairs
  to the walls that meet it. Both can be set into a wall that is already there. Soldiers shut out by a wall break through it.
  The computer builds towers, but no walls.
- Drummers (barracks) and monks march with the army but strike nobody. Soldiers near a drummer strike a quarter faster in battle.
- A tree comes down after five strokes of the axe. Its wood is then cut from the trunk where it lies.
- The Second Age brings the **Blacksmith** (150 wood). He works out better weapons and armour for the whole army, one thing at a time and
  without holding up the Town Centre: blades, arrows (for towers and castles as well), mail against blades, and shields against arrows.
  Each adds 1, and 1 more with a second step in the Third Age. An easy rival never builds one, the next two learn the first steps, the hardest two everything.
- The Second Age also brings the **Siege Workshop** (200 wood), for both sides. Its **Battering Ram** (140 wood, 50 gold) breaks any building
  and hardly feels arrows, but cannot touch people, and swords make short work of it. Its **Catapult** (150 wood, 90 gold) throws a stone that
  hurts every enemy where it lands and none of your own, but not anyone right beside it. The **Trebuchet** (220 wood, 150 gold) waits for the
  Third Age: it outranges every tower and castle, and throws at buildings only. The **Cannon** (150 wood, 200 gold) waits for the
  Fourth: its ball breaks walls from afar, hurts people too, and flies too fast to dodge. Each machine has a crew of two, a man and a woman. All four are slow, cannot climb, shelter or be converted, and
  villagers mend them for wood. The two easiest rivals build none, a medium one a ram at a time, a moderately hard one two machines, a hard one up to four.
- The Third Age (800 food, 150 gold) brings the **Castle** (250 stone, 100 wood). It shoots three arrows at a time at three different enemies,
  further than any archer, and shelters twenty villagers, slingers or archers, who shoot too. Only a hard rival builds one.
- The **Fourth Age** (1000 food, 400 gold) is the last step. It opens the Wonder, and one thing more to work out in each kind you have, all
  beside one another: **Champions** in the barracks and **Barding** in the stable give swordsmen and knights, and everyone on horseback, a quarter
  more health; **Marksmen** in the archery range shoot a quarter faster; **Masonry** in the Town Centre spares all your buildings a quarter of
  the harm; **Siege Engineers** make the machines strike a quarter harder; and **Fervour** has monks convert in two thirds of the time. Only
  the two hardest rivals get this far, and late.
- The **Wonder** (800 wood, 400 gold, 400 stone) is a cathedral, one to a side. Once it has stood for ten minutes, its side has won. Both sides
  see it and the time left, no peace outlasts it, and the rival marches on it. If it falls, the next one starts from nothing. The two hardest
  rivals raise one of their own after some fifty minutes.
- The Third Age also brings the **Monastery**. Its monks heal whoever is hurt nearby, and convert
  enemies: right-click one, or let a monk see to those who come close. It takes 5 seconds of preaching, longer for knights and
  riders, and he then rests for half a minute. Buildings, balloons, other monks and people on a wall cannot be converted.
- Every Town Centre has a dog, which barks at strangers, and hens, which run from everyone. They are for looks only.
- Each kind of country has its own wildlife: alligators on the river banks, ducks on the water, boar and foxes in the woods, hares
  in the meadows, and goats on the high ground. They shy away from people, cannot be hunted, and are for looks only.
- The pointer shows what the right button will do, and lights up and names what it will do it to. A near miss still counts.
- The panel in the corner is sorted under tabs: Village, Army and Defence for a villager, People and Upgrades for a building, Orders for
  soldiers. Z, X and C change the tab, and Q W E R A S D F press its buttons. Each shows its price, or what it is still waiting for.
  The barracks, range and stable pass orders on to your blacksmith.
- With nobody selected, right-click to go to that spot, or hold the right button and drag to pull the map along.
- Whoever stands behind a tree or a building shows through it, outlined in their side's colour.
- Anyone inside a building slowly heals, one point of health a second.
- Villagers can garrison the Town Centre (15), barracks, archery range and stable (10 each), and towers (5). From inside they throw rocks,
  or shoot arrows in the Second Age. The computer does the same when raided.
- The Town Centre can also work out four upgrades for your villagers: steel axes, sickles and iron picks make them a third faster at wood,
  food and gold, and a wheelbarrow lets them carry 15 instead of 10 and walk a little faster. It does one at a time, and none while
  it advances to the next age, but villagers can be trained all the while. The computer uses them too.
- Homes built side by side grow into a town, each for the price of a house. Every fourth one is an apartment house with room
  for 10. Now and then one is a chapel or a school, and the homes behind it get more floors. Drag with the house in hand to
  lay rows, up to 10 by 10.
- Houses hold 5. Mark out a block from 3 × 3 up to 9 × 9 and villagers build it house by house, with cobbled alleys
  between. Trees in the way are cleared first. Roads run from each block and building to the Town Centre.
  Blocks of 6 × 6 and up have more apartments, in the middle. The population limit is 600 (100 for the computer).
- The Town Centre can launch a spy balloon (100 wood, 50 gold), some 800 years ahead of its time and held together by patches, with a villager and a hand gun aboard.
  It circles the Town Centre first, while everyone below wonders what on earth it is, then flies over everything and scouts by itself. You can tell it where to go, but it steers badly, and the lookout's shots
  nearly always miss. Archers bring it down in two shots, slingers in three; blades cannot reach it. Each side gets two per match.
  The pilot keeps clear of bows, towers and castles: when he sees one he turns away, even from an order, and scouts elsewhere.
- **B** rings the town bell: every villager runs to the nearest shelter. Ring again and they go back to their jobs.
- You win when every enemy building is gone, or when the computer surrenders. They give up once about 80% of their town
  and army is lost. If that happens to you, the game stops and asks: fight on, or forfeit.

- **Diplomacy**, in the menu: ask your rival for a truce (five minutes) or friendship (ten, renewed while goodwill lasts).
  They agree if they fear you or like you; gifts and trade make them like you. Break your word and they will not talk for three minutes.
  In peace nobody attacks, and you can **trade**: 100 of anything buys 60 of theirs, or 80 from a friend.
- The **Town Centre** grows with the Ages: a plain timbered hall at first, then stone arches and a short tower, then the bell tower, and dressed stone with turrets in the Fourth Age.
- When a battle is over, **Look over your land** puts the results away, so that you can wander about and take a picture.
- **Save** and **Load**, in the menu: three slots, kept in your browser. The little disc beside the Menu button saves with one click, each battle in a slot of its own. A save only opens in the version of the rules that made it.
- The game also saves by itself, every two minutes and when you leave the page, and offers that battle on the first screen. It can be
  turned off in the menu's settings. Saves are in the browser's IndexedDB; nothing leaves the device.

## Layout

| Path | What |
|---|---|
| `sim/defs.blood` | Costs and combat numbers: tune the game here |
| `sim/world.blood` | Map generation, A* pathfinding, fog |
| `sim/sim.blood` | The 20 Hz step |
| `sim/treaty.blood` | War, truce, friendship, trade and gifts |
| `sim/ai.blood` | The computer opponent |
| `sim/api.blood` | What the page can call |
| `web/art.js` | Sprites |
| `web/ground.js` | Ground, hills and streets |
| `web/birds.js` | Birds |
| `web/pets.js` | The town's dog and hens |
| `web/wild.js` | Wild animals, and where each kind lives |
| `web/cursor.js` | The pointers and their pictures |
| `web/music.js` | The soundtrack: ten tunes and the band that plays them |
| `web/sound.js` | Battle sounds, voices and drums, all computed in the browser |
| `web/turn.js` | The turntable |
| `web/art/` | People, buildings, land, trees and fire. See [artwork notes](docs/artwork.md) |
| `web/menu.js` | The battle menu and its settings |
| `web/saves.js` | Saved battles |
| `web/hud.js` | HUD stone, oak, parchment and map frame, also drawn in code |
| `tools/figures/` | The 3D models of people, animals, buildings and trees, and their renderers |
| `web/game.js` | Input, rendering and HUD logic |
| `web/realm.js` | Built output: the wasm as base64 |

## Build and test

Needs Blood 0.0.26, clang and `wasm-ld`.

```sh
tools/build.sh                              # sim -> web/realm.js
(cd sim && blood test)                      # rules tests
node tools/simulate.mjs build/realm.wasm 8  # eight AI-against-AI matches on Two Rivers
```
