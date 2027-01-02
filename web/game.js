// The page: reads flat tables from the Blood sim (WebAssembly), draws them, and sends orders back.
'use strict';
{
const $ = id => document.getElementById(id);
const N = 88, HOME = 16, STRIDE = 24, TICK = 50;
const K = { VIL: 1, SWORD: 2, AXE: 3, SLING: 4, ARCH: 5, FLY: 6, KNIGHT: 7, DRUM: 8, MONK: 9, TOWN: 10, HOUSE: 11, MILL: 12, LUMBER: 13, MINE: 14, FARM: 15, BARR: 16, RANGE: 17, FLATS: 18, STABLE: 19, TREE: 20, GOLD: 21, BUSH: 22, DEER: 23, RIDER: 24, HARCH: 25, HSWORD: 26, WALL: 27, GATE: 28, TOWER: 29, CASTLE: 34, WONDER: 40, CHAPEL: 30, SCHOOL: 31, AGE: 100, AXES: 101, SICKLES: 102, PICKS: 103, BARROW: 104, AGE3: 105, AGE4: 114, CHAMPS: 115, MARKS: 116, BARD: 117, MASON: 118, ENGIN: 119, FERVOUR: 120, BLADES: 106, ARROWS: 108, MAIL: 110, SHIELDS: 112, SMITHY: 35, SHOP: 36, RAM: 37, CAT: 38, TREB: 39, ABBEY: 32, STONE: 33, DOCK: 41, FISHER: 42, FERRY: 43, GALLEY: 44, FISH: 45, JAV: 46, LANCE: 47, CANNON: 48, GUNSHIP: 49, SHELL: 50, WRECK: 51 };
const NAME = { 1: 'Villager', 2: 'Swordsman', 3: 'Axeman', 4: 'Slinger', 5: 'Longbowman', 6: 'Spy Balloon', 7: 'Knight', 8: 'Drummer', 9: 'Monk', 10: 'Town Centre', 11: 'House', 12: 'Goat Mill', 13: 'Lumber Camp', 14: 'Mining Camp', 15: 'Farm', 16: 'Barracks', 17: 'Archery Range', 18: 'Apartments', 19: 'Stable', 20: 'Tree', 21: 'Gold mine', 22: 'Berry bush', 23: 'Deer', 24: 'Light Rider', 25: 'Horse Archer', 26: 'Mounted Swordsman', 27: 'Wall', 28: 'Gate', 29: 'Tower', 30: 'Chapel', 31: 'School', 32: 'Monastery', 33: 'Stone', 34: 'Castle', 40: 'Wonder', 35: 'Blacksmith', 36: 'Siege Workshop', 37: 'Battering Ram', 38: 'Catapult', 39: 'Trebuchet', 41: 'Dock', 42: 'Fishing Ship', 43: 'Transport Ship', 44: 'Galley', 45: 'Fish', 46: 'Javelin Thrower', 47: 'Lancer', 48: 'Cannon', 49: 'Cannon Galleon', 50: 'Seafood', 51: 'Shipwreck', 105: 'Third Age', 114: 'Fourth Age', 115: 'Champions', 116: 'Marksmen', 117: 'Barding', 118: 'Masonry', 119: 'Siege Engineers', 120: 'Fervour', 106: 'Sharpened Blades', 107: 'Steel Blades', 108: 'Fletching', 109: 'Bodkin Points', 110: 'Chain Mail', 111: 'Plate Armour', 112: 'Studded Shields', 113: 'Iron Shields', 100: 'Second Age', 101: 'Steel Axes', 102: 'Sickles', 103: 'Iron Picks', 104: 'Wheelbarrow' };
const BLURB = {
  1: 'Gathers, hunts, farms and builds.', 2: 'Heavy blade. Cuts through archers and buildings.', 3: 'Cheap fighter, good at breaking buildings. Becomes a swordsman in the Second Age.',
  4: 'Cheap stone-thrower. You start with one: send it scouting. Becomes a longbowman in the Second Age.', 5: 'Outranges the French crossbow. Useless against buildings.',
  6: 'Some 800 years early, and falling apart. Scouts by itself, steers badly and hardly ever hits anything. Archers shoot it down with ease. You get two a match, so use them wisely.',
  7: 'Plate armour and a sword for both hands. Slow and dear, but beats anyone face to face.', 8: 'Never fights. While there is a battle, soldiers near the drum strike a quarter faster.', 9: 'Heals whoever is hurt nearby, and converts enemies: right-click one, or let him see to those who come close. Then he rests for half a minute.',
  10: 'Trains villagers, works on upgrades and the next age, takes every resource, houses 10. You can have one.', 11: 'Room for 5 more people. Build houses side by side and they grow into a town, with apartments and now and then a chapel or a school.', 18: 'Stacked houses with room for 10, for the price of one. They come up where houses stand side by side.', 30: 'Comes up as a quarter grows. Room for 5, and the homes behind it get more floors.', 31: 'Comes up as a quarter grows. Room for 5, and the homes behind it get more floors.', 12: 'Drop-off for food. Needed before you can farm.', 13: 'Drop-off for wood. Put it against the trees.',
  41: 'Builds ships, and takes the catch from fishing ships and seafood from the beach. Stands in the water, against the shore.', 42: 'Nets fish and brings them to the dock. Finds the next shoal by itself.', 43: 'Carries ten across the water: villagers, soldiers, horses and machines. Right-click it to board, then right-click the far shore to land.', 44: 'Two archers in wooden castles, fore and aft. Shoots at ships, and at whoever stands near the shore.',
  14: 'Drop-off for gold and stone. Put it by the mine.', 15: 'Endless food for one or two villagers. Reseeds itself for 60 wood.', 16: 'Trains axemen and drummers, then swordsmen and knights.', 17: 'Trains slingers, then longbowmen and javelin throwers.', 19: 'Trains light riders, then horse archers and mounted swordsmen, and in the Third Age lancers.',
  24: 'A spear and a quick horse. Fast enough to scout, raid and run archers down, but no use against buildings. Becomes a mounted swordsman in the Second Age.', 25: 'Shoots from the saddle and is gone before anyone catches up. Shorter reach than a longbowman, and useless against buildings.', 26: 'Mail, shield and sword on a covered horse. Quick, tough and deadly to archers, but dear, and slow work against buildings.',
  46: 'Costs no gold. Quick on his feet, hardly feels arrows, and hunts archers on foot and on horseback. Of little use against blades.', 47: 'Give him room to ride: the first blow after a run hits more than twice as hard. Strong against anyone on foot, and no use against buildings.', 48: 'An iron ball that breaks walls from far off and comes too fast to dodge. Hurts people where it lands, and never your own. Slow, and helpless against anyone who gets close.',
  49: 'A great gun in the bow. Outranges towers and castles, and breaks whatever stands near the shore. Costly and slow to load: a pack of galleys will sink it.',
  27: 'Drag to lay a line; it turns one corner. A ladder goes up halfway along. Send archers onto it: they climb up, shoot further and are hard to hit.', 28: 'Opens for your own people and nobody else, and joins the walks on either side. Can be set into a wall.', 29: 'Built from stone. Shoots by itself. Five villagers, slingers or archers fit inside and shoot too. Has stairs up to the walls that meet it.',
  101: 'Your villagers chop wood a third faster.', 102: 'Your villagers pick berries, work farms and dress game a third faster.', 103: 'Your villagers mine gold and cut stone a third faster.', 104: 'Your villagers carry 15 at a time instead of 10, and walk a tenth faster.',
  35: 'Works out better weapons and armour for your whole army, one thing at a time. The second step of each waits for the Third Age.',
  36: 'Builds the machines that bring down walls, towers and castles.', 37: 'A tree trunk under a roof. Breaks any building and hardly feels arrows, but cannot touch people, and swords make short work of it.', 38: 'Throws a stone that hurts every enemy where it lands, and never your own. Slow, and helpless against anyone who gets close.', 39: 'Throws further than any tower or castle can shoot. For buildings only: keep soldiers beside it.',
  106: 'Everyone who fights with a blade or a spear hits 1 harder, on foot or on horseback.', 107: 'Blades and spears hit 1 harder again.', 108: 'Arrows and stones hit 1 harder, from your archers, slingers, Town Centre, towers and castles.', 109: 'Arrows and stones hit 1 harder again.',
  110: 'Every soldier takes 1 less from blades.', 111: 'Every soldier takes 1 less again from blades.', 112: 'Every soldier takes 1 less from arrows and stones.', 113: 'Every soldier takes 1 less again from arrows and stones.',
  32: 'The first building of the Third Age. Trains monks, who heal your people and convert the enemy.', 34: 'Shoots three enemies at once, further than any archer. Twenty villagers, slingers or archers fit inside and shoot too.', 105: 'Lets your villagers build a castle, and a monastery where monks are trained, and your blacksmith do finer work.',
  40: 'Keep it standing for ten minutes and you win the battle. The enemy will see it, and come for it. You can have one.',
  114: 'The last and dearest step. Your villagers can build a Wonder, your siege workshop cannons, your dock cannon galleons, and every kind of building can then work out one thing more: champions, marksmen, barding, masonry, siege engineers and fervour.',
  115: 'Swordsmen and knights have a quarter more health, also those already in the field.', 116: 'Archers shoot a quarter faster, on foot and on horseback.', 117: 'Everyone on horseback has a quarter more health, also those already in the field.',
  118: 'All your buildings and walls take a quarter less harm.', 119: 'Rams, catapults, trebuchets, cannons and cannon galleons strike a quarter harder.', 120: 'Monks convert in two thirds of the time, and need less rest afterwards.',
  100: 'The big step: every axeman becomes a swordsman, every slinger a longbowman and every light rider a mounted swordsman.',
};
// Crabs, lobsters and mussels wave about on the beach; a wreck lies still.
const cast = o => o.kind === K.WRECK ? Art.wreck() : Art.shell(o.v, clock / 190 + o.id * 3), onBeach = k => k === K.SHELL || k === K.WRECK;
const isFort = k => k >= K.WALL && k <= K.TOWER;
const isRider = k => k >= K.RIDER && k <= K.HSWORD || k === K.LANCE, isSiege = k => k >= K.RAM && k <= K.TREB || k === K.CANNON, isGun = k => k === K.CAT || k === K.CANNON || k === K.GUNSHIP, isBow = k => k === K.SLING || k === K.ARCH || k === K.JAV, isShip = k => k >= K.FISHER && k <= K.GALLEY || k === K.GUNSHIP, isMan = k => k < 10 || k === K.JAV || isRider(k) || isSiege(k) || isShip(k), isSoldier = k => k > 1 && isMan(k) && k !== K.FLY && k !== K.FISHER && k !== K.FERRY, isHelper = k => k === K.DRUM || k === K.MONK; // helpers march with the army but strike nobody
const LIFT = 66; // how high a balloon hangs over the ground, in pixels
const hosts = e => e.size && e.kind !== K.FARM && e.built && e.carry; // with people sheltering inside; a farm's number is the villagers at work on it
// Which side the player leads: 0 the British, 1 the French.
let me = 0;
const NATION = ['British', 'French'], nameOf = (k, o = me) => k === 5 && o === 1 ? 'Crossbowman' : NAME[k];
const FRENCH_BLURB = { 5: 'Hits harder than the British longbow, but has less reach and is slower to load. Useless against buildings.' };
const blurb = k => me ? FRENCH_BLURB[k] || BLURB[k]?.replace(/longbow(m[ae]n)/g, 'crossbow$1') : BLURB[k];

// ---- the wasm module ----
const bytes = Uint8Array.from(atob(window.REALM_WASM), c => c.charCodeAt(0));
let X, H = 0n, buf, small, mapBuf, idBuf;
const i32 = (p, n) => new Int32Array(X.memory.buffer, p, n);
function boot() {
  X = new WebAssembly.Instance(mod, {}).exports; X.__wasm_call_ctors?.();
  buf = X.blood_alloc(400000, 16) >>> 0; small = X.blood_alloc(512, 16) >>> 0; mapBuf = X.blood_alloc((N + 1) * (N + 1), 16) >>> 0; idBuf = X.blood_alloc(4096, 16) >>> 0;
}
let mod;
// Block layouts come from the sim: rows of [dx, dy, kind].
const plans = {};
const planOf = n => plans[n] ||= (() => { const c = X.game_plan(n, buf, 300), v = i32(buf, c * 3), cells = []; for (let i = 0; i < c; i++) cells.push([v[i * 3], v[i * 3 + 1], n > 1 ? v[i * 3 + 2] : K.HOUSE]); return { n, cells, w: Math.max(...cells.map(c => c[0])) + 2, h: Math.max(...cells.map(c => c[1])) + 2, wood: cells.reduce((s, c) => s + STATS[c[2]].wood, 0), beds: cells.reduce((s, c) => s + STATS[c[2]].beds, 0) }; })();
// Every plot gets its own look, fixed by where it stands.
const isHome = k => k === K.HOUSE || k === K.FLATS || k === K.CHAPEL || k === K.SCHOOL;
const shape = (k, x, y) => k === K.FLATS ? 'tall' : k === K.CHAPEL ? 'chapel' : k === K.SCHOOL ? 'school' : ((x * 7 + y * 13 + x * y) >>> 0) % 6;
// Walls: which piece stands on each tile, how it joins its neighbours, and which gates stand open.
let castles = []; const forts = new Map(), doors = new Set(), tileOf = (x, y) => (y | 0) * N + (x | 0);
const RISE = { [K.WALL]: 33, [K.GATE]: 48, [K.TOWER]: 33 }; // how high people stand on each, in pixels
function layForts() {
  forts.clear(); doors.clear();
  castles = list.filter(e => e.kind === K.CASTLE); for (const e of list) if (isFort(e.kind)) for (let b = 0; b < e.size; b++) for (let a = 0; a < e.size; a++) forts.set(tileOf(e.x - e.size / 2 + a + .01, e.y - e.size / 2 + b + .01), e);
  for (const e of list) if (e.kind === K.GATE && e.built && list.some(u => !u.size && u.owner === e.owner && !u.lift && Math.hypot(u.x - e.x, u.y - e.y) < 2.1)) doors.add(tileOf(e.x, e.y));
}
const joins = (x, y, o) => { const f = forts.get(tileOf(x, y)); return f && f.owner === o; };
const joint = (x, y, o) => joins(x + 1, y, o) | joins(x - 1, y, o) << 1 | joins(x, y + 1, o) << 2 | joins(x, y - 1, o) << 3;
const isRound = e => e.kind === K.WALL && [5, 6, 9, 10].includes(joint(e.x, e.y, e.owner)), riseOf = f => isRound(f) ? 43 : RISE[f.kind]; // a wall that turns has a round tower on the corner
const across = (x, y, o) => { let a = 0, b = 0; for (const d of [-.5, .5]) for (const s of [-1.5, 1.5]) { a += !!joins(x + s, y + d, o); b += !!joins(x + d, y + s, o); } return b > a ? 'y' : 'x'; }; // the way the wall runs through a gate
const fort = (kind, owner, x, y, stage) => Art.fort(kind === K.WALL ? 'wa' + joint(x, y, owner) : kind === K.GATE ? 'gate' + across(x, y, owner) + (doors.has(tileOf(x, y)) ? 'o' : '') : 'tower', owner, stage);
const ageOf = o => info[o === me ? 6 : 10] || 0; // 0 to 3
const at = (kind, owner, x, y, stage) => isFort(kind) ? fort(kind, owner, x, y, stage) : isHome(kind) ? Art.house(shape(kind, x | 0, y | 0), Math.min(1, owner), stage) : kind === K.TOWN ? Art.town(ageOf(owner), Math.min(1, owner), stage) : Art.building(kind, Math.min(1, owner), stage);
// A building shows its hurts: scorched after a tenth of its health is gone, half ruined after half, burnt out near the end.
const stageOf = e => { const hurt = 1 - e.hp / e.maxhp; return !e.built ? e.prog < 500 ? 0 : 1 : hurt < .1 ? 2 : hurt < .5 ? 3 : hurt < .88 ? 4 : 5; };
const look = e => at(e.kind, e.owner, e.x, e.y, stageOf(e));
const topOf = e => isHome(e.kind) ? Art.houseTop(shape(e.kind, e.x | 0, e.y | 0), e.owner) : e.kind === K.TOWN ? Art.townTop(ageOf(e.owner)) : Art.HEIGHT[e.kind] + (isRound(e) ? 12 : 0);
const stat = (k, o = 0) => { X.game_stats(k, o, small, 14); const v = i32(small, 14); return { hp: v[0], atk: v[1], melee: v[2], pierce: v[3], range: v[4] / 10, food: v[6], wood: v[7], gold: v[8], time: v[9], size: v[10], room: v[11], beds: v[12], stone: v[13] }; };
let STATS = {};
function command(op, a, b, c, ids) {
  const n = Math.min(ids.length, 1000); new Uint32Array(X.memory.buffer, idBuf, n).set(ids.slice(0, n));
  return X.game_command(H, op, a | 0, b | 0, c | 0, idBuf, n);
}

// ---- state mirrored from the sim ----
let info = new Int32Array(29), gone = [], ents = new Map(), list = [], res = [], resVer = -1, resAt = new Map(), shots = [], spots = [], fells = new Set(), planN = 1, fog = new Uint8Array(N * N), terrain, ground;
let sel = new Set(), groups = {}, placing = 0, aiming = false, playing = false, paused = false, speed = 1, over = false, acc = 0, seed = 1, cam = { x: 0, y: 0, z: 1 }, alarmAt = null, clock = 0, asking = false, asked = false, held = false, touring = false, pace = 1, edges = true; // held: the menu is open
let fx = [];
const fogA = new Float32Array(N * N).fill(1);

// How a villager is getting food: 3 hoeing a farm, 6 picking berries, 7 butchering a deer.
function foodJob(e, now) {
  for (const f of now.values()) if (f.kind === K.FARM && Math.abs(f.x - e.x) < 1.7 && Math.abs(f.y - e.y) < 1.7) return 3;
  for (const f of ents.values()) if (f.kind === K.FARM && Math.abs(f.x - e.x) < 1.7 && Math.abs(f.y - e.y) < 1.7) return 3;
  return res.some(r => r.kind === K.BUSH && Math.abs(r.x - e.x) < 1.6 && Math.abs(r.y - e.y) < 1.6) ? 6 : 7;
}
let seenHigh = new Map(); // how high everyone on a wall or a ladder stood a moment ago
const lookOf = id => (id * 5 + (id >> 3)) % 8; // who a villager is; odd ones are women
function read() {
  X.game_info(H, small, 48); info = i32(small, 48).slice();
  const n = X.game_ents(H, buf, 100000), v = i32(buf, n * STRIDE), next = new Map(); list = [];
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE, id = v[o], old = ents.get(id), x = v[o + 3] / 256, y = v[o + 4] / 256;
    const e = { id, kind: v[o + 1], owner: v[o + 2], x, y, px: old ? old.x : x, py: old ? old.y : y, hp: v[o + 5], maxhp: v[o + 6], st: v[o + 7], dx: v[o + 8], dy: v[o + 9], carry: v[o + 10], ck: v[o + 11], prog: v[o + 12], built: v[o + 13], amount: v[o + 14], size: v[o + 15], q: v[o + 16], moving: v[o + 17], cd: v[o + 18], rally: v[o + 19], fork: v[o + 20], lift: v[o + 21], ladder: v[o + 22], era: v[o + 23], swing: old ? old.swing : 0, tool: old ? old.tool : 0, food: old ? old.food : 3, flip: old ? old.flip : false, dead: v[o + 5] > 0 ? 0 : old && old.dead || clock, face: old ? old.face : id * 2.4 % 6.28 - 3.14 };
    if (old && e.cd > old.cd) e.swing = clock;
    const sx = e.dx - e.dy; if (isMan(e.kind) && (e.dx || e.dy) || e.kind === K.DEER && e.moving && e.hp > 0) { // turn towards the heading: 0 faces the viewer, a quarter turn is screen right
      const to = Math.atan2(sx, e.dx + e.dy), by = Math.atan2(Math.sin(to - e.face), Math.cos(to - e.face)); e.face = old ? Math.atan2(Math.sin(e.face + by * .45), Math.cos(e.face + by * .45)) : to; e.flip = e.face < 0;
    }
    if (e.kind === 1 && !e.moving) { if (e.st === 3 && !e.ck) e.food = foodJob(e, next); e.tool = e.st === 5 ? 4 : e.st === 3 ? (e.ck === 1 ? 1 : e.ck > 1 ? 2 : e.cd > 0 ? 5 : e.food) : e.st === 2 ? 8 + e.fork : e.st === 7 ? 1 : 0; }
    next.set(id, e); list.push(e);
  }
  gone = []; for (const e of ents.values()) if (isMan(e.kind) && !next.has(e.id)) gone.push(e);
  ents = next; layForts();
  for (const e of list) if (!e.size) { const f = e.lift && forts.get(tileOf(e.x, e.y)); e.rise = f ? riseOf(f) : e.lift ? 33 : 0; const was = seenHigh.get(e.id) || 0, to = e.rise * e.lift / 100; e.h0 = was; e.h = to; } seenHigh = new Map(list.filter(e => e.h).map(e => [e.id, e.h]));
  for (const id of sel) if (!ents.has(id) && !resAt.has(id)) sel.delete(id);
  if (info[9] !== resVer) {
    resVer = info[9]; const m = X.game_resources(H, buf, 100000), r = i32(buf, m * 4); res = []; resAt = new Map();
    for (let i = 0; i < m; i++) { const kind = r[i * 4 + 1] & 255, o = { id: r[i * 4], kind, down: r[i * 4 + 1] >> 8, x: r[i * 4 + 2] + .5, y: r[i * 4 + 3] + .5, v: kind === K.TREE ? treeAt(r[i * 4 + 2], r[i * 4 + 3]) : r[i * 4] * 7 % 18, res: 1, owner: 2, size: 1 }; res.push(o); resAt.set(o.id, o); }
  }
  const s = X.game_shots(H, buf, 6000), q = i32(buf, s * 7); shots = [];
  for (let i = 0; i < s; i++) { const o = i * 7; shots.push([q[o] / 256, q[o + 1] / 256, q[o + 2] / 256, q[o + 3] / 256, q[o + 4], q[o + 5], q[o + 6]]); }
  const w = X.game_spots(H, buf, 4000), z = i32(buf, w * 4); spots = [];
  for (let i = 0; i < w; i++) spots.push([z[i * 4], z[i * 4 + 1], z[i * 4 + 2]]);
  const c = X.game_fells(H, buf, 5000); fells = new Set(i32(buf, c));
  X.game_map(H, 1, mapBuf, N * N); fog.set(new Uint8Array(X.memory.buffer, mapBuf, N * N));
}
// The kind of tree is the page's own affair: the sim only knows that wood stands there.
const nearWater = (x, y) => { for (let b = Math.max(0, y - 3); b <= Math.min(N - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(N - 1, x + 3); a++) if (terrain[b * N + a] === 4 || terrain[b * N + a] === 7) return true; return false; };
const ford = (x, y) => terrain[(y | 0) * N + (x | 0)] === 7;
const treeAt = (x, y) => Art.grows(x | 0, y | 0, seed & 0xffff, nearWater(x | 0, y | 0)), leanOf = v => (v * 7 % 5 - 2) * 2;
function events() {
  const n = X.game_events(H, buf, 6400), v = i32(buf, n * 4).slice();
  if (!playing) return;
  for (let i = 0; i < n; i++) {
    const [t, a, x, y] = [v[i * 4], v[i * 4 + 1], v[i * 4 + 2] / 16, v[i * 4 + 3] / 16], near = onScreen(x, y), from = hear(x, y);
    if (t === 1) { const k = a >> 2, o = a & 3; if (k === K.FLY) { crash(o, x, y); Snd.play('crash', from); say(o !== me ? `${NATION[o]} spy balloon shot down!` : `Your spy balloon is lost. ${info[28] ? 'One more can be launched.' : list.some(e => e.kind === K.FLY && e.owner === me) ? 'The other is still up.' : 'That was the last one.'}`, o === me); } else if (isShip(k)) { dies(k, o, x, y); Snd.play('crash', from); Snd.play('splash', from); if (o === me) say(k === K.FERRY ? 'Your transport ship has sunk, and everyone aboard with it' : `Your ${NAME[k].toLowerCase()} has sunk`, 1); } else if (isMan(k)) { const who = dies(k, o, x, y); if (isRider(k)) Snd.play('whinny', from); if (isSiege(k)) Snd.play('crash', from); else Snd.play(k === K.DRUM || k === 1 && who % 2 ? 'dieher' : 'die', from); } else { fx.push(k === K.FARM ? { t: 'field', x, y, at: clock, life: 20000 } : { t: 'rubble', k, o, x, y, at: clock, life: 60000 }); if (k === K.FARM) smoke(x, y, 18, STATS[k].size); else collapse(x, y, STATS[k].size); Snd.play('crash', from); if (o !== me) say(`${NATION[o]} ${NAME[k].toLowerCase()} destroyed`); else if (k !== K.FARM) say(`Your ${NAME[k].toLowerCase()} has fallen`, 1); } }
    // The sim adds 64 when the target is a building and 128 when what flies is a stone.
    if (t === 2) { Snd.play(a & 256 ? 'cleave' : strikes(a & 63, a & 64), from); if (a & 256 && near) for (let k = 0; k < 6; k++) fx.push({ t: 'dust', x, y, vx: Math.random() * 40 - 20, vy: Math.random() * 20 - 10, at: clock, life: 700, r: 6 + Math.random() * 5 }); if ((a & 63) > 1 && Math.random() < .14) Snd.play('cry', from); }
    if (t === 3) { if (a & 512 && near) blast(x, y); } if (t === 3) Snd.play(a & 512 ? 'cannon' : a & 1024 ? 'javelin' : a & 256 ? 'fling' : a & 128 ? 'sling' : list.some(e => e.kind === K.ARCH && e.owner === 1 && Math.abs(e.x - x) < .6 && Math.abs(e.y - y) < .6) ? 'crossbow' : 'bow', from);
    if (t === 15 && a & 256) { Snd.play('boulder', from); if (near) impact(x, y, a & 64); } else if (t === 15) Snd.play(a & 128 ? 'stone' : 'thud', from);
    if (t === 13) { if (near) for (let k = 0; k < 5; k++) fx.push({ t: 'spark', x, y, dx: Math.random() * 18 - 9, up: Math.random() * 14, at: clock + k * 70, life: 900 }); Snd.play('heal', from); }
    if (t === 14) { if (near) fx.push({ t: 'beat', x, y, at: clock, life: 900 }, { t: 'note', x, y, at: clock, life: 1500, v: Math.random() < .5 ? '\u266a' : '\u266b', s: Math.random() * 6.28 }); Snd.drum(from); }
    if (t === 8) Snd.play('chop', from); if (t === 9) Snd.play('pick', from); if (t === 11) Snd.play('hammer', from);
    if (t === 12) { // 0 felled and gone, 1 felled and left lying, 2 the last of the trunk is used up
      const v = treeAt(x, y), id = a >> 2, how = a & 3; if (how < 2) { fx.push({ t: 'fell', v, x, y, left: id & 1, at: clock, life: 1500 }); Birds.startle(x, y); Snd.play('fell', from); } if (how === 1) falling.set(id, clock); else { falling.delete(id); fx.push({ t: 'stump', v, x, y, at: clock, life: 60000 }); } }
    if (t === 4 && a === me) { const quiet = alarmAt && clock - alarmAt[3] < 20000; alarmAt = [x, y, clock, quiet ? alarmAt[3] : clock]; if (quiet) continue; say('You are under attack! ' + Menu.label('alarm') + ' takes you there.', 1); Snd.play('alarm'); }
    if (t === 5 && (a & 3) === me && a >> 2 !== K.WONDER) { say(`${NAME[a >> 2]} finished`); Snd.play('built'); }
    if (t === 6 && (a & 3) === me) { Snd.play('ready'); if (a >> 2 === K.FLY) say('Your spy balloon is up! It circles the town, then scouts by itself. Nobody below has any idea what it is.'); }
    if (t === 7 && a > 7) { say(a - 8 !== me ? `The ${NATION[a - 8]} have reached the Fourth Age` : 'Fourth Age! Your villagers can build a Wonder (under Village), and each kind of building has something new to work out, under Upgrades.', a - 8 !== me); Snd.play('horn'); }
    if (t === 7 && a > 3 && a < 8) { say(a - 4 !== me ? `The ${NATION[a - 4]} have reached the Third Age` : 'Third Age! Your villagers can build a castle (under Defence), and a monastery whose monks heal and convert.', a - 4 !== me); Snd.play('horn'); }
    if (t === 19) { // a Wonder: 0 finished, 1 fallen, 2 a minute left
      const own = (a & 3) === me, foe = NATION[1 - me], what = a >> 2;
      say(what === 0 ? own ? 'Your Wonder is finished! Keep it standing for ten minutes and you win.' : `The ${foe} have finished a Wonder! Destroy it within ten minutes, or they win.` : what === 1 ? own ? 'Your Wonder has fallen!' : `The Wonder of the ${foe} has fallen!` : own ? 'One more minute, and your Wonder wins the battle!' : `One minute left to destroy the Wonder of the ${foe}!`, own === (what === 1)); Snd.play(what === 1 ? own ? 'alarm' : 'built' : own ? 'horn' : 'alarm'); }
    if (t === 17) { if (near) for (let k = 0; k < 4; k++) fx.push({ t: 'spark', x, y, dx: Math.random() * 20 - 10, up: Math.random() * 18, at: clock + k * 80, life: 1000 }); Snd.play('chant', from); }
    if (t === 18) { const k = a >> 2, o = a & 3, who = nameOf(k, o).toLowerCase(); if (near) for (let i = 0; i < 16; i++) fx.push({ t: 'spark', x, y, dx: Math.cos(i * .8) * 16, up: Math.random() * 26, at: clock + i * 35, life: 1100 }); say(o === me ? `Your monk has converted a ${NATION[1 - me]} ${who}` : `A ${NATION[1 - me]} monk has converted your ${who}`, o !== me); Snd.play(o === me ? 'heal' : 'no', from); }
    if (t === 7 && a < 2) { say(a !== me ? `The ${NATION[a]} have reached the Second Age` : `Second Age! Your soldiers take up swords and ${me ? 'crossbows' : 'longbows'}. A blacksmith can make them better, and a siege workshop builds machines to break walls.`, a !== me); Snd.play('horn'); }
    if (t === 16 && (a & 3) === me) { say(`${NAME[a >> 2]} ready. ${BLURB[a >> 2]}`); Snd.play('built'); }
    if (t === 10 && a === me) say('A farm lies fallow: no wood to reseed it', 1);
  }
}
// Whoever died keeps the face and the heading they had, and falls over backwards.
function dies(k, o, x, y) {
  const i = gone.findIndex(e => e.kind === k && e.owner === o && Math.hypot(e.x - x, e.y - y) < 1.2), e = i < 0 ? { id: x * 7 + y * 3 | 0, face: Math.random() * 6.28 - 3.14 } : gone.splice(i, 1)[0];
  if (isShip(k)) { for (let i = 0; i < 9; i++) fx.push({ t: 'wave', x: x + Math.random() * 1.6 - .8, y: y + Math.random() * 1.6 - .8, at: clock + i * 260, life: 1700, r: 14 + Math.random() * 16 }); } else if (terrain[tileOf(x, y)] === 4) return 0;
  fx.push({ t: 'body', k, o, x, y, at: clock, life: 16000, face: e.face, look: k === 1 ? lookOf(e.id) : 0, seed: e.id });
  if (isShip(k)) return 0; if (isSiege(k)) { collapse(x, y, 1); return 0; }
  for (let n = 0; n < 7; n++) fx.push({ t: 'drop', x, y, at: clock + n * 14, life: 420 + Math.random() * 160, vx: (Math.random() - .5) * 34, vy: (Math.random() - .5) * 15, up: 16 + Math.random() * 22, r: 1 + Math.random() * .8 });
  return k === 1 ? lookOf(e.id) : 0;
}
// A balloon goes limp and drops out of the sky.
function crash(o, x, y) {
  fx.push({ t: 'crash', o, x, y, at: clock, life: 1100 });
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, v = 10 + Math.random() * 22; fx.push({ t: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, up: 20 + Math.random() * 25, from: 4, at: clock + 850, life: 3500, spin: Math.random() * 9 - 4.5, w: 3 + Math.random() * 6, c: [o ? '#3f5fae' : '#a8322c', '#dccfa8', '#6d4524', '#9a6a34'][i % 4] }); }
  for (let i = 0; i < 8; i++) fx.push({ t: 'puff', x: x + Math.random() - .5, y: y + Math.random() - .5, at: clock + 850 + i * 30, life: 1400, r: 6 + Math.random() * 6 });
}
// A house comes down: dust rolls out all round, and splinters and stones fly.
function collapse(x, y, size) {
  for (let i = 0; i < size * 16; i++) { const a = Math.random() * 6.28, r = size * (.25 + Math.random() * .3); fx.push({ t: 'dust', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: (Math.cos(a) - Math.sin(a)) * 26, vy: (Math.cos(a) + Math.sin(a)) * 13, at: clock + 150 + Math.random() * 900, life: 1500 + Math.random() * 1500, r: 13 + Math.random() * 12 }); }
  for (let i = 0; i < size * 8; i++) { const a = Math.random() * 6.28, v = 16 + Math.random() * 26; fx.push({ t: 'bit', x: x + (Math.random() - .5) * size * .7, y: y + (Math.random() - .5) * size * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, up: 30 + Math.random() * 45, from: 12 + Math.random() * 34, at: clock + Math.random() * 650, life: 2600, spin: Math.random() * 9 - 4.5, w: 3 + Math.random() * 6, c: ['#6d4524', '#8a5b2f', '#4a3119', '#9b9181', '#b9573a'][i % 5] }); }
}
// A cannon goes off: a tongue of fire at the mouth, and a bank of white smoke that rolls on and thins out.
function blast(x, y) {
  const e = list.find(u => (u.kind === K.CANNON || u.kind === K.GUNSHIP) && Math.hypot(u.x - x, u.y - y) < .7), [far, high] = e && e.kind === K.GUNSHIP ? [79, 42] : [31, 19], a = e ? e.face : 0, [sx1, sy1] = [Math.sin(a), Math.cos(a) * .5]; fx.push({ t: 'flash', x, y, far, high, ux: sx1, uy: sy1, at: clock, life: 170 });
  for (let i = 0; i < 16; i++) { const v = 14 + i * 3.4; fx.push({ t: 'powder', x, y, px: sx1 * far, py: sy1 * far - high, vx: sx1 * v + Math.random() * 14 - 7, vy: sy1 * v + Math.random() * 7 - 3.5, at: clock + i * 9, life: 1300 + Math.random() * 1500, r: 5 + Math.random() * 6 }); }
}
// A siege stone hits: earth or masonry flies, and dust rolls away.
function impact(x, y, wall) {
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28; fx.push({ t: 'dust', x, y, vx: Math.cos(a) * 20, vy: Math.sin(a) * 10, at: clock + Math.random() * 120, life: 900 + Math.random() * 700, r: 7 + Math.random() * 7 }); }
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, v = 14 + Math.random() * 30; fx.push({ t: 'bit', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, up: 30 + Math.random() * 50, from: wall ? 14 : 2, at: clock, life: 1900, spin: Math.random() * 9 - 4.5, w: 2 + Math.random() * 3.5, c: (wall ? ['#9b9181', '#b5a888', '#6d4524'] : ['#5d4a30', '#7a6340', '#9b9181'])[i % 3] }); }
}
function smoke(x, y, n, r) { for (let i = 0; i < n; i++) fx.push({ t: 'puff', x: x + (Math.random() - .5) * r, y: y + (Math.random() - .5) * r, at: clock + i * 30, life: 1400, r: 6 + Math.random() * 8 }); }
function say(t, bad) { const d = document.createElement('div'); d.textContent = t; if (bad) d.className = 'bad'; $('say').append(d); while ($('say').childElementCount > 5) $('say').firstChild.remove(); setTimeout(() => d.remove(), 5000); }

// ---- sound: made in sound.js, placed here ----
// Where on the screen something is heard, and how loud. Past the edge it fades, dulls and echoes.
function hear(x, y) {
  const [px, py] = toScreen(x, y), u = (px - W / 2) / (W / 2), v = (py - viewMid()) / (Hh / 2), off = Math.max(0, Math.abs(u) - 1, Math.abs(v) - 1);
  return { vol: Math.max(0, 1 - off / 1.4) ** 2 * Math.min(1, .55 + cam.z * .36), pan: Math.max(-.85, Math.min(.85, u * .8)), far: Math.min(.8, off * .6 + Math.max(0, .9 - cam.z) * .5) };
}
const strikes = (k, wall) => k === K.RAM ? 'ram' : k === K.LANCE ? wall ? 'wall' : 'hack' : k === K.KNIGHT ? 'cleave' : wall ? 'wall' : Math.random() < ({ [K.SWORD]: .7, [K.AXE]: .35, [K.HSWORD]: .7 }[k] || .1) ? 'clash' : 'hack';

// ---- camera ----
const cv = $('view'), g = cv.getContext('2d'); let W = 0, Hh = 0, dpr = 1;
const sx = (x, y) => (x - y) * 32, flat = (x, y) => (x + y) * 16, sy = (x, y) => (x + y) * 16 - ground.high(x, y); // hills lift what stands on them
const toScreen = (x, y) => [(sx(x, y) - cam.x) * cam.z + W / 2, (sy(x, y) - cam.y) * cam.z + viewMid()];
const toWorld = (px, py) => ground.under((px - W / 2) / cam.z + cam.x, (py - viewMid()) / cam.z + cam.y);
let topH = 46, barH = 176; const viewMid = () => playing && !touring ? topH + (Hh - topH - barH) / 2 : Hh / 2;
const onScreen = (x, y) => { const p = toScreen(x, y); return p[0] > -60 && p[0] < W + 60 && p[1] > -40 && p[1] < Hh + 60; };
const lookAt = (x, y) => { slide = null; cam.x = sx(x, y); cam.y = sy(x, y); clampCam(); };
function clampCam() { let a = cam.x / 32, b = cam.y / 16, x = Math.min(N, Math.max(0, (a + b) / 2)), y = Math.min(N, Math.max(0, (b - a) / 2)); cam.x = sx(x, y); cam.y = flat(x, y); }
function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight; cv.width = W * dpr; cv.height = Hh * dpr; topH = $('top').offsetHeight; barH = $('bar').offsetHeight; document.documentElement.style.setProperty('--toph', topH + 8 + 'px'); document.documentElement.style.setProperty('--barh', barH + 6 + 'px'); const m = $('mini'); m.width = m.clientWidth * dpr; m.height = m.clientHeight * dpr; Hud.frame($('frame'), m.clientWidth, m.clientHeight); }
addEventListener('resize', resize); new ResizeObserver(resize).observe($('bar'));

// ---- drawing ----
// The fog lies on the land: one spot for every 16 by 8 pixels of the picture, each knowing which part of the map it shows.
const FW = N * 4 + 3, FH = N * 4 + 3, fogU = new Float32Array(FW * FH), fogV = new Float32Array(FW * FH), fogC = document.createElement('canvas'), fogG = fogC.getContext('2d', { willReadFrequently: true }); let fogI = null;
function layFog() { for (let r = 0; r < FH; r++) for (let c = 0; c < FW; c++) { const [x, y] = ground.under((c - 1) * 16 - N * 32, (r - 1) * 8), i = r * FW + c; fogU[i] = x - .5; fogV[i] = y - .5; } }
function drawFog(dt) {
  const k = Math.min(1, dt / 220); for (let i = 0; i < N * N; i++) { const t = fog[i] === 2 ? 0 : fog[i] === 1 ? .42 : 1; fogA[i] += (t - fogA[i]) * k; }
  const z = cam.z, c0 = Math.max(0, Math.floor((cam.x - W / 2 / z + N * 32) / 16)), c1 = Math.min(FW - 1, Math.ceil((cam.x + W / 2 / z + N * 32) / 16) + 2), r0 = Math.max(0, Math.floor((cam.y - viewMid() / z) / 8)), r1 = Math.min(FH - 1, Math.ceil((cam.y + (Hh - viewMid()) / z) / 8) + 2), w = c1 - c0 + 1, h = r1 - r0 + 1;
  if (w < 2 || h < 2) return; if (!fogI || fogI.width !== w || fogI.height !== h) { fogC.width = w; fogC.height = h; fogI = fogG.createImageData(w, h); const d = fogI.data; for (let i = 0; i < d.length; i += 4) { d[i] = 20; d[i + 1] = 17; d[i + 2] = 13; } }
  const d = fogI.data, get = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? 1 : fogA[y * N + x];
  for (let r = 0, o = 3; r < h; r++) for (let c = 0, i = (r + r0) * FW + c0; c < w; c++, i++, o += 4) { const u = fogU[i], v = fogV[i]; if (u < -1 || v < -1 || u > N || v > N) { d[o] = 255; continue; } const x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y; d[o] = 255 * ((get(x, y) * (1 - a) + get(x + 1, y) * a) * (1 - b) + (get(x, y + 1) * (1 - a) + get(x + 1, y + 1) * a) * b); }
  fogG.putImageData(fogI, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(fogC, (c0 - 1) * 16 - N * 32 - 8, (r0 - 1) * 8 - 4, w * 16, h * 8);
}
function bar(x, y, w, f, col) { g.fillStyle = '#1d0f07'; g.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); g.fillStyle = col || (f > .5 ? '#7fc63c' : f > .25 ? '#e6b52e' : '#d8452e'); g.fillRect(x - w / 2, y, w * Math.max(0, f), 3); }
function ring(x, y, r, col) { g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, r, r * .5, 0, 0, 7); g.stroke(); }
function plot(x, y, n, col, fill) { const h = n / 2, p = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [sx(x + a, y + b), sy(x + a, y + b)]); Art.poly(g, p, fill, col, 1.8); }
// A little red pennant with the number of villagers inside.
function garrisonFlag(x, y, n) {
  Art.seg(g, [x - 9, y - 9], [x - 9, y + 15], '#3a2413', 2); Art.poly(g, [[x - 9, y - 9], [x + 15, y - 9], [x + 10, y - 1.5], [x + 15, y + 6], [x - 9, y + 6]], '#b3202c', '#f3d784', 1);
  g.fillStyle = '#fff6df'; g.font = '800 12px Alegreya, serif'; g.textAlign = 'center'; g.fillText(n, x + 1, y + 2.4);
}
const teamRing = o => o === me ? '#fff6df' : o === 1 - me ? '#ff6b52' : '#ffe07a';

function unitSprite(e) {
  let anim = 0, f = 0;
  if (e.moving) { anim = 1; f = (clock / (isSiege(e.kind) ? 62 : isShip(e.kind) ? 135 : 75) + e.id * 3 | 0) % 8; }
  else if (e.kind === K.FISHER && e.st === 3) { anim = 2; f = (clock / 300 + e.id * 3 | 0) % 8; }
  else if (isShip(e.kind) && e.st !== 2) f = (clock / 420 + e.id | 0) % 4;
  else if (isSiege(e.kind) || e.kind === K.GUNSHIP) { // let go, then wound up again, slowly, until the next stroke
    const since = clock - e.swing; if (e.st !== 2 && !e.cd) f = (clock / 320 + e.id | 0) % 4; else { anim = 2; f = since < 480 ? 5 + (since / 160 | 0) : Math.min(4, Math.max(0, 4 - (e.cd * 5 / (e.kind === K.RAM ? 48 : e.kind === K.CAT ? 100 : e.kind === K.CANNON || e.kind === K.GUNSHIP ? 130 : 180) | 0))); }
  }
  else if (e.kind === 1 && (e.st === 3 || e.st === 5 || e.st === 7) && e.tool && !(e.tool === 5)) { anim = 2; f = (clock / (e.tool > 5 ? 190 : 130) + e.id * 5 | 0) % 8; }
  else if (isHelper(e.kind)) { if (e.cd > 0) { anim = 2; f = e.kind === K.DRUM ? (clock / 125 + e.id | 0) % 8 : Math.min(7, (clock - e.swing) / 190 | 0); } else f = (clock / 320 + e.id | 0) % 4; }
  else if (e.st === 2 || e.tool === 5) { // wind up as the cooldown runs out, release when it resets
    const since = clock - e.swing; anim = 2; f = since < 240 ? 5 + (since / 80 | 0) : Math.min(4, Math.max(0, 4 - (e.cd / 4 | 0)));
  }
  if (e.kind === 1 && !anim) f = (clock / 320 + e.id * 3 | 0) % 8;
  const load = e.kind === 1 && e.carry > 4 && anim === 1 ? [{ 3: 1, 6: 4, 7: 5 }[e.food], 2, 3, 6][e.ck] : 0;
  return Art.person(e.kind, e.owner, anim, f, e.kind === 1 ? e.tool : 0, load, Math.round(Math.abs(e.face) / (Math.PI / 4)), e.kind === 1 ? lookOf(e.id) : 0);
}
// Blood spreads under the fallen, darkens, and soaks away. Rivers carry it off at once.
function pool(x, y, age, left, big, seed) {
  const k = Math.min(1, age / 3200) ** .6; if (k <= 0 || left <= 0) return; const dry = Math.min(1, age / 11000); g.globalAlpha = .62 * Math.min(1, left);
  g.fillStyle = `rgb(${118 - dry * 48 | 0},${14 + dry * 8 | 0},${14 + dry * 4 | 0})`; g.beginPath(); for (let i = 0; i < 5; i++) { const a = seed * 1.7 + i * 2.3, d = big * k * (i ? .62 : 0), r = big * k * (i ? .34 + (seed * 13 + i * 29) % 10 / 34 : .8), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * .5; g.moveTo(X + r, Y); g.ellipse(X, Y, r, r * .48, 0, 0, 7); } g.fill(); g.globalAlpha = 1;
}
const FALL = 720, SINK = 3200;
function drawBody(e, x, y) {
  const age = clock - e.at, u = age / e.life, ship = isShip(e.k), f = Math.min(7, age / (ship ? SINK : FALL) * 8 | 0), s = Art.fallen(e.k, e.o, f, Math.round(Math.abs(e.face) / (Math.PI / 4)), e.look), k = f / 7;
  g.save(); g.globalAlpha = Math.min(1, (1 - u) * 5); g.translate(x, y); if (e.face < 0) g.scale(-1, 1);
  if (ship) { if (s) Art.put(g, s, 0, 0, true); }
  else if (s) { const a = Math.abs(e.face), bx = -Math.sin(a) * 13 * k, by = -Math.cos(a) * 6.5 * k; const big = isSiege(e.k) ? 3 : isRider(e.k) ? 2.1 : 1; g.save(); g.globalAlpha *= .34; g.translate(bx + 1, by); g.rotate(Math.atan2(by, bx || .01)); Art.blob(g, 0, 0, (7 + 9 * k * Math.max(.5, Math.sin(a))) * big, (4 + 1.5 * k) * big, '#100c08'); g.restore(); Art.put(g, s, 0, 0, true); }
  else { g.translate(9 * k, -3 * k); g.rotate(-k * 1.5); Art.put(g, Art.person(e.k, e.o, 0, 0, 0, 0, 2, e.look), 0, 0); }
  g.restore();
}
// Shallow water closes round the ankles of whoever wades.
function wade(e, x, y) {
  Art.blob(g, x, y + .5, 7.5, 2.8, 'rgba(86,122,122,.62)'); g.lineWidth = .8; for (let i = 0; i < (e.moving ? 2 : 1); i++) { const u = (clock / (e.moving ? 900 : 2200) + i * .5 + e.id * .37) % 1; g.strokeStyle = `rgba(222,236,230,${.32 * (1 - u)})`; g.beginPath(); g.ellipse(x, y + .5, 6 + u * 9, 2.4 + u * 4, 0, 0, 7); g.stroke(); }
}
// The shadow under a horse lies along it.
// A machine's shadow is as long as the machine.
function wheeled(face, x, y, k) { const c = Math.cos(face), s = Math.sin(face), l = k === K.TREB ? 1.25 : k === K.CANNON ? .8 : 1; g.save(); g.translate(x + 7, y); g.rotate(Math.atan2(c * .5, s || .001)); Art.blob(g, 0, 0, (24 + 18 * Math.abs(s)) * l, (19 - 7 * Math.abs(s)) * l, '#100c0868'); g.restore(); }
// A ship darkens the water under it, pushes a wave before it, and leaves two lines of foam behind.
const LONG = { [K.FISHER]: 40, [K.FERRY]: 57, [K.GALLEY]: 72, [K.GUNSHIP]: 76 }, swell = e => Math.sin(clock / 1100 + e.id * 1.7) * 1.3;
function afloat(e, x, y) {
  const c = Math.cos(e.face), s = Math.sin(e.face), l = LONG[e.kind], dx = s, dy = c * .5, wide = l * (.3 + .1 * Math.abs(c)); g.save(); g.translate(x + 5, y + 2); g.rotate(Math.atan2(dy, dx || .001)); Art.blob(g, 0, 0, l * Math.hypot(dx, dy) + 5, wide * (1 - .45 * Math.abs(s)), 'rgba(12,30,36,.42)'); g.restore();
  g.lineWidth = 1.1; if (!e.moving) { const u = (clock / 3000 + e.id * .37) % 1; g.strokeStyle = `rgba(226,240,236,${.26 * (1 - u)})`; g.beginPath(); g.ellipse(x, y, l * (.8 + u * .35), l * (.42 + u * .2), 0, 0, 7); g.stroke(); return; }
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (clock / 1500 + i / 4 + (side > 0 ? .12 : 0)) % 1, at = l * (.9 - u * 2.9), out = side * l * (.05 + .2 * Math.min(1, u * 2.2) + u * .2), X = x + s * at + c * out, Y = y + (c * at - s * out) * .5; g.strokeStyle = `rgba(236,246,242,${.5 * (1 - u) * Math.min(1, u * 8)})`; g.lineWidth = 1.7 - u; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - s * l * .24 + c * side * l * .05, Y - (c * l * .24 + s * side * l * .05) * .5); g.stroke(); }
}
// A shoal: dark backs circling under the surface, now and then a silver one that jumps.
function shoal(q, x, y, id, t, still) {
  q.fillStyle = 'rgba(14,40,50,.3)'; q.beginPath(); q.ellipse(x, y, 25, 12, 0, 0, 7); q.fill();
  for (let i = 0; i < 9; i++) { const r = 7 + (i * 37 + id * 13) % 15, a = t / (900 + r * 46) * (i % 2 ? 1 : .8) + i * 2.4 + id, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .46, h = Math.atan2(Math.cos(a) * .46, -Math.sin(a)); q.save(); q.translate(X, Y); q.rotate(h); q.fillStyle = i % 3 ? 'rgba(18,46,58,.78)' : 'rgba(196,216,222,.85)'; q.beginPath(); q.ellipse(0, 0, 4.8, 1.7, 0, 0, 7); q.fill(); const w = Math.sin(t / 110 + i * 2) * 1.2; q.beginPath(); q.moveTo(-4, 0); q.lineTo(-7.6, -1.9 + w); q.lineTo(-7.6, 1.9 + w); q.fill(); q.restore(); }
  const u = still ? .42 : (t / 1000 + id * 1.7) % 5.2 / .75, X = x + ((id * 7 + (t / 5200 | 0) * 11) % 22) - 11; if (u < 1) { q.save(); q.translate(X + u * 13 - 6, y - Math.sin(u * 3.14) * 15); q.rotate(-1 + u * 2); q.strokeStyle = '#2c4650'; q.lineWidth = .7; q.fillStyle = '#dbe7ea'; q.beginPath(); q.ellipse(0, 0, 5.4, 2, 0, 0, 7); q.moveTo(-4.6, 0); q.lineTo(-8.4, -2.6); q.lineTo(-8.4, 2.6); q.closePath(); q.fill(); q.stroke(); q.restore(); }
  else if (u < 2.4) { const k = (u - 1) / 1.4; q.strokeStyle = `rgba(232,244,240,${.6 * (1 - k)})`; q.lineWidth = 1; q.beginPath(); q.ellipse(X + 7, y, 3 + k * 9, 1.4 + k * 4, 0, 0, 7); q.stroke(); }
}
function mounted(face, x, y) { const c = Math.cos(face), s = Math.sin(face); g.save(); g.translate(x + 5, y - .5); g.rotate(Math.atan2(c * .5, s || .001)); Art.blob(g, 0, 0, 13 + 9 * Math.abs(s), 9.5 - 3 * Math.abs(s), '#100c0868'); g.restore(); }
function drawUnit(e, x, y) {
  const horse = isRider(e.kind), engine = isSiege(e.kind), ship = isShip(e.kind); if (ship) { afloat(e, x, y); if (sel.has(e.id)) ring(x, y, LONG[e.kind] * .86, teamRing(e.owner)); y += swell(e); } else if (sel.has(e.id)) ring(x, y, engine ? 42 : horse ? 21 : 11, teamRing(e.owner)); if (horse) mounted(e.face, x, y); else if (engine) wheeled(e.face, x, y, e.kind);
  const s = unitSprite(e);
  if (e.flip) { g.save(); g.translate(x, y); g.scale(-1, 1); Art.put(g, s, 0, 0); g.restore(); } else Art.put(g, s, x, y);
  if (!engine && !ship && ford(e.x, e.y)) wade(e, x, y);
}
// Whoever stands behind a roof or a canopy shows through it: a bright line round them in their side's colour, dark at its
// outer edge so that it reads on leaves and tiles alike, and a faint picture of them inside. All are made on spare pictures
// before anything is drawn, each in a slot of its own, and finished all at once: going to and fro between pictures, once per
// tree, makes the graphics card wait every time. Compositing works on file:// too, where reading back atlas pixels is blocked.
const SW = 164, SH = 140, ACROSS = 12, SLOTS = 96, FINE = 2, sheet = () => { const c = document.createElement('canvas'); c.width = SW * ACROSS; c.height = SH * SLOTS / ACROSS; return c.getContext('2d'); };
const maskG = sheet(), bodyG = sheet(), inkG = sheet(), veilG = sheet(), mask = maskG.canvas;
const AROUND = [[1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7], [0, -1], [.7, -.7]];
const LINE = [['#ff8f7c', '#ffe3d6'], ['#8fbcff', '#e2edff'], ['#ffe9a8', '#fff6d8']]; // British, French, wild: plain, and when selected
const bob = e => LIFT + Math.sin(clock / 900 + e.id) * 4;
const spin = e => clock / 350 + e.id * 46; // it turns slowly on its ropes, once in three quarters of a minute
function drawBalloon(e, x, y) {
  g.save(); g.translate(x, y - bob(e)); g.rotate(Math.sin(clock / 1300 + e.id * 2) * .035); Art.flight(g, Math.min(1, e.owner), spin(e), clock + e.id * 330); g.restore();
}
const falling = new Map(), landed = o => clock - (falling.get(o.id) ?? -1e9) > 1050; // felled trees, and when they began to fall
const covers = (t, e) => t === 1 ? e.built && look(e) : t === 5 ? e.s : t === 2 && e.kind === K.TREE && !e.down && Art.tree(e.v);
// Gives, for the last thing in front of each hidden unit, the slots to draw once that thing is there.
let traced = { at: 0, key: '' }; // the outlines are drawn afresh some twenty times a second, as often as anyone moves
function outlines(items) {
  const units = [], hidden = new Map(), after = new Map(); let used = 0;
  items.forEach(([, t, e, x, y], n) => {
    if (t === 0 || t === 4) { if (e.kind !== K.FLY) units.push([e, x, y]); return; }
    const o = units.length && covers(t, e); if (!o) return; const ox = t === 2 ? x + leanOf(e.v) : x;
    for (let i = units.length - 1; i >= 0; i--) { const u = units[i]; if (y - u[2] > o.oy) break; if (Math.abs(ox - u[1]) > o.w / 2 + 8) continue; let h = hidden.get(u); if (!h) { if (hidden.size === SLOTS) continue; hidden.set(u, h = { by: [], n }); } h.by.push([o, ox - u[1], y - u[2]]); h.n = n; }
  });
  if (!hidden.size) return after; const fine = u => isSiege(u.kind) ? 1 : isShip(u.kind) ? .8 : FINE; // the slot of a machine shows twice as much, half as large
  const place = () => { let i = 0; for (const [[u, ux, uy], h] of hidden) { if (!after.has(h.n)) after.set(h.n, []); after.get(h.n).push([i % ACROSS * SW, (i / ACROSS | 0) * SH, ux, uy, fine(u)]); i++; } return after; };
  let key = ''; for (const [[u]] of hidden) key += u.id + (sel.has(u.id) ? '*' : ' '); const now = performance.now(); if (key === traced.key && now - traced.at < 45) return place(); traced = { at: now, key };
  const w = Math.min(ACROSS, hidden.size) * SW, high = Math.ceil(hidden.size / ACROSS) * SH, over = (q, from, x = 0, y = 0) => q.drawImage(from.canvas, 0, 0, w, high, x, y, w, high), how = (q, m) => q.globalCompositeOperation = m;
  for (const q of [maskG, bodyG, inkG, veilG]) { q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; how(q, 'source-over'); q.clearRect(0, 0, w, high); q.save(); q.beginPath(); q.rect(0, 0, w, high); q.clip(); }
  const slot = (q, i, k, f) => { q.save(); q.setTransform(k, 0, 0, k, i % ACROSS * SW + SW / 2, (i / ACROSS | 0) * SH + 113); q.beginPath(); q.rect(-SW / k / 2, -112 / k, SW / k, 138 / k); q.clip(); f(q); q.restore(); };
  for (const [[unit], h] of hidden) { slot(veilG, used, fine(unit), q => { for (const [o, dx, dy] of h.by) Art.put(q, o, dx, dy, true); }); slot(bodyG, used++, fine(unit), q => { const d = unit.kind === K.DEER, s = d ? deerSprite(unit) : unitSprite(unit); if (!d && unit.flip) q.scale(-1, 1); if (Art.here(s)) Art.put(q, s, 0, 0, true); }); }
  if ([...hidden.keys()].some(u => u[0].kind === K.DEER)) { how(bodyG, 'destination-in'); for (let i = 0; i < 3; i++) over(bodyG, bodyG); } // a deer's shadow is part of its picture, and is thinned away
  for (const [x, y] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) over(veilG, veilG, x, y); // leaves let light through; the outline should not break up there
  over(inkG, bodyG); how(inkG, 'source-in'); inkG.fillStyle = '#1b0f08'; inkG.fillRect(0, 0, w, high);
  for (const [x, y] of AROUND) over(maskG, bodyG, x * 2.9, y * 2.9);
  how(maskG, 'source-atop'); used = 0; for (const [[unit]] of hidden) { maskG.fillStyle = LINE[Math.min(2, unit.owner)][+sel.has(unit.id)]; maskG.fillRect(used % ACROSS * SW, (used / ACROSS | 0) * SH, SW, SH); used++; }
  how(maskG, 'destination-over'); maskG.globalAlpha = .8; for (const [x, y] of AROUND) over(maskG, inkG, x * 5, y * 5);
  how(maskG, 'destination-out'); maskG.globalAlpha = 1; over(maskG, bodyG); how(maskG, 'source-over'); maskG.globalAlpha = .5; over(maskG, bodyG); maskG.globalAlpha = 1;
  how(maskG, 'destination-in'); over(maskG, veilG);
  for (const q of [maskG, bodyG, inkG, veilG]) q.restore();
  return place();
}
// The same bright line round one thing alone: whatever the pointer is on, or an order has just gone to.
const glowA = document.createElement('canvas'), glowB = document.createElement('canvas'); let glowKey = [];
function glow(t, colour, strong) {
  if (t.kind === K.FISH) return ring(sx(t.x, t.y), sy(t.x, t.y), 27, colour);
  const d = drawn.find(d => d[2] === t || (d[2].id === t.id && t.id && d[1] < 5 && d[1] !== 3)); if (!d) return; const [, type, e, x0, y0] = d; let s, x = x0, y = y0, flip = false;
  if (type === 0) { if (e.kind === K.FLY) { s = Art.balloon(Math.min(1, e.owner), spin(e)); y -= bob(e); } else { s = unitSprite(e); flip = e.flip; if (isShip(e.kind)) y += swell(e); } }
  else if (type === 4) s = deerSprite(e); else if (type === 6) s = e; else if (type === 1) { if (!e.built) return plot(e.x, e.y, e.size, colour); s = look(e); }
  else if (e.kind === K.TREE) { s = e.down ? Art.log(e.v, e.down, e.id & 1) : Art.tree(e.v); x += leanOf(e.v); } else if (onBeach(e.kind)) s = cast(e); else s = e.kind === K.GOLD ? Art.gold(e.v) : e.kind === K.STONE ? Art.stone(e.v) : Art.bush(e.v);
  if (!Art.here(s)) return; const k = Math.min(2.5, 700 / Math.max(s.w, s.h)), w = Math.ceil((s.w + 10) * k), h = Math.ceil((s.h + 10) * k);
  if (glowKey[0] !== s || glowKey[1] !== colour) {
    glowKey = [s, colour]; for (const c of [glowA, glowB]) { c.width = w; c.height = h; } const a = glowA.getContext('2d'), b = glowB.getContext('2d'); a.setTransform(k, 0, 0, k, (s.ox + 5) * k, (s.oy + 5) * k); Art.put(a, s, 0, 0, true); a.setTransform(1, 0, 0, 1, 0, 0);
    if (s.bare) { a.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 3; i++) a.drawImage(glowA, 0, 0); }
    for (const [i, j] of AROUND) b.drawImage(glowA, i * 1.9 * k, j * 1.9 * k); b.globalCompositeOperation = 'source-in'; b.fillStyle = colour; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-out'; b.drawImage(glowA, 0, 0);
    b.globalCompositeOperation = 'destination-over'; b.globalAlpha = .16; b.drawImage(glowA, 0, 0);
  }
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.globalAlpha = strong ? 1 : .8 + .2 * Math.sin(performance.now() / 170); g.drawImage(glowB, -s.ox - 5, -s.oy - 5, w / k, h / k); g.restore();
}
function deerSprite(e) {
  const dir = Math.round(e.face / (Math.PI / 4)) & 7, stag = e.id % 5 < 2; let f = 0; if (e.hp > 0 && !e.moving) { let t = (clock + e.id * 1370) % 8800; while (t >= GRAZE[f]) t -= GRAZE[f++]; }
  return e.hp <= 0 ? Art.deer(stag, 3, 0, dir) : e.moving ? Art.deer(stag, e.bounds ? 2 : 1, clock / (e.bounds ? 70 : 105) | 0, dir) : Art.deer(stag, 0, f, dir);
}
function drawDeer(e, x, y) {
  if (sel.has(e.id)) ring(x, y, 13, teamRing(2));
  const step = Math.hypot(e.x - e.px, e.y - e.py); if (step) e.bounds = step > .06;
  if (e.hp <= 0 && !ford(e.x, e.y)) pool(x + 3, y - 1, clock - e.dead, 1, 11, e.id);
  Art.put(g, deerSprite(e), x, y);
}
const GRAZE = [1500, 1000, 1100, 90, 90, 900, 800, 900, 800, 1420, 100, 100]; // how long a deer keeps each pose, 8.8 seconds in all
function drawBuilding(e, x, y) {
  if (sel.has(e.id)) plot(e.x, e.y, e.size, teamRing(e.owner));
  if (!e.built) { // each stage rises out of the one before
    const p = e.prog / 1000, s = n => at(e.kind, e.owner, e.x, e.y, n); if (p < .03) { g.globalAlpha = .35 + p * 20; Art.put(g, s(0), x, y); g.globalAlpha = 1; return; }
    if (p < .5) Art.put(g, s(0), x, y); rise(s(1), x, y, (p - .1) / .4); rise(s(2), x, y, (p - .5) / .5); return;
  }
  const s = look(e), stub = (dx, dy, n) => { if (joins(e.x + dx * 1.8 - dy * .5, e.y + dy * 1.8 - dx * .5, e.owner)) stubAt(dx, dy, n, -.5); if (joins(e.x + dx * 1.8 + dy * .5, e.y + dy * 1.8 + dx * .5, e.owner)) stubAt(dx, dy, n, .5); }, stubAt = (dx, dy, n, c) => { const X = e.x + dx * .84 + dy * c, Y = e.y + dy * .84 + dx * c, f = forts.get(tileOf(e.x + dx * 1.5 + dy * c, e.y + dy * 1.5 + dx * c)); if (f && f.kind === K.WALL) Art.put(g, Art.fort(n, e.owner, f.built ? Math.min(5, stageOf(e)) : stageOf(f)), sx(X, Y), sy(X, Y)); };
  if (e.kind === K.TOWER) { stub(-1, 0, 'wa16'); stub(0, -1, 'wa17'); }
  Art.put(g, s, x, y);
  if (e.kind === K.TOWER) { stub(1, 0, 'wa16'); stub(0, 1, 'wa17'); }
  if (e.ladder && stageOf(e) < 5) Art.put(g, Art.fort(isRound(e) ? 'lad2' : joins(e.x, e.y + 1, e.owner) && !joins(e.x + 1, e.y, e.owner) ? 'lad1' : 'lad0', e.owner, 2), x, y);
  if (e.kind === K.MILL) Art.put(g, Art.goatMill(clock / 74 + e.id * 37 | 0), x, y + 7);
  Art.alive(g, s, x, y, e.owner === 1, clock, e.id);
  if (s.stage > 2) burn(s, x, y, 1 - e.hp / e.maxhp, e.id);
}
// Show the lower part of a sprite, up to k of its height.
function rise(s, x, y, k) { k = Math.min(1, k); if (k <= 0) return; const h = Math.round(s.ph * k), top = s.ph - h; Art.part(g, s, 0, top, s.pw, h, x - s.ox, y - s.oy + top * s.h / s.ph, s.w, s.h * k); }
// Two flames at a tenth destroyed, half a dozen at a half, the whole place alight at the end.
function burn(s, x, y, hurt, id) {
  const n = Math.min(s.fires.length / 2, Math.round(1 + hurt * 13)), big = 14 + hurt * 20, order = []; for (let i = 0; i < n; i++) order.push(i); order.sort((a, b) => s.fires[a * 2 + 1] - s.fires[b * 2 + 1]);
  for (const i of order) if (i % 3 === 0) { g.globalAlpha = .75; Art.fire(g, x + s.fires[i * 2] + 5, y + s.fires[i * 2 + 1] - big * .5, big * 2.6, clock * .55 + i * 390 + id * 77, 2); }
  g.globalAlpha = 1; for (const i of order) Art.fire(g, x + s.fires[i * 2], y + s.fires[i * 2 + 1] + 4, big * (.75 + (i * 37 % 10) / 18), clock + i * 270 + id * 90, i % 2);
}
// The burnt shell drops into its own ruins, which smoulder and then fade.
function ruin(f, x, y, u) {
  const age = clock - f.at, k = Math.min(1, age / 1300), s = at(f.k, f.o, f.x, f.y, 6), old = at(f.k, f.o, f.x, f.y, 5); g.globalAlpha = Math.min(1, (1 - u) * 5) * k; Art.put(g, s, x, y); g.globalAlpha = 1;
  // It gives way at one side first: each slice shakes, drops behind the edge of its own plot and leans out as it goes.
  if (age < 1700 && Art.here(old)) {
    const step = 6, k = old.w / old.pw, half = STATS[f.k].size * 32, left = (f.x * 5 + f.y * 3 | 0) % 2;
    for (let p = 0, i = 0; p < old.pw; p += step, i++) {
      const pw = Math.min(step, old.pw - p), c = (p + pw / 2) * k - old.ox, side = Math.max(-1, Math.min(1, c / half)), late = ((left ? 1 - side : 1 + side) / 2) * 620 + ((i >> 2) * 37 % 11) * 13, t = Math.max(0, (age - late) / 820); if (t >= 1) continue;
      const foot = t ? Math.max(0, half * .84 - Math.abs(c)) * .5 : old.h - old.oy, d = t * t * (old.oy + foot), h = Math.min(old.h, old.oy + foot) - d; if (h <= 0) continue;
      const shake = t ? side * t * t * 5 : Math.sin(age / 24) * Math.min(1.3, age / 300); g.globalAlpha = 1 - t * t * .7; Art.part(g, old, p, 0, pw, h / k, x + p * k - old.ox + shake, y - old.oy + d, pw * k + 1, h);
    }
    g.globalAlpha = 1;
  }
  const heat = 1 - age / 16000; if (heat > 0) burn(s, x, y, heat * .55, f.k);
}

// ---- streets: cobbled alleys inside blocks of houses, and worn roads from every building to the Town Centre ----
// Marked out from above, and laid into the ground. Looks only: units walk where they like.
const RS = Ground.MQ, roadC = document.createElement('canvas'), roadG = roadC.getContext('2d', { willReadFrequently: true }); roadC.width = roadC.height = N * RS;
let roadKey = '', streets = { lanes: [], roads: [] };
function layStreets() {
  const own = list.filter(e => e.owner === me && e.size && e.kind !== K.FARM && !isFort(e.kind)), key = own.map(e => e.id).join() + '|' + spots.map(s => s[0] * N + s[1]).join() + '|' + (own.length ? resVer : 0);
  if (key === roadKey) return; roadKey = key;
  const full = new Uint8Array(N * N), home = new Int32Array(N * N), begun = new Uint8Array(N * N), at = (x, y) => y * N + x, inside = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
  const each = (x, y, n, f) => { for (let b = y; b < y + n; b++) for (let a = x; a < x + n; a++) if (inside(a, b)) f(at(a, b), a, b); };
  for (let i = 0; i < N * N; i++) if (terrain[i] === 4 || terrain[i] === 7 || !fog[i]) full[i] = 1;
  for (const o of res) full[at(o.x | 0, o.y | 0)] = 1;
  for (const e of list) if (e.size) each(Math.round(e.x - e.size / 2), Math.round(e.y - e.size / 2), e.size, i => full[i] = 1);
  const homes = own.filter(e => isHome(e.kind)).map(e => [Math.round(e.x - 1), Math.round(e.y - 1), 1]).concat(spots.map(s => [s[0], s[1], 0]));
  homes.forEach(([x, y, b], n) => each(x, y, 2, i => { full[i] = 1; home[i] = n + 1; begun[i] = b; }));
  // Lanes run round every house that has a neighbour, cobbled once building starts there.
  const lane = new Uint8Array(N * N);
  homes.forEach(([x, y], n) => { let near = 0; each(x - 1, y - 1, 4, i => { if (home[i] && home[i] !== n + 1) near = 1; }); each(x - 2, y - 2, 6, i => { if (home[i] && home[i] !== n + 1) near = 1; }); if (near) each(x - 1, y - 1, 4, i => { if (!full[i]) lane[i] = 1; }); });
  const lanes = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (lane[at(x, y)]) {
    let on = 0; each(x - 1, y - 1, 3, i => { if (begun[i]) on = 1; }); lanes.push([x, y, on]);
  }
  // One flood out from the Town Centre; lanes are cheap to follow, so roads merge and share streets.
  const roads = [], town = own.find(e => e.kind === K.TOWN);
  if (town) {
    const cost = new Float32Array(N * N).fill(1e9), from = new Int32Array(N * N).fill(-1), used = new Uint8Array(N * N), q = Array.from({ length: 400 }, () => []);
    each(Math.round(town.x - 3), Math.round(town.y - 3), 6, i => { if (!full[i]) { cost[i] = 0; q[0].push(i); } });
    for (let c = 0; c < q.length; c++) for (const i of q[c]) { if (Math.round(cost[i] * 4) < c) continue; const x = i % N, y = i / N | 0;
      each(x - 1, y - 1, 3, (j, a, b) => { if (full[j] || (a !== x && b !== y && (full[at(a, y)] || full[at(x, b)]))) return; const n = cost[i] + (lane[j] ? .5 : 1) * (a !== x && b !== y ? 1.5 : 1); if (n < cost[j] - .01) { cost[j] = n; from[j] = i; const k = Math.round(n * 4); if (k < q.length) q[k].push(j); } }); }
    const link = tiles => { let best = -1; for (const i of tiles) if (cost[i] < 1e9 && (best < 0 || cost[i] < cost[best])) best = i; if (best < 0) return; const path = []; for (let i = best; i >= 0; i = from[i]) { path.push([i % N + .5, (i / N | 0) + .5]); if (used[i]) break; used[i] = 1; } if (path.length > 1) roads.push(path); };
    const seen = new Uint8Array(N * N);
    for (const [x, y] of lanes) { const s = at(x, y); if (seen[s]) continue; const group = [s]; seen[s] = 1; for (const i of group) each(i % N - 1, (i / N | 0) - 1, 3, j => { if (lane[j] && !seen[j]) { seen[j] = 1; group.push(j); } }); link(group); }
    for (const e of own) if (e !== town) { const edge = []; let onLane = 0; each(Math.round(e.x - e.size / 2) - 1, Math.round(e.y - e.size / 2) - 1, e.size + 2, i => { if (!full[i]) edge.push(i); if (lane[i]) onLane = 1; }); if (!onLane) link(edge); }
    // Trodden ground in front of the Town Centre.
    const h = town.size / 2 + .35; if (roads.length) roads.push([[-h, -h], [h, -h], [h, h], [-h, h], [-h, -h]].map(([a, b]) => [town.x + a, town.y + b]));
  }
  streets = { lanes, roads };
  paintStreets();
}
function paintStreets() { // red where dirt is worn, green where cobbles are laid; the ground does the rest
  const q = roadG; q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, N * RS, N * RS); q.globalCompositeOperation = 'lighten'; q.lineCap = q.lineJoin = 'round';
  const trace = p => { q.beginPath(); q.moveTo(p[0][0] * RS, p[0][1] * RS); for (let i = 1; i < p.length - 1; i++) q.quadraticCurveTo(p[i][0] * RS, p[i][1] * RS, (p[i][0] + p[i + 1][0]) / 2 * RS, (p[i][1] + p[i + 1][1]) / 2 * RS); const z = p[p.length - 1]; q.lineTo(z[0] * RS, z[1] * RS); };
  for (const [w, c] of [[1.1, '#500000'], [.8, '#a00000'], [.5, '#f00000']]) { q.strokeStyle = q.fillStyle = c; q.lineWidth = w * RS; for (const p of streets.roads) { trace(p); q.stroke(); } const m = (1.1 - w) / 2; for (const [x, y] of streets.lanes) q.fillRect((x - .05 + m) * RS, (y - .05 + m) * RS, (1.1 - m * 2) * RS, (1.1 - m * 2) * RS); }
  q.fillStyle = '#00ff00'; for (const [x, y, stone] of streets.lanes) if (stone) q.fillRect(x * RS, y * RS, RS, RS);
  ground.pave(q.getImageData(0, 0, N * RS, N * RS).data);
}

function draw(dt) {
  const al = playing && (paused || held) ? 1 : Math.min(1, acc / TICK);
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#14110d'; g.fillRect(0, 0, W, Hh);
  g.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (W / 2 - cam.x * cam.z), dpr * (viewMid() - cam.y * cam.z));
  g.imageSmoothingQuality = 'medium';
  const l = cam.x - W / 2 / cam.z - 150, r = cam.x + W / 2 / cam.z + 150, t = cam.y - viewMid() / cam.z - 60, b = cam.y + (Hh - viewMid()) / cam.z + 190;
  if (playing) layStreets(); ground.work(4); ground.draw(g, l + 150, t + 60, r - 150, b - 190, cam.z * dpr >= 1); g.imageSmoothingQuality = 'medium';
  const vis = (x, y) => x > l && x < r && y > t && y < b;
  // river glints
  g.lineWidth = .9; for (const [wx, wy, p] of glints) { const x = sx(wx, wy), y = sy(wx, wy); if (!vis(x, y)) continue; const a = Math.sin(clock / 700 + p); if (a > .2) { g.strokeStyle = `rgba(226,240,236,${(a - .2) * .4})`; g.beginPath(); g.moveTo(x - 5 * a, y); g.lineTo(x + 5 * a, y); g.stroke(); } }
  if (playing) for (const [a, b, k] of spots) { const x = sx(a + 1, b + 1), y = sy(a + 1, b + 1); if (vis(x, y)) Art.put(g, Art.lot(k), x, y); }
  const items = [];
  fx = fx.filter(f => clock - f.at < f.life);
  for (const f of fx) { const x = sx(f.x, f.y), y = sy(f.x, f.y), u = (clock - f.at) / f.life; if (u < 0 || !vis(x, y)) continue; if (f.t === 'wave') { g.strokeStyle = `rgba(232,244,240,${.55 * (1 - u)})`; g.lineWidth = 1.3; g.beginPath(); g.ellipse(x, y, f.r * (.4 + u * 1.6), f.r * (.2 + u * .8), 0, 0, 7); g.stroke(); continue; } if (f.t === 'body' && !isShip(f.k) && !ford(f.x, f.y)) pool(x - Math.sin(f.face) * 14, y - Math.cos(f.face) * 6 + 2.5, clock - f.at - 350, (1 - u) * 4, 12, f.seed); if (f.t === 'field' || f.t === 'stump') { g.globalAlpha = Math.min(1, (1 - u) * 4); if (f.t === 'stump') { const s = Art.stump(f.v), a = g.globalAlpha; g.globalAlpha = a * .38; Art.put(g, s.shadow, x + leanOf(f.v), y); g.globalAlpha = a; Art.put(g, s, x + leanOf(f.v), y); } else Art.put(g, Art.farm(0), x, y); g.globalAlpha = 1; } else items.push([f.x + f.y, 3, f, x, y, u]); }
  for (const e of list) {
    const wx = e.px + (e.x - e.px) * al, wy = e.py + (e.y - e.py) * al, x = sx(wx, wy), y = sy(wx, wy); if (!vis(x, y)) continue;
    if (e.kind === K.FARM) { if (e.owner === 1) plot(e.x, e.y, 2.94, 'rgba(60,100,220,.7)'); if (sel.has(e.id)) plot(e.x, e.y, 3, teamRing(e.owner)); if (!e.built) { Art.put(g, Art.farm(0), x, y); if (e.prog) bar(x, y - 10, 40, e.prog / 1000, '#e6c65e'); } else Art.put(g, Art.farm(1 + Math.min(3, (250 - e.amount) / 45 | 0) || 1), x, y); continue; }
    if (e.size) { const s = look(e).shadow; g.globalAlpha = .5; Art.put(g, s, x, y); g.globalAlpha = 1; }
    if (e.kind === K.FLY) { if (sel.has(e.id)) ring(x, y, 18, teamRing(e.owner)); Art.blob(g, x, y, 25, 12, 'rgba(16,12,8,.32)'); items.push([1e6 + wx + wy, 0, e, x, y]); continue; } // over everything else
    if (!e.size && forts.size && isMan(e.kind)) { // on a wall, or in the tunnel of a gate or the rooms of a tower
      const f = forts.get(tileOf(wx, wy)), up = e.h0 + (e.h - e.h0) * al; if (f && f.built && f.owner === e.owner && (f.kind === K.TOWER || f.kind === K.GATE && !up)) continue;
      if (up || f) { items.push([wx + wy + (up ? .55 : 0), 0, e, x, y - up]); continue; }
    }
    items.push([wx + wy, e.kind === K.DEER ? 4 : e.size ? 1 : 0, e, x, y]);
  }
  if (Pets.count) Pets.each(clock, (p, kind, pace, f, dir) => { if (fog[(p.y | 0) * N + (p.x | 0)] !== 2 && playing) return; const x = sx(p.x, p.y), y = sy(p.x, p.y); if (vis(x, y)) items.push([p.x + p.y, 6, Art.pet(kind, pace, f, dir), x, y]); });
  beasts = []; if (Wild.count) Wild.each(clock, (p, kind, pace, f, dir) => {
    const i = (p.y | 0) * N + (p.x | 0); if (fog[i] !== 2 && playing) return; const x = sx(p.x, p.y), y = sy(p.x, p.y); if (!vis(x, y)) return; const s = Art.pet(kind, pace, f, dir); beasts.push([p, s, x, y]); items.push([p.x + p.y, 6, s, x, y]);
    if (terrain[i] === 4) { const w = kind === 'gator' ? 21 : 7; for (let k = 0; k < 2; k++) { const u = (clock / (p.to ? 1100 : 2600) + k * .5 + p.i * .37) % 1; g.strokeStyle = `rgba(226,240,236,${.34 * (1 - u)})`; g.lineWidth = .8; g.beginPath(); g.ellipse(x, y, w * (.7 + u * .7), w * (.34 + u * .4), 0, 0, 7); g.stroke(); } } // rings on the water
  });
  g.globalAlpha = .38;
  for (const o of ground.crags) if (vis(o.X, o.Y) && fogA[(o.y | 0) * N + (o.x | 0)] < .98) { if (!o.cliff || o.s.h < 24) Art.put(g, o.s.shadow, o.X, o.Y); items.push([o.x + o.y, 5, o, o.X, o.Y]); }
  for (const o of res) { const x = sx(o.x, o.y), y = sy(o.x, o.y); if (!vis(x, y) || fogA[(o.y | 0) * N + (o.x | 0)] >= .98) continue; if (o.kind === K.FISH) { g.globalAlpha = 1; shoal(g, x, y, o.id % 97, clock); if (sel.has(o.id)) ring(x, y, 27, teamRing(2)); g.globalAlpha = .38; items.push([o.x + o.y, 2, o, x, y]); continue; } if (onBeach(o.kind)) { items.push([o.x + o.y, 2, o, x, y]); continue; } Art.put(g, (o.kind === K.TREE ? o.down ? landed(o) ? Art.log(o.v, o.down, o.id & 1) : Art.stump(o.v) : Art.tree(o.v) : o.kind === K.GOLD ? Art.gold(o.v) : o.kind === K.STONE ? Art.stone(o.v) : Art.bush(o.v)).shadow, x + (o.kind === K.TREE ? leanOf(o.v) : 0), y); items.push([o.x + o.y, 2, o, x, y]); }
  g.globalAlpha = 1;
  items.sort((p, q) => p[0] - q[0]);
  drawn = items;
  const behind = playing ? outlines(items) : new Map(); let nth = 0;
  for (const [, t, e, x, y, u] of items) {
    if (t === 0 && e.kind === K.FLY) drawBalloon(e, x, y);
    else if (t === 0) drawUnit(e, x, y);
    else if (t === 1) drawBuilding(e, x, y);
    else if (t === 4) drawDeer(e, x, y);
    else if (t === 5) Art.put(g, e.s, x, y);
    else if (t === 6) { if (Art.here(e)) Art.put(g, e, x, y); }
    else if (t === 2 && e.kind === K.FISH) { } // drawn with the water
    else if (t === 2) {
      if (sel.has(e.id)) ring(x, y, e.kind === K.WRECK ? 54 : 17, teamRing(2));
      if (e.kind === K.TREE) {
        const tx = x + leanOf(e.v); if (e.down) Art.put(g, Art.stump(e.v), tx, y); if (!e.down || landed(e)) Art.put(g, e.down ? Art.log(e.v, e.down, e.id & 1) : Art.tree(e.v), tx, y);
        if (fells.has(e.id) && !e.down) { Art.seg(g, [tx - 4, y - 9], [tx + 4, y - 8], '#5c0f16', 4); Art.seg(g, [tx - 4, y - 9.4], [tx + 4, y - 8.4], '#d83a42', 2.6); } // tied with red cloth: to be felled
      } else if (onBeach(e.kind)) { const s = cast(e); if (Art.here(s)) Art.put(g, s, x, y); } else Art.put(g, e.kind === K.GOLD ? Art.gold(e.v) : e.kind === K.STONE ? Art.stone(e.v) : Art.bush(e.v), x, y);
    }
    else if (e.t === 'rubble') ruin(e, x, y, u);
    else if (e.t === 'puff') { g.globalAlpha = .5 * (1 - u); Art.blob(g, x, y - u * 34, e.r * (1 + u), e.r * (.8 + u), '#a59b88'); g.globalAlpha = 1; }
    else if (e.t === 'fell') { g.save(); g.translate(x + leanOf(e.v), y); g.rotate(Math.min(1, u * 1.9) ** 2.4 * 1.45 * (e.left ? -1 : 1)); g.globalAlpha = u > .7 ? (1 - u) / .3 : 1; Art.put(g, Art.tree(e.v), 0, 0); g.restore(); }
    else if (e.t === 'flash') { const L = e.far + 20 * u, X = x + e.ux * L, Y = y + e.uy * L - e.high; g.globalAlpha = 1 - u * u; for (const [r, c] of [[15, 'rgba(255,150,50,.5)'], [9, '#ffc04a'], [5, '#fff4c8']]) { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, r * (1 + u * .5), r * .62, Math.atan2(e.uy, e.ux || .001), 0, 7); g.fill(); } g.globalAlpha = 1; }
    else if (e.t === 'powder') { const q = 1 - (1 - u) ** 3; g.globalAlpha = .55 * (1 - u) * Math.min(1, u * 12); Art.blob(g, x + e.px + e.vx * q, y + e.py + e.vy * q - u * 15, e.r * (1 + q * 1.5), e.r * (.8 + q * 1.2), '#e4e0d6'); g.globalAlpha = 1; }
    else if (e.t === 'dust') { const q = 1 - (1 - u) ** 2; g.globalAlpha = .62 * Math.min(1, u * 6) * (1 - u); const w = e.r * (1 + q * 1.5), h = e.r * (.75 + q); g.drawImage(Art.haze().c, x + e.vx * q * 1.4 - w, y + e.vy * q * 1.4 - q * 16 - h, w * 2, h * 2); g.globalAlpha = 1; }
    else if (e.t === 'bit') { // up, over, and still where it lands
      const s = (clock - e.at) / 1000, end = (e.up + Math.sqrt(e.up * e.up + 520 * e.from)) / 260, q = Math.min(s, end), h = Math.max(0, e.from + e.up * q - 130 * q * q); g.save(); g.globalAlpha = Math.min(1, (1 - u) * 3); g.translate(x + e.vx * q, y + e.vy * q - h); g.rotate(e.spin * q); g.fillStyle = e.c; g.fillRect(-e.w / 2, -1, e.w, 2); g.restore(); }
    else if (e.t === 'drop') { const s = u * e.life / 1000; g.globalAlpha = 1 - u * u; Art.blob(g, x + e.vx * s, y + e.vy * s - Math.max(0, 17 + e.up * s - 110 * s * s), e.r, e.r, '#8c1414'); g.globalAlpha = 1; }
    else if (e.t === 'crash') { g.save(); g.translate(x, y - LIFT * (1 - u * u)); g.rotate(u * u * .7); g.scale(1 - u * .35, 1 - u * .3); g.globalAlpha = u > .85 ? (1 - u) / .15 : 1; Art.put(g, Art.balloon(e.o, u * 40), 0, 0); g.restore(); }
    else if (e.t === 'spark') { const X = x + e.dx + Math.sin(u * 6 + e.dx) * 2, Y = y - 8 - e.up - u * 20; g.globalAlpha = Math.sin(u * Math.PI); Art.seg(g, [X - 2.6, Y], [X + 2.6, Y], '#ffe9a0', 1.5); Art.seg(g, [X, Y - 3.4], [X, Y + 3.4], '#fffbe6', 1.5); g.globalAlpha = 1; }
    else if (e.t === 'beat') { g.globalAlpha = (1 - u) * .5; ring(x, y, 12 + u * 120, '#ffe07a'); g.globalAlpha = 1; }
    else if (e.t === 'note') { g.globalAlpha = Math.min(1, (1 - u) * 2); g.font = '700 15px serif'; g.textAlign = 'center'; g.fillStyle = '#2f1c0b'; const X = x + Math.sin(e.s + u * 5) * 9, Y = y - 44 - u * 26; g.fillText(e.v, X + 1, Y + 1); g.fillStyle = '#ffe9a0'; g.fillText(e.v, X, Y); g.globalAlpha = 1; }
    else if (e.t === 'body') drawBody(e, x, y);
    const seen = behind.get(nth++); if (seen) for (const [a, b, ux, uy, k] of seen) g.drawImage(mask, a, b, SW, SH, ux - SW / k / 2, uy - 113 / k, SW / k, SH / k);
  }
  for (const [ax, ay, bx, by, age, dur, how] of shots) {
    const rock = how & 1, f = forts.size && forts.get(tileOf(ax, ay)), from = how & 2 ? LIFT : f ? f.kind === K.TOWER ? 74 : riseOf(f) : castles.some(c => Math.hypot(c.x - ax, c.y - ay) < 1) ? 118 : terrain[tileOf(ax, ay)] === 4 ? 34 : 0, to = how & 4 ? LIFT + 45 : 0;
    const p = Math.min(1, (age + al) / dur), at = q => { const x = ax + (bx - ax) * q, y = ay + (by - ay) * q; return [sx(x, y), sy(x, y) - 17 - Math.sin(q * Math.PI) * dur * (from ? .3 : 1.6) + q * 5 - from - (to - from) * q]; };
    if (how & 16) { const q = at(p), o = at(Math.max(0, p - .22)), low = Y => Y + Math.sin(p * Math.PI) * dur * 1.1 - 2; g.globalAlpha = .35; Art.seg(g, [o[0], low(o[1])], [q[0], low(q[1])], '#e9e4d8', 3.2); g.globalAlpha = 1; Art.blob(g, q[0], low(q[1]), 3.6, 3.6, '#1e1f22'); Art.blob(g, q[0] - 1, low(q[1]) - 1.1, 1.3, 1.1, '#7d828a'); continue; }
    if (how & 32) { const q = at(p), o = at(Math.max(0, p - .12)), l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, ux = (q[0] - o[0]) / l, uy = (q[1] - o[1]) / l; Art.seg(g, [q[0] - ux * 25, q[1] - uy * 25], q, '#6b4626', 1.9); Art.seg(g, [q[0] - ux * 5, q[1] - uy * 5], q, '#dfe5e8', 2.4); continue; }
    if (how & 8) { // from a siege machine: big, high and slow, with its shadow running along underneath
      const A = at(p), x = ax + (bx - ax) * p, y = ay + (by - ay) * p, Y = A[1] - 42 * (1 - p); Art.blob(g, sx(x, y), sy(x, y), 6, 3, 'rgba(16,12,8,.4)'); Art.blob(g, A[0], Y, 5.6, 5.2, '#3b342b'); Art.blob(g, A[0] - .6, Y - .8, 4.5, 4, '#9a9080'); Art.blob(g, A[0] - 1.6, Y - 2, 2, 1.6, '#c4baa6'); continue;
    }
    if (rock) { const A = at(p); Art.blob(g, A[0], A[1], 2.7, 2.5, '#3b342b'); Art.blob(g, A[0] - .5, A[1] - .6, 1.8, 1.5, '#b3a994'); continue; }
    const A = at(p), B = at(Math.max(0, p - .12)), L = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, ux = (A[0] - B[0]) / L, uy = (A[1] - B[1]) / L; Art.seg(g, [A[0] - ux * 11, A[1] - uy * 11], A, '#4a3119', 1.6); Art.blob(g, A[0], A[1], 1.5, 1.5, '#dfe5e8');
  }
  // bars, rally flags
  for (const [, t, e, x, y] of items) if (t < 2 || t === 4) {
    const s = sel.has(e.id), tall = e.size ? topOf(e) + 12 : e.kind === K.FLY ? bob(e) + 154 : e.kind === K.TREB ? 98 : e.kind === K.RAM ? 86 : e.kind === K.CAT ? 82 : isSiege(e.kind) ? 74 : isShip(e.kind) ? e.kind === K.FISHER ? 76 : e.kind === K.GUNSHIP ? 122 : 114 : 40;
    if (t !== 4 && (s || (e.built && e.hp < e.maxhp && (e.size || e.hp < e.maxhp * .99)))) bar(x, y - tall, e.size ? e.size * 18 : isSiege(e.kind) || isShip(e.kind) ? 34 : 20, e.hp / e.maxhp);
    if (!e.built) bar(x, y - tall + 7, e.size * 18, e.prog / 1000, '#e6c65e'); else if (e.size && e.owner === me && e.q) bar(x, y - tall + 7, e.size * 18, e.prog / 1000, '#8fc4e6'); if (e.era && e.owner === me) bar(x, y - tall + (e.q ? 15 : 7), e.size * 18, e.era / 1000, '#ffd95e');
    if (e.size && e.owner === me && hosts(e)) garrisonFlag(x - e.size * 20, y - tall * .5, e.carry); if (e.kind === K.FERRY && e.owner === me && e.carry) garrisonFlag(x - 34, y - 62, e.carry);
  }
  if (playing) for (const id of sel) { const p = rallies.get(id); if (p) { const x = sx(p[0], p[1]), y = sy(p[0], p[1]); Art.seg(g, [x, y], [x, y - 20], '#4a3119', 2); Art.poly(g, [[x, y - 20], [x + 13, y - 16], [x, y - 11]], me ? '#2f55b0' : '#b3202c'); } }
  // Nobody below has the faintest idea what that thing is: it is some centuries early.
  const flyers = items.filter(i => i[2] && i[2].kind === K.FLY).map(i => i[2]);
  if (flyers.length) for (const [, t, e, x, y] of items) if (t < 2 && !e.size && isMan(e.kind) && e.kind !== K.FLY && e.st !== 2 && flyers.some(f => Math.hypot(f.x - e.x, f.y - e.y) < 6.5)) {
    const beat = (clock / 1000 + e.id * .77) % 3.2; if (beat > 2.4) continue; const pop = Math.min(1, beat * 5), Y = y - 43 - Math.sin(beat * 4) * 2;
    g.save(); g.translate(x + 1, Y); g.scale(pop, pop); g.rotate(Math.sin(beat * 5 + e.id) * .16); g.font = '800 21px Alegreya,Georgia,serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#2f1c0b'; g.strokeText('?', 0, 0); g.fillStyle = '#ffe07a'; g.fillText('?', 0, 0); g.restore();
  }
  Birds.step(playing && (paused || held) ? 0 : dt, N); const wings = [];
  g.globalAlpha = .3; Birds.each(clock, (kind, n, x, y, high, far) => { const u = x - far * .125, v = y - far * .925, X = sx(x, y), Y = flat(x, y) - high + 12; if (vis(sx(u, v), sy(u, v))) Art.put(g, Art.bird(kind, n).shadow, sx(u, v), sy(u, v)); if (vis(X, Y)) wings.push([Art.bird(kind, n), X, Y]); }); g.globalAlpha = 1;
  for (const w of wings) Art.put(g, ...w);
  drawFog(dt);
  for (const m of marks) { const u = (clock - m.at) / 500; if (u < 1) { g.globalAlpha = 1 - u; ring(sx(m.x, m.y), sy(m.x, m.y), 18 * (1 - u) + 3, m.c); g.globalAlpha = 1; } } marks = marks.filter(m => clock - m.at < 500);
  point(); showHover();
  if (placing) ghost();
  g.setTransform(dpr, 0, 0, dpr, 0, 0); label();
  if (drag && drag.box) { const { x0, y0, x, y } = drag; g.strokeStyle = '#fff6df'; g.lineWidth = 1.5; g.fillStyle = 'rgba(255,246,223,.12)'; g.fillRect(x0, y0, x - x0, y - y0); g.strokeRect(x0, y0, x - x0, y - y0); }
}
let drawn = [], beasts = [], marks = [], glints = [], drag = null, mouse = { x: 0, y: 0, in: false }; const rallies = new Map();
const corner = p => { const [x, y] = toWorld(mouse.x, mouse.y); return [Math.round(x - p.w / 2), Math.round(y - p.h / 2)]; };
const spot = () => {
  const n = STATS[placing].size, [x, y] = toWorld(mouse.x, mouse.y), a = Math.round(x - n / 2), b = Math.round(y - n / 2); if (placing !== K.DOCK || X.game_can_place(H, K.DOCK, a, b) === 1) return [a, b, n];
  let best = [a, b, n], d = 16; for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) { const q = (a + i + n / 2 - x) ** 2 + (b + j + n / 2 - y) ** 2; if (q < d && X.game_can_place(H, K.DOCK, a + i, b + j) === 1) { d = q; best = [a + i, b + j, n]; } } return best; // a dock slides to the nearest place along the shore
};
// Where a line of wall goes: along the longer way first, then round the corner, as the sim lays it.
let wallFrom = null;
function wallLine([x, y], [a, b]) { const out = [], wide = Math.abs(a - x) >= Math.abs(b - y); for (let i = 0; i < 60; i++) { out.push([x, y]); if (x === a && y === b) break; if (x !== a && (wide || y === b)) x += Math.sign(a - x); else y += Math.sign(b - y); } return out; }
// Rows of houses: a block of the size picked, or as many as fit between where the drag began and the pointer.
let rowFrom = null;
const PC = i => i * 2 + (i >> 1), PR = j => j * 2 + (j / 3 | 0), fitIn = (f, d) => { let n = 1; while (n < 10 && f(n) <= d) n++; return n; };
function rowsAt() {
  let x, y, cols, rows, block = 0; if (planN > 1) { const p = planOf(planN);[x, y] = corner(p); cols = rows = block = planN; }
  else { [x, y] = spot(); cols = rows = 1; if (rowFrom) { const [a, b] = rowFrom; cols = fitIn(PC, Math.abs(x - a)); rows = fitIn(PR, Math.abs(y - b)); x = x < a ? a - PC(cols - 1) : a; y = y < b ? b - PR(rows - 1) : b; } }
  const n = X.game_rows(H, cols, rows, x, y, block, buf, 400), v = i32(buf, n * 4), cells = []; for (let i = 0; i < n; i++) cells.push([v[i * 4], v[i * 4 + 1], v[i * 4 + 2], v[i * 4 + 3]]); return { x, y, cols, rows, cells };
}
function layRows() {
  const p = rowsAt(); rowFrom = null; if (p.cols * p.rows < 2) return build(); const ids = mine().filter(e => e.kind === 1).map(e => e.id);
  if (result(command(20, p.cols + 256 * p.rows, p.x, p.y, ids))) { Snd.play('hammer'); say(planClear ? 'Rows marked out. Villagers clear the trees and build as they go.' : 'Rows marked out. Villagers build them as you have the wood.'); if (!keys.Shift) placing = 0; } after();
}
function layWall() {
  const ids = mine().filter(e => e.kind === 1).map(e => e.id), [x, y] = spot(), [a, b] = wallFrom; wallFrom = null;
  if (result(command(18, a + b * N, x + y * N, 0, ids))) Snd.play('hammer'); after();
}
function ghost() {
  if (placing === K.WALL) {
    const to = spot(), line = wallLine(wallFrom || to, to), on = new Set(line.map(([a, b]) => b * N + a)), ok = line.map(([a, b]) => X.game_can_place(H, K.WALL, a, b) === 1), can = Math.floor(info[2] / STATS[K.WALL].wood); let n = 0;
    const order = line.map((p, i) => [p, ok[i] && ++n <= can]).sort((p, q) => p[0][0] + p[0][1] - q[0][0] - q[0][1]);
    for (const [[a, b], good] of order) plot(a + .5, b + .5, 1, good ? '#e9ffb8' : '#ff6b52', good ? 'rgba(190,240,110,.3)' : 'rgba(230,60,40,.4)');
    g.globalAlpha = .75; for (const [[a, b], good] of order) if (good) { const j = (u, v) => on.has((b + v) * N + a + u) || joins(a + u + .5, b + v + .5, me); Art.put(g, Art.fort('wa' + (j(1, 0) | j(-1, 0) << 1 | j(0, 1) << 2 | j(0, -1) << 3), me, 2), sx(a + .5, b + .5), sy(a + .5, b + .5)); } g.globalAlpha = 1;
    if (wallFrom) hover = { key: 'wall', t: null, how: { say: `${Math.min(n, can)} pieces, ${Math.min(n, can) * STATS[K.WALL].wood} wood`, sub: n > can ? 'Not enough wood for all of it' : 'Let go, or click, to build', c: n > can ? HOSTILE : KIND } }; return;
  }
  if (placing === K.HOUSE) {
    const p = rowsAt(), cells = p.cells.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]), good = cells.filter(c => c[3]), many = p.cols * p.rows > 1, tint = ['#ff6b52', '#e9ffb8', '#ffd36b'], wash = ['rgba(230,60,40,.3)', 'rgba(190,240,110,.3)', 'rgba(240,180,50,.34)'], blocked = c => !many && c[3] === 2 ? 0 : c[3];
    for (const c of cells) plot(c[0] + 1, c[1] + 1, many ? 1.9 : 2, tint[blocked(c)], wash[blocked(c)]);
    g.globalAlpha = .72; for (const c of cells) if (blocked(c) || !many) { const X = sx(c[0] + 1, c[1] + 1), Y = sy(c[0] + 1, c[1] + 1); Art.put(g, Art.house(shape(c[2], c[0] + 1, c[1] + 1), me), X, Y); } g.globalAlpha = 1;
    planFit = good.length; planClear = good.filter(c => c[3] === 2).length; const beds = good.reduce((s, c) => s + STATS[c[2]].beds, 0), some = k => good.filter(c => c[2] === k).length, extra = [[K.FLATS, 'apartment house'], [K.CHAPEL, 'chapel'], [K.SCHOOL, 'school']].filter(([k]) => some(k)).map(([k, n]) => some(k) + ' ' + n + (some(k) > 1 ? 's' : '')).join(', ');
    if (many ? good.length : blocked(cells[0]) && cells[0][2] !== K.HOUSE) hover = { key: 'home', t: null, how: { say: many ? `${good.length} homes for ${beds} people` : `${NAME[cells[0][2]]}, room for ${beds}`, sub: many ? (extra ? 'With ' + extra + '. ' : '') + `${good.length * STATS[K.HOUSE].wood} wood, paid house by house` : 'For the price of a house', c: KIND } }; return;
  }
  const [tx, ty, n] = spot(), ok = X.game_can_place(H, placing, tx, ty) === 1, c = [tx + n / 2, ty + n / 2], x = sx(...c), y = sy(...c);
  plot(c[0], c[1], n, ok ? '#e9ffb8' : '#ff6b52', ok ? 'rgba(190,240,110,.3)' : 'rgba(230,60,40,.4)'); g.globalAlpha = .72; Art.put(g, placing === K.FARM ? Art.farm(1) : isFort(placing) ? fort(placing, me, c[0], c[1], 2) : at(placing, me, c[0], c[1], 2), x, y); g.globalAlpha = 1;
}

// ---- minimap ----
const mm = $('mini'), mg = mm.getContext('2d'), mt = document.createElement('canvas'); mt.width = mt.height = N; const mtg = mt.getContext('2d');
const SOIL = [[112, 139, 58], [147, 146, 72], [88, 126, 50], [190, 160, 108], [70, 130, 150], [190, 172, 118], [122, 114, 100], [142, 178, 172]];
function minimap() {
  const I = mtg.createImageData(N, N), d = I.data, C = SOIL;
  for (let i = 0; i < N * N; i++) { const f = fog[i], c = C[terrain[i]], m = (f === 2 ? 1 : f ? .62 : 0) * (1 + ground.high(i % N + .5, (i / N | 0) + .5) / 110); for (let k = 0; k < 3; k++) d[i * 4 + k] = c[k] * m + 14 * (1 - m); d[i * 4 + 3] = 255; }
  for (const o of res) { const i = (o.y | 0) * N + (o.x | 0); if (!fog[i]) continue; const c = o.kind === K.TREE ? [44, 74, 32] : o.kind === K.GOLD ? [255, 214, 70] : o.kind === K.STONE ? [226, 226, 220] : o.kind === K.WRECK ? [255, 190, 60] : o.kind === K.SHELL ? [255, 132, 84] : o.kind === K.FISH ? [206, 236, 240] : [214, 70, 110], m = fog[i] === 2 ? 1 : .68; for (let k = 0; k < 3; k++) d[i * 4 + k] = c[k] * m; }
  mtg.putImageData(I, 0, 0);
  const w = mm.width, h = mm.height, s = w / (2 * N); mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, w, h); mg.setTransform(s, s / 2, -s, s / 2, w / 2, 0); mg.imageSmoothingEnabled = false; mg.drawImage(mt, 0, 0);
  for (const e of list) { if (e.owner === 2) continue; mg.fillStyle = sel.has(e.id) ? '#fff' : e.owner ? '#5b8cff' : '#ff4a4a'; const q = e.size ? e.size : isShip(e.kind) ? 2.4 : 1.7; mg.fillRect(e.x - q / 2, e.y - q / 2, q, q); }
  if (alarmAt && clock - alarmAt[2] < 6000 && (clock / 250 | 0) % 2) { mg.strokeStyle = '#fff'; mg.lineWidth = 1; mg.strokeRect(alarmAt[0] - 4, alarmAt[1] - 4, 8, 8); }
  mg.setTransform(1, 0, 0, 1, 0, 0); const q = ([x, y]) => [(x - y) * s + w / 2, (x + y) * s / 2], a = q(toWorld(0, topH)), b = q(toWorld(W, Hh - barH)); mg.strokeStyle = '#fff6df'; mg.lineWidth = dpr; mg.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
}
const miniAt = e => { const r = mm.getBoundingClientRect(), s = r.width / (2 * N), a = (e.clientX - r.left - r.width / 2) / s, b = (e.clientY - r.top) / (s / 2); return [Math.max(0, Math.min(N, (a + b) / 2)), Math.max(0, Math.min(N, (b - a) / 2))]; };
mm.addEventListener('pointerdown', e => { e.preventDefault(); mm.setPointerCapture(e.pointerId); const p = miniAt(e), attack = aiming === 'attack'; if (e.button === 2 || attack) order(p[0], p[1], null, attack); else lookAt(...p); if (attack) aiming = false; });
mm.addEventListener('pointermove', e => { if (e.buttons & 1) lookAt(...miniAt(e)); });

// ---- picking and orders ----
const mine = () => [...sel].map(i => ents.get(i)).filter(e => e && e.owner === me);
const under = (px, py) => [(px - W / 2) / cam.z + cam.x, (py - viewMid()) / cam.z + cam.y];
function onBuilding(e, dx, up, tx, ty) {
  if (Math.abs(tx - e.x) < e.size / 2 && Math.abs(ty - e.y) < e.size / 2) return true;
  const height = topOf(e); if (!e.built && up > (height + e.size * 16) * e.prog / 1000 - e.size * 16) return false;
  if (e.kind === K.WALL) return up > -8 && up < (isRound(e) ? 54 : 42) && Math.abs(dx) < 26;
  if (e.kind === K.TOWN && up > 99) return up < height && Math.abs(dx - (e.owner ? 10 : 32)) < 23; // only the belfry reaches the upper third of the town centre
  return up > 0 && up < height && Math.abs(dx) < e.size * (27 - 12 * (up / height) ** 3);
}
// What stands still under a spot. Gold and berries win over any tree, however wide its crown, and a building over the crown of a tree in front of it.
function standing(px, py, onlyBuildings) {
  const [wx, wy] = under(px, py), [tx, ty] = toWorld(px, py); let house = null, crown = null, small = null, near = 1;
  for (let i = drawn.length - 1; i >= 0; i--) {
    const [, t, e, x, y] = drawn[i], dx = wx - x, up = y - wy;
    if (t === 1 && !house && onBuilding(e, dx, up, tx, ty)) { if (!small) house = e; }
    if (t !== 2 || onlyBuildings) continue;
    if (e.kind === K.TREE) { const trunk = dx - leanOf(e.v), h = Art.treeHeight(e.v); if (e.down) { const along = e.id & 1 ? -trunk : trunk; if (along > -9 && along < (e.down > 2 ? 58 : 88) && up > -9 && up < (e.down > 1 ? 14 : 24)) house ||= e; continue; } if (up <= -7) continue; if (Math.abs(trunk) < 7 && up < h * .5) { house ||= e; } else if (!crown && (Math.abs(trunk) < 9 && up < h * .6 || (trunk / (Art.tree(e.v).w * .42)) ** 2 + ((up / h - .6) / .39) ** 2 < 1)) crown = e; }
    else if (!house || house.kind === K.TREE) { const d = Math.max(Math.abs(dx) / 30, Math.abs(up - 8) / 20); if (d < near) { near = d; small = e; } }
  }
  return small || house || crown || list.find(e => e.kind === K.FARM && Math.abs(tx - e.x) < 1.5 && Math.abs(ty - e.y) < 1.5) || null;
}
// The one of these that is nearest the pointer, and how far outside its picture the pointer is, in pixels of the map.
function nearest(px, py, want) {
  const [wx, wy] = under(px, py); let best = null, score = 1e9, out = 0;
  for (const [, t, e, x, y] of drawn) {
    if ((t !== 0 && t !== 2 && t !== 4) || !want(e, t)) continue; const fly = e.kind === K.FLY, [w, h, mid] = fly ? [38, 78, LIFT + 72] : t === 4 ? [17, 17, 13] : t === 2 ? e.kind === K.WRECK ? [50, 30, 22] : [26, 14, 8] : isSiege(e.kind) ? [34, 32, 26] : isShip(e.kind) ? e.kind === K.FISHER ? [34, 36, 30] : [46, 50, 42] : isRider(e.kind) ? [17, 29, 25] : [10, 20, 16], a = Math.abs(wx - x) / w, b = Math.abs(y - mid - wy) / h, o = Math.hypot(Math.max(0, a - 1) * w, Math.max(0, b - 1) * h), q = o * 3 + Math.hypot(a, b);
    if (q < score) { score = q; best = e; out = o; }
  }
  return [best, out];
}
function pick(px, py, onlyBuildings) { // for selecting
  if (!onlyBuildings) { const [e, out] = nearest(px, py, (e, t) => t !== 2); if (e && out <= (touchy ? 8 : 2) / Math.min(1, cam.z)) return e; }
  return standing(px, py, onlyBuildings);
}
// What an order at this spot is meant for. Your own people never stand in the way, and a near miss of something the
// selected people can fight or gather still counts.
function aimed(px, py) {
  const m = mine().filter(e => !e.size); if (!m.length) return pick(px, py);
  const vil = m.some(e => e.kind === 1), net = m.some(e => e.kind === K.FISHER), near = (touchy ? 24 : 15) / Math.max(.6, cam.z), foe = e => e.owner === 1 - me && !info[29] && m.some(u => canHit(u.kind, e.kind) || u.kind === K.MONK && canTurn(e));
  const [a, out] = nearest(px, py, (e, t) => t === 4 || (t === 0 && (e.owner !== me || vil && (isSiege(e.kind) || isShip(e.kind)) && e.hp < e.maxhp || e.kind === K.FERRY && m.some(boards)))); if (a && out <= 1) return a;
  const s = standing(px, py); if (s && (s.kind !== K.TREE && s.kind !== K.FARM)) return s;
  const [b, off] = nearest(px, py, (e, t) => t === 4 ? vil : t === 0 ? foe(e) : e.kind === K.FISH ? net : vil && e.kind !== K.TREE); return b && off <= near ? b : s;
}
const boards = u => !u.size && !isShip(u.kind) && u.kind !== K.FLY; // who can be carried by ship
const canTurn = e => isMan(e.kind) && !isShip(e.kind) && e.kind !== K.MONK && e.kind !== K.FLY && !isSiege(e.kind); // whom a monk can win over
const canHit = (k, at) => k === K.GUNSHIP ? at !== K.FLY && at !== K.DEER : isSiege(k) ? !isMan(at) && at !== K.DEER || isGun(k) && at !== K.FLY && at !== K.DEER : !isHelper(k) && k !== K.FLY && k !== K.FISHER && k !== K.FERRY && (at !== K.FLY && !isShip(at) || STATS[k].range > 0);
// What the order button would do to this: a pointer, a few words, and a colour.
const WORK = { [K.TREE]: ['chop', 'Chop this tree', 'chop wood', 'wood'], [K.GOLD]: ['mine', 'Mine this gold', 'mine gold', 'gold'], [K.STONE]: ['mine', 'Cut this stone', 'cut stone', 'stone'], [K.BUSH]: ['pick', 'Pick these berries', 'pick berries', 'food'], [K.DEER]: ['hunt', 'Hunt this deer', 'hunt', 'food'], [K.FISH]: ['fish', 'Fish here', 'fish', 'food'], [K.SHELL]: ['pick', 'Gather this seafood', 'gather seafood', 'food'], [K.WRECK]: ['mine', 'Salvage the gold', 'salvage gold', 'gold'] };
const GATHER = '#ffe07a', HOSTILE = '#ff6b52', KIND = '#d8ff9a', PLAIN = '#fff6df';
const landing = units => ({ act: 'shelter', say: 'Land here', sub: `${units.reduce((n, u) => n + (u.kind === K.FERRY ? u.carry : 0), 0)} go ashore`, c: KIND });
function intent(t) {
  const m = mine(), units = m.filter(e => !e.size), vil = units.filter(e => e.kind === 1), name = nameOf(t.kind, t.owner), low = name.toLowerCase(), w = WORK[t.kind];
  if (!m.length) return { say: t.owner === 1 - me ? `${NATION[t.owner]} ${low}` : name, sub: w ? `Select a ${t.kind === K.FISH ? 'fishing ship' : 'villager'} to ${w[2]}` : t.owner === 1 - me ? info[29] ? 'At peace' : 'Select soldiers to attack' : '', c: t.owner === 1 - me ? HOSTILE : PLAIN, quiet: 1 };
  if (!units.length) return { act: 'rally', say: w && m.some(e => e.kind === K.TOWN) ? `New villagers ${w[2]} here` : m.some(e => e.kind === K.TOWN) ? 'New people gather here' : 'New soldiers gather here', c: KIND };
  if (t.owner === me && t.kind === K.FERRY && units.some(boards) && !(vil.length && t.hp < t.maxhp)) { const full = t.carry >= STATS[t.kind].room; return { act: full ? 'move' : 'shelter', say: full ? 'The ship is full' : 'Board the ship', sub: `${t.carry} of ${STATS[t.kind].room} places taken`, c: full ? PLAIN : KIND }; }
  if (t.res && t.kind !== K.FISH && units.some(u => u.kind === K.FERRY && u.carry)) return landing(units);
  if (w) { if (t.kind === K.FISH ? !units.some(u => u.kind === K.FISHER) : !vil.length) return { act: 'move', say: name, sub: `Only ${t.kind === K.FISH ? 'fishing ships' : 'villagers'} can ${w[2]}`, c: PLAIN }; X.game_ent(H, t.id, small, STRIDE); const left = i32(small, STRIDE)[14], dead = t.kind === K.DEER && t.hp <= 0; return { act: dead ? 'pick' : w[0], say: dead ? 'Collect the venison' : w[1], sub: left > 0 ? `${left} ${w[3]} left` : '', c: GATHER }; }
  if (t.owner !== me && info[29]) return { act: 'no', say: `The ${NATION[t.owner]} ${low}`, sub: `At peace with the ${NATION[t.owner]}: nobody attacks`, c: PLAIN };
  const monk = t.owner === 1 - me && canTurn(t) && units.find(u => u.kind === K.MONK); if (monk && !units.some(u => canHit(u.kind, t.kind))) return { act: 'fight', say: `Convert the ${low}`, sub: monk.amount ? `He rests for another ${Math.ceil(monk.amount / 20)} s first` : NATION[t.owner], c: KIND };
  if (t.owner !== me) return units.some(u => canHit(u.kind, t.kind)) ? { act: 'fight', say: `Attack the ${low}`, sub: NATION[t.owner], c: HOSTILE } : { act: 'move', say: name, sub: t.kind === K.FLY ? 'Only archers and slingers can hit a balloon' : units.every(u => u.kind === K.FLY) ? 'Fly over for a look' : units.some(u => u.kind === K.RAM || u.kind === K.TREB) ? 'These machines only strike buildings' : isShip(t.kind) ? 'Only archers, towers and galleys can hit a ship' : units.every(u => isShip(u.kind)) ? 'This ship never fights' : 'These people never fight', c: PLAIN };
  if (t.kind === K.DOCK && t.built && units.some(u => u.kind === K.FISHER && u.carry)) return { act: 'drop', say: 'Bring in the catch', c: GATHER };
  const shot = units.some(u => isBow(u.kind)); if ((t.kind === K.TOWER || t.kind === K.CASTLE) && t.built && shot && !vil.length) { const full = t.carry >= STATS[t.kind].room; return { act: full ? 'move' : 'shelter', say: full ? `${NAME[t.kind]} full` : `Man the ${low}`, sub: `${t.carry} of ${STATS[t.kind].room} inside`, c: full ? PLAIN : KIND }; }
  if ((t.kind === K.WALL || t.kind === K.GATE) && t.built && (t.hp >= t.maxhp || !vil.length)) return units.some(u => (u.kind < 10 || u.kind === K.JAV) && u.kind !== K.FLY) ? { act: 'move', say: 'Man the wall', sub: 'They climb the nearest ladder or stairs', c: KIND } : { act: 'move', say: name, sub: units.some(u => isSiege(u.kind)) ? 'Machines cannot climb' : 'Horses cannot climb', c: PLAIN };
  if (vil.length) {
    if (!t.built) return { act: 'build', say: `Build the ${low}`, c: KIND }; if (t.hp < t.maxhp) return { act: 'build', say: `Repair the ${low}`, c: KIND }; if (t.kind === K.FARM) return { act: 'farm', say: 'Work this farm', sub: t.carry ? `${t.carry} of 2 places taken` : 'Room for two', c: GATHER };
    const load = vil.find(u => u.carry && (t.kind === K.TOWN || t.kind === K.MILL + Math.min(u.ck, 2))); if (load) return { act: 'drop', say: `Drop off ${['food', 'wood', 'gold', 'stone'][load.ck]}`, c: GATHER };
    if (t.carry && t.carry >= STATS[t.kind].room) return { act: 'move', say: name, sub: `Full: ${t.carry} of ${STATS[t.kind].room} inside`, c: PLAIN };
    if (STATS[t.kind].room) return { act: 'shelter', say: `Shelter in the ${low}`, sub: `${t.carry} of ${STATS[t.kind].room} inside`, c: KIND };
  }
  return { act: 'move', say: '', c: PLAIN };
}
// ---- the pointer ----
let hover = null, hoverAt = 0, flash = null, slide = null;
function point() { // which pointer to show, and what to light up
  const busy = !playing || over || asking || paused || held || Turn.shown, m = mine(); let t = null, how = null, act = '';
  if (!busy && drag && drag.pan && drag.moved) act = 'grab';
  else if (!busy && !drag && mouse.on && !touchy) {
    if (placing) act = 'build'; else if (aiming) { act = aiming === 'garrison' ? 'shelter' : 'fight'; if (aiming === 'garrison') t = pick(mouse.x, mouse.y, true); if (t) { const beds = t.owner === me && t.size && STATS[t.kind]?.room, room = beds && t.carry < beds; how = { say: beds && !room ? 'No room left inside' : room ? `Shelter in the ${nameOf(t.kind).toLowerCase()}` : 'No shelter here', c: room ? KIND : HOSTILE }; if (!room) act = 'no'; } }
    else {
      t = m.length ? aimed(mouse.x, mouse.y) : pick(mouse.x, mouse.y); if (t && m.length === 1 && t.id === m[0].id) t = null;
      if (t) { how = intent(t); act = how.act || ''; } else {
        const [wx, wy] = under(mouse.x, mouse.y), b = beasts.find(([p, , x, y]) => Math.abs(wx - x) < (p.kind === 'gator' ? 30 : 13) && wy < y + 9 && wy > y - 20); if (b) how = { say: Wild.KINDS[b[0].kind].name, sub: 'Wildlife, not for hunting', c: PLAIN, quiet: 1 };
        act = m.some(e => !e.size) ? 'move' : m.length ? 'rally' : '';
        if (land === 2 && !b && act === 'move') { const units = m.filter(e => !e.size), T = tileOf(...toWorld(mouse.x, mouse.y)), sea = terrain[T] === 4; if (fog[T]) { if (!sea && units.some(u => u.kind === K.FERRY && u.carry)) { how = landing(units); act = how.act; } else if (sea && units.every(boards)) how = { say: 'Deep water', sub: 'A transport ship carries people across', c: PLAIN, quiet: 1 }; } }
      }
    }
  }
  const key = t ? t.id : how ? how.say : 0; if (!hover || hover.key !== key) hoverAt = performance.now(); hover = { key, t, how }; Cursor.set(cv, act);
}
function showHover() {
  if (flash && clock - flash.at < 640) { if ((clock - flash.at) / 128 & 1 ^ 1) glow(flash.t, flash.c, true); } else flash = null;
  if (hover && hover.t && hover.how && !flash) glow(hover.t, hover.how.c);
}
function label() { // a few words beside the pointer
  const h = hover && hover.how; if (!h || !h.say || performance.now() - hoverAt < (h.quiet ? 350 : 60)) return;
  g.font = '800 16px Alegreya, Georgia, serif'; const a = g.measureText(h.say).width; g.font = '500 14px Alegreya, Georgia, serif'; const b = h.sub ? g.measureText(h.sub).width : 0, icon = h.act ? 19 : 0, w = Math.max(a + icon, b) + 20, tall = h.sub ? 44 : 27;
  const x = mouse.x + 48 + w > W ? mouse.x - w - 12 : mouse.x + 48, y = Math.min(Hh - barH - tall - 8, mouse.y + 12); g.fillStyle = 'rgba(28,16,7,.9)'; g.strokeStyle = '#c4943a'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x, y, w, tall, 4); g.fill(); g.stroke();
  g.textAlign = 'left'; g.fillStyle = h.c; g.font = '800 16px Alegreya, Georgia, serif'; g.fillText(h.say, x + 10 + icon, y + 18.5); if (h.sub) { g.fillStyle = '#e4d3ac'; g.font = '500 14px Alegreya, Georgia, serif'; g.fillText(h.sub, x + 10, y + 36); }
  if (icon) { const X = x + 10, Y = y + 6; g.fillStyle = '#f8ecd0'; g.beginPath(); g.roundRect(X, Y, 12, 16, 6); g.fill(); g.fillStyle = '#d23a2a'; g.beginPath(); g.moveTo(X + 6, Y); g.arcTo(X + 12, Y, X + 12, Y + 7, 6); g.lineTo(X + 12, Y + 7); g.lineTo(X + 6, Y + 7); g.fill(); g.strokeStyle = '#3a2413'; g.lineWidth = 1; g.beginPath(); g.moveTo(X + 6, Y); g.lineTo(X + 6, Y + 7); g.moveTo(X, Y + 7); g.lineTo(X + 12, Y + 7); g.stroke(); } // a mouse, with the button to press
}
function order(x, y, t, attack) {
  const m = mine(); if (!m.length) return false;
  const units = m.filter(e => !e.size), ids = (units.length ? units : m).map(e => e.id);
  if (!units.length) { for (const e of m) rallies.set(e.id, t && t.id === e.id ? null : [x, y]); command(7, x * 256, y * 256, t ? t.id : 0, ids); }
  else if (command(attack ? 2 : 1, x * 256, y * 256, t && !attack ? t.id : 0, ids) === 12) { result(12); return false; }
  marks.push({ x: t ? t.x : x, y: t ? t.y : y, at: clock, c: attack || (t && t.owner === 1 - me) ? '#ff6b52' : t ? '#ffe07a' : '#d8ff9a' }); if (t) flash = { t, at: clock, c: attack || t.owner === 1 - me ? HOSTILE : t.res || t.kind === K.DEER ? GATHER : KIND }; Snd.play('ok'); if (units.some(e => isRider(e.kind))) Snd.play('hooves'); return true;
}
function garrison(b) {
  const ids = mine().filter(e => e.kind === 1 || b && (b.kind === K.TOWER || b.kind === K.CASTLE) && isBow(e.kind)).map(e => e.id); if (!ids.length) return;
  if (!b || b.owner !== me || !STATS[b.kind]?.room) { say('Villagers can garrison the Town Centre, Barracks, Archery Range, Stable, a Tower or a Castle', 1); Snd.play('no'); return; }
  if (result(command(9, 0, 0, b.id, ids))) { marks.push({ x: b.x, y: b.y, at: clock, c: '#ffe07a' }); Snd.play('ok'); }
}
const aimAt = (px, py) => { if (aiming === 'garrison') garrison(pick(px, py, true)); else order(...toWorld(px, py), null, true); aiming = false; refresh(); };
const WHY = { 10: 'That building is full', 1: 'Not enough food', 2: 'Not enough wood', 3: 'Not enough gold', 4: 'Not enough stone', 5: 'Cannot build there', 7: 'The queue is full', 8: 'Build a mill before farming', 11: 'Only two balloons a match, and you have used both', 9: 'Already done', 6: 'That has to wait for a later age', 13: 'One at a time: wait until this one is done, or click it to cancel', 14: 'The first step has to be done before the second', 16: 'You can have one Wonder', 17: 'No shore near enough to land on', 12: 'You are at peace with them. To attack, end it in the menu under Diplomacy' };
function result(c) { if (c > 0) { say(WHY[c] || 'Not possible', 1); Snd.play('no'); } return c === 0; }
let planFit = 0, planClear = 0;
function build() {
  if (placing === K.HOUSE && planN > 1) {
    const ids = mine().filter(e => e.kind === 1).map(e => e.id), [x, y] = corner(planOf(planN));
    if (result(command(11, planN, x, y, ids))) { Snd.play('hammer'); say(planClear ? 'Block marked out. Villagers clear the trees and build as they go.' : 'Block marked out. Villagers build it as you have the wood.'); if (!keys.Shift) placing = 0; after(); } return;
  }
  const [tx, ty] = spot(), ids = mine().filter(e => e.kind === 1).map(e => e.id); const r = command(4, placing, tx, ty, ids); if (r === 5 && placing === K.DOCK) { say('A dock stands in the water, right against the shore', 1); Snd.play('no'); return; } if (result(r)) { Snd.play('hammer'); if (!keys.Shift || placing === K.TOWN) placing = 0; refresh(); } }
function choose(ids, add) { if (!add) sel.clear(); for (const i of ids) add && sel.has(i) && ids.length === 1 ? sel.delete(i) : sel.add(i); aiming = false; placing = 0; tab = ''; wallFrom = rowFrom = null; if (ids.length) Snd.play('pick1'); refresh(); }
let lastTap = { t: 0, id: 0 };
function tap(px, py, add) {
  const e = pick(px, py), now = performance.now();
  if (e && e.owner === me && !add && lastTap.id === e.id && now - lastTap.t < 380) choose(drawn.filter(d => d[2].kind === e.kind && d[2].owner === me && d[1] < 2 && d[3] && inView(d)).map(d => d[2].id));
  else choose(e ? [e.id] : [], add && e && e.owner === me);
  lastTap = { t: now, id: e ? e.id : 0 };
}
const inView = d => { const x = (d[3] - cam.x) * cam.z + W / 2, y = (d[4] - cam.y) * cam.z + viewMid(); return x > 0 && x < W && y > topH && y < Hh - barH; };

// ---- input ----
const keys = {}; let touchy = false; const fingers = new Map(); let pinch = 0;
cv.addEventListener('contextmenu', e => e.preventDefault()); mm.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!playing) return; e.preventDefault(); cv.focus({ preventScroll: true }); cv.setPointerCapture(e.pointerId); touchy = e.pointerType === 'touch'; slide = null; mouse = { x: e.clientX, y: e.clientY, in: true, on: true };
  if (touchy) { fingers.set(e.pointerId, [e.clientX, e.clientY]); drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pan: true, moved: fingers.size > 1 }; pinch = 0; return; }
  if (e.button === 1 || touring) { drag = { pan: true, moved: true, x: e.clientX, y: e.clientY }; return; }
  const second = e.button === 2 || (e.button === 0 && e.ctrlKey && /Mac/.test(navigator.platform)); // Control-click is a Mac's other button
  if (second) { if (wallFrom || rowFrom) { wallFrom = rowFrom = drag = null; return; } if (placing || aiming) { placing = 0; aiming = false; refresh(); return; } if (e.altKey) return garrison(pick(e.clientX, e.clientY, true)); if (!mine().length) { drag = { pan: true, go: true, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; return; } const [x, y] = toWorld(e.clientX, e.clientY); order(x, y, aimed(e.clientX, e.clientY)); return; }
  if (placing === K.WALL) { if (wallFrom) layWall(); else { wallFrom = spot().slice(0, 2); drag = { wall: true }; } return; }
  if (placing === K.HOUSE && planN === 1) { rowFrom = spot().slice(0, 2); drag = { wall: true, rows: true }; return; }
  if (placing) return build();
  if (aiming) return aimAt(e.clientX, e.clientY);
  drag = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => {
  const dx = e.clientX - (drag ? drag.x : 0), dy = e.clientY - (drag ? drag.y : 0); mouse = { x: e.clientX, y: e.clientY, in: e.pointerType !== 'touch', on: true };
  if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; if (drag) drag.moved = true; return; } }
  if (drag && drag.wall && e.buttons & 2) { wallFrom = rowFrom = drag = null; return; } // a second button pressed during a drag comes as a move: it calls the drag off
  if (!drag || drag.wall) return;
  if (drag.pan) { if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (drag.go ? 5 : 9)) return; drag.moved = true; cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
  else if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.box = true;
  drag.x = e.clientX; drag.y = e.clientY;
});
function lift(e) {
  fingers.delete(e.pointerId); const d = drag; if (fingers.size) return; drag = null; if (!d || touring) return;
  if (d.rows) { if (rowFrom && placing === K.HOUSE) layRows(); rowFrom = null; return; }
  if (d.wall) { const [x, y] = spot(); if (wallFrom && (x !== wallFrom[0] || y !== wallFrom[1])) layWall(); return; } // or a click at each end
  if (d.pan) {
    if (d.go && !d.moved) { const [x, y] = toWorld(e.clientX, e.clientY); slide = [x, y]; marks.push({ x, y, at: clock, c: PLAIN }); return; } // nobody to order about: go and look there
    if (d.moved || !touchy) return; const [x, y] = toWorld(e.clientX, e.clientY);
    if (placing === K.WALL) { if (wallFrom) layWall(); else wallFrom = spot().slice(0, 2); return; } if (placing) return build(); if (aiming) return aimAt(e.clientX, e.clientY);
    const own = pick(e.clientX, e.clientY), t = own && own.owner === me && !own.size && !(own.kind === K.FERRY && mine().some(boards)) ? own : aimed(e.clientX, e.clientY), m = mine(), vil = m.some(u => u.kind === 1);
    if (m.some(u => !u.size) && (!t || t.owner !== me || t.kind === K.FERRY && m.some(boards) || t.kind === K.DOCK && m.some(u => u.kind === K.FISHER && u.carry) || (vil && t.size && (!t.built || t.hp < t.maxhp || t.kind === K.FARM || accepts(t.kind) && m.some(u => u.carry))))) { order(x, y, t); return; }
    return tap(e.clientX, e.clientY);
  }
  if (!d.box) return tap(e.clientX, e.clientY, e.shiftKey);
  const [a, b] = [Math.min(d.x0, d.x), Math.max(d.x0, d.x)], [c, f] = [Math.min(d.y0, d.y), Math.max(d.y0, d.y)];
  const inBox = drawn.filter(q => { if (q[1] > 0 || q[2].owner !== me) return false; const x = (q[3] - cam.x) * cam.z + W / 2, y = (q[4] - (q[2].kind === K.FLY ? LIFT + 72 : 14) - cam.y) * cam.z + viewMid(); return x > a && x < b && y > c && y < f; }).map(q => q[2]);
  const army = inBox.filter(u => isSoldier(u.kind)), ships = inBox.filter(u => isShip(u.kind)); choose((army.length ? army : ships.length ? ships : inBox).map(u => u.id), e.shiftKey); // soldiers win over villagers, as ever
}
const accepts = k => k === K.TOWN || (k >= K.MILL && k <= K.MINE);
cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', e => { fingers.delete(e.pointerId); drag = null; }); document.addEventListener('pointerleave', () => mouse.in = false); cv.addEventListener('pointerleave', () => mouse.on = false);
function zoom(f, x, y) { const [a, b] = toWorld(x, y), z = Math.max(.45, Math.min(2, cam.z * f)); cam.z = z; const p = toScreen(a, b); cam.x += (p[0] - x) / z; cam.y += (p[1] - y) / z; clampCam(); }
cv.addEventListener('wheel', e => { e.preventDefault(); if (playing) zoom(Math.exp(-e.deltaY * .0013), e.clientX, e.clientY); }, { passive: false });
function idleNext() { const v = list.filter(e => e.kind === 1 && e.owner === me && e.st === 0 && !e.moving); if (!v.length) return; const i = v.findIndex(e => sel.has(e.id)), e = v[(i + 1) % v.length]; choose([e.id]); lookAt(e.x, e.y); }
const goTown = () => { const t = list.find(x => x.kind === K.TOWN && x.owner === me); if (t) { choose([t.id]); lookAt(t.x, t.y); } };
function ringBell() {
  if (!playing || paused || over) return; const was = info[25];
  if (command(13, 0, 0, 0, [])) { say('You need a Town Centre, Barracks or Archery Range to shelter in', 1); Snd.play('no'); return; }
  Snd.play('bell'); after(); say(info[25] ? 'The bell rings! Villagers run for shelter. Ring again to send them back.' : 'All clear. Back to work.'); refresh();
}
const goAlarm = () => { const m = mine()[0]; if (alarmAt && clock - alarmAt[2] < 15000) lookAt(alarmAt[0], alarmAt[1]); else if (m) lookAt(m.x, m.y); };
const allArmy = () => { const a = list.filter(e => e.owner === me && isSoldier(e.kind)); if (a.length) choose(a.map(e => e.id)); else say('No soldiers yet'); };
// Which key does what is chosen in the menu.
const ACTS = { alarm: () => goAlarm(), bell: () => ringBell(), pause: () => pause(), sound: () => mute(), idle: () => idleNext(), army: () => allArmy(), town: () => goTown(), scores: () => Menu.flip('scores') };
addEventListener('keydown', e => {
  if (e.fromMenu) return; keys[e.key] = true; if (!playing || over || asking || e.metaKey || e.altKey) return; const k = e.key.toLowerCase();
  if (/^arrow/.test(k) || k === ' ') e.preventDefault();
  if (/^\d$/.test(k)) { if (e.ctrlKey) { e.preventDefault(); groups[k] = [...sel]; say(`Group ${k} set`); } else if (groups[k]) { const v = groups[k].filter(i => ents.has(i)); if (v.length && v.every(i => sel.has(i))) { const u = ents.get(v[0]); lookAt(u.x, u.y); } choose(v); } return; }
  if (e.ctrlKey || e.repeat) return; const act = Menu.action(e.key);
  if (k === 'escape') { if (wallFrom || rowFrom) wallFrom = rowFrom = drag = null; else if (placing || aiming) { placing = 0; aiming = false; refresh(); } else { e.preventDefault(); Menu.open(); } }
  else if (act) { if (act === 'scores') e.preventDefault(); ACTS[act](); }
  else if (k === 'delete') { const m = mine(); if (placing === K.HOUSE) { const [x, y] = toWorld(mouse.x, mouse.y); if (command(12, 0, Math.floor(x), Math.floor(y), m.map(x => x.id)) === 0) { say('Block cleared'); after(); } return; } if (m.length) { command(8, 0, 0, 0, m.map(x => x.id)); } }
  else { const c = commands.find(c => c.key.toLowerCase() === k); if (c) c.run(); }
});
addEventListener('keyup', e => { keys[e.key] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.in = false; });
function scroll(dt) {
  if (!playing || over && !touring || asking || held) return; let x = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), y = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  if (edges && mouse.in && !drag) { if (mouse.x < 8) x--; if (mouse.x > W - 9) x++; if (mouse.y < 5) y--; if (mouse.y > Hh - 5) y++; }
  if (slide) { // glide there, quickly at first
    if (x || y || drag) slide = null; else { const X = sx(...slide), Y = sy(...slide), k = 1 - Math.exp(-dt / 95), a = cam.x, b = cam.y; cam.x += (X - a) * k; cam.y += (Y - b) * k; clampCam(); if (Math.hypot(cam.x - a, cam.y - b) < .15) slide = null; }
  }
  if (x || y) { cam.x += x * dt * pace * .95 / cam.z; cam.y += y * dt * pace * .75 / cam.z; clampCam(); }
}

// ---- panels ----
let commands = [], shownKey = '';
const cost = k => { const s = STATS[k]; return [s.food && [s.food, 'food', 1, 1], s.wood && [s.wood, 'wood', 2, 2], s.gold && [s.gold, 'gold', 3, 3], s.stone && [s.stone, 'stone', 39, 4]].filter(Boolean); };
const afford = k => cost(k).every(([n, , i]) => info[i] >= n);
// The villagers' better tools, painted for their buttons, about 48 across with the middle at 0,0.
const paint = (q, d, fill, line = 1.3) => { const p = new Path2D(d); q.lineJoin = q.lineCap = 'round'; if (fill) { q.fillStyle = fill; q.fill(p); } q.strokeStyle = '#2a1708'; q.lineWidth = line; q.stroke(p); };
const shade = (q, x, y, u, v, ...c) => { const l = q.createLinearGradient(x, y, u, v); c.forEach((s, i) => l.addColorStop(i / (c.length - 1), s)); return l; };
const WOOD = ['#d9a562', '#a86f35', '#6f431b'], IRON = ['#f4f8fa', '#b3bfc7', '#6d7a84'];
const haft = q => { paint(q, 'M-2.4 -22Q0 -24 2.4 -22L2 -2Q1.8 10 3 21Q0 24 -3 21Q-1.8 10 -2 -2Z', shade(q, -3, 0, 3, 0, ...WOOD)); };
const TOOL = {
  // The Fourth Age is a crown.
  [K.AGE4]: q => { q.translate(1, -1); q.scale(.84, .84); paint(q, 'M-21 13L-25 -12L-12 0L0 -21L12 0L25 -12L21 13Z', shade(q, -22, -16, 20, 14, ...GILT), 1.6); paint(q, 'M-21 13Q0 19 21 13L21 20Q0 27 -21 20Z', shade(q, 0, 12, 0, 25, '#ffe48a', '#a87516'), 1.4); for (const [x, y, r, c] of [[-25, -14, 3.4, '#c42a37'], [0, -23, 4, '#3f66bf'], [25, -14, 3.4, '#c42a37'], [-11, 18.500, 2.500, '#3f66bf'], [0, 20, 3, '#c42a37'], [11, 18.500, 2.500, '#3f66bf']]) { q.beginPath(); q.arc(x, y, r, 0, 7); q.fillStyle = c; q.fill(); q.lineWidth = 1; q.stroke(); q.beginPath(); q.arc(x - r * .3, y - r * .35, r * .3, 0, 7); q.fillStyle = '#fff'; q.fill(); } },
  // A closed helm with a plume in the colour of the side.
  [K.CHAMPS]: q => { paint(q, 'M-2 -17Q-6 -29 8 -28Q24 -26 23 -4Q17 -16 4 -16Z', me ? '#3f66bf' : '#c42a37', 1.3); paint(q, 'M-15 18L-16 -4Q-15 -19 0 -19Q15 -19 16 -4L15 18Q0 26 -15 18Z', shade(q, -16, -14, 15, 18, ...IRON), 1.6); paint(q, 'M-16 -5L-2.500 -3L-2.500 1L-15.500 -1ZM16 -5L2.500 -3L2.500 1L15.500 -1Z', '#1c1410', .8); paint(q, 'M-2.200 -19L2.200 -19L2.200 21.500L-2.200 21.500Z', shade(q, -2, 0, 2, 0, ...GILT), .9); q.fillStyle = '#1c1410'; for (const s of [-1, 1]) for (let y = 6; y < 17; y += 4) for (const x of [6, 10]) { q.beginPath(); q.arc(s * x, y, 1.100, 0, 7); q.fill(); } },
  // A target with an arrow in the gold.
  [K.MARKS]: q => { for (const [r, c] of [[21, '#f3ead2'], [16.500, '#b0402a'], [11.500, '#f3ead2'], [6.500, '#e2ad36']]) { q.beginPath(); q.arc(-3, 3, r, 0, 7); q.fillStyle = c; q.fill(); q.strokeStyle = '#2a1708'; q.lineWidth = r > 20 ? 1.8 : .9; q.stroke(); } q.save(); q.translate(-3, 3); q.rotate(.78); paint(q, 'M-1.300 -31L1.300 -31L1.300 0L-1.300 0Z', shade(q, -1, 0, 1, 0, ...WOOD), 1); for (const s of [-1, 1]) paint(q, `M${s} -22L${s * 6} -27L${s * 6} -36L${s} -31Z`, me ? '#3f66bf' : '#c42a37', 1); q.restore(); },
  // A horseshoe.
  [K.BARD]: q => { paint(q, 'M-10 23Q-25 8 -20 -9Q-14 -24 0 -24Q14 -24 20 -9Q25 8 10 23L4 18Q14 6 11 -6Q8 -14 0 -14Q-8 -14 -11 -6Q-14 6 -4 18Z', shade(q, -20, -20, 20, 20, ...IRON), 1.6); q.fillStyle = '#2a1708'; for (const s of [-1, 1]) for (const [x, y] of [[6, -18.500], [14, -10.500], [17, 0], [14.500, 10]]) { q.save(); q.translate(s * x, y); q.rotate(s * (.5 + y * .02)); q.fillRect(-1.200, -2, 2.400, 4); q.restore(); } },
  // Dressed stone with battlements.
  [K.MASON]: q => { paint(q, 'M-22 22L-22 -18L-13 -18L-13 -10L-4.500 -10L-4.500 -18L4.500 -18L4.500 -10L13 -10L13 -18L22 -18L22 22Z', shade(q, -20, -18, 20, 22, '#f0e8d6', '#bdb29c', '#857a66'), 1.6); paint(q, 'M-22 -3L22 -3M-22 5.500L22 5.500M-22 14L22 14M-11 -3L-11 5.500M9 -3L9 5.500M-2 5.500L-2 14M-16 5.500L-16 14M14 5.500L14 14M-9 14L-9 22M7 14L7 22M0 -10L0 -3', null, .9); },
  // A wheel and a round stone.
  [K.ENGIN]: q => { q.save(); q.translate(-5, 4); for (const [r, c] of [[19, WOOD[2]], [14.500, '#3a2413']]) { q.beginPath(); q.arc(0, 0, r, 0, 7); q.fillStyle = c; q.fill(); q.strokeStyle = '#2a1708'; q.lineWidth = 1.4; q.stroke(); } for (let i = 0; i < 4; i++) { q.save(); q.rotate(i * .7854 + .2); paint(q, 'M-1.900 -15L1.900 -15L1.900 15L-1.900 15Z', shade(q, -2, 0, 2, 0, ...WOOD), .9); q.restore(); } q.beginPath(); q.arc(0, 0, 4.500, 0, 7); q.fillStyle = '#9aa7b0'; q.fill(); q.stroke(); q.restore(); paint(q, 'M5 -12Q7 -23 17 -22Q26 -19 24 -9Q21 1 12 -1Q5 -4 5 -12Z', shade(q, 7, -21, 23, -2, '#f2ecdf', '#b3aa98', '#756c5c'), 1.4); },
  // A cross in its glory.
  [K.FERVOUR]: q => { for (let i = 0; i < 12; i++) { q.save(); q.rotate(i * .5236); paint(q, i % 2 ? 'M-2 -11L0 -22L2 -11Z' : 'M-2.600 -11L0 -27L2.600 -11Z', '#ffe48a', .7); q.restore(); } paint(q, 'M-4 -17L4 -17L4 -7L14 -7L14 1L4 1L4 21L-4 21L-4 1L-14 1L-14 -7L-4 -7Z', shade(q, -12, -14, 12, 18, ...GILT), 1.6); q.beginPath(); q.arc(0, -3, 3.200, 0, 7); q.fillStyle = '#c42a37'; q.fill(); q.lineWidth = 1; q.stroke(); },
  [K.AXES]: q => { for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.rotate(.62); haft(q); paint(q, 'M-3.4 -19L4 -19Q10 -20 16 -25Q21 -14 16 -3Q10 -8 4 -9L-3.4 -9Z', shade(q, 2, 0, 19, 0, '#6d7a84', '#9ba8b1', '#dfe7eb')); paint(q, 'M16 -25Q21 -14 16 -3Q17 -14 16 -25Z', '#fbfdfe', .7); paint(q, 'M-3.4 -19L3.4 -19L3.4 -9L-3.4 -9Z', '#59646d', 1); q.restore(); } },
  [K.SICKLES]: q => { q.save(); q.translate(-3, 1); for (let i = -3; i < 4; i++) { q.save(); q.translate(6, 19); q.rotate(i * .13); q.strokeStyle = '#7c5716'; q.lineWidth = 2.6; q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -30); q.stroke(); q.strokeStyle = '#e8c258'; q.lineWidth = 1.5; q.stroke(); for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { q.beginPath(); q.ellipse(s * 1.7, -28 - j * 3.1, 1.5, 2.5, s * .5, 0, 7); q.fillStyle = j % 2 ? '#f3d36c' : '#d9a937'; q.fill(); q.strokeStyle = '#7c5716'; q.lineWidth = .6; q.stroke(); } q.restore(); } paint(q, 'M1 2Q6 5 11 2L11.500 6Q6 9 .5 6Z', '#b0402a', 1);
    paint(q, 'M-13 13L-9 9L-17 23Q-20 26 -22 22Z', shade(q, -20, 12, -11, 20, ...WOOD)); paint(q, 'M-13 14Q8 17 17 2Q24 -13 10 -21Q17 -9 9 -1Q1 8 -10 8Z', shade(q, -8, 14, 14, -14, ...IRON.slice().reverse(), '#eef3f5')); q.restore(); },
  [K.PICKS]: q => { for (const [x, y, r] of [[-15, 15, 6], [-6, 19, 5], [14, 17, 6.5]]) { paint(q, `M${x - r} ${y + 2}L${x - r * .5} ${y - r * .8}L${x + r * .4} ${y - r}L${x + r} ${y}L${x + r * .6} ${y + r * .8}L${x - r * .6} ${y + r * .8}Z`, shade(q, x - r, y - r, x + r, y + r, '#fff0a0', '#e3b02f', '#94660f'), 1); } q.save(); q.rotate(.5); haft(q); paint(q, 'M-22 -7Q-14 -20 0 -21Q14 -20 22 -7Q13 -14 3.500 -14.500L3.500 -12L-3.500 -12L-3.500 -14.500Q-13 -14 -22 -7Z', shade(q, 0, -21, 0, -9, ...IRON)); paint(q, 'M-3.600 -21.500L3.600 -21.500L3.600 -11.500L-3.600 -11.500Z', '#59646d', 1); q.restore(); },
  [K.BARROW]: q => { for (const [x, y] of [[-6, -9], [2, -12], [9, -9]]) { paint(q, `M${x - 11} ${y + 2}L${x + 8} ${y - 5}L${x + 10} ${y}L${x - 9} ${y + 8}Z`, shade(q, x, y - 6, x, y + 7, ...WOOD), 1); q.beginPath(); q.ellipse(x + 9, y - 2.500, 2.300, 3.200, .3, 0, 7); q.fillStyle = '#efcf95'; q.fill(); q.stroke(); }
    paint(q, 'M24 -8L22 -11L6 1L-14 14L-12 17L8 5Z', shade(q, 0, -8, 4, 12, ...WOOD)); paint(q, 'M12 6L15 19L12 19L7 8Z', WOOD[2], 1); paint(q, 'M-16 -7L16 -7L11 8L-9 8Z', shade(q, 0, -7, 0, 9, '#c98f4d', '#8d5a28')); paint(q, 'M-14.500 -2L14.500 -2M-12 3L12.800 3', null, .8); q.beginPath(); q.arc(-14, 13, 8, 0, 7); q.fillStyle = '#6f431b'; q.fill(); q.lineWidth = 1.3; q.stroke(); q.beginPath(); q.arc(-14, 13, 5.500, 0, 7); q.fillStyle = '#c08a4a'; q.fill(); q.stroke(); paint(q, 'M-19.500 13L-8.500 13M-14 7.500L-14 18.500', null, 1.4); q.beginPath(); q.arc(-14, 13, 1.700, 0, 7); q.fillStyle = '#9aa6ae'; q.fill(); q.stroke(); },
};
// The blacksmith's work. The second step of each is brighter steel with gold on it.
const GILT = ['#fff0a8', '#e2ad36', '#8f6112'], blade = (q, best) => { paint(q, 'M-3.200 7L-3.200 -19L0 -25L3.200 -19L3.200 7Z', shade(q, -4, 0, 4, 0, ...(best ? ['#ffffff', '#cfdde6', '#8fa1ae'] : IRON))); paint(q, 'M0 -21L0 6', null, .8); paint(q, 'M-9 6.500Q0 9.500 9 6.500L9 10Q0 13 -9 10Z', best ? shade(q, 0, 6, 0, 12, ...GILT) : '#59646d'); paint(q, 'M-2 11L2 11L2 19L-2 19Z', '#6b3f1a', 1); q.beginPath(); q.arc(0, 21, 2.800, 0, 7); q.fillStyle = best ? '#e2ad36' : '#59646d'; q.fill(); q.stroke(); };
const CRAFT = {
  [K.BLADES]: (q, best) => { for (const s of [-1, 1]) { q.save(); q.scale(s, 1); q.rotate(.62); blade(q, best); q.restore(); } },
  [K.ARROWS]: (q, best) => { for (const r of [-.42, 0, .42]) { q.save(); q.translate(0, 8); q.rotate(r); q.translate(0, -8); paint(q, 'M-1.100 -14L1.100 -14L1.100 21L-1.100 21Z', shade(q, -1, 0, 1, 0, ...WOOD), 1); paint(q, best ? 'M0 -26L3 -14L0 -11L-3 -14Z' : 'M0 -24L5.500 -13L0 -15.500L-5.500 -13Z', shade(q, -4, 0, 4, 0, ...IRON)); if (best) paint(q, 'M-2 -11.500L2 -11.500L2 -8.500L-2 -8.500Z', '#e2ad36', .8); for (const s of [-1, 1]) paint(q, `M${s} 11L${s * 5.5} 14L${s * 5.5} 23L${s} 20Z`, best ? '#f3ead2' : r ? '#b0402a' : '#e9dfc6', 1); q.restore(); } },
  [K.MAIL]: (q, best) => { paint(q, 'M-8 -21Q0 -14 8 -21L19 -16L23 -3L14 1L12 -4L13 20Q0 25 -13 20L-12 -4L-14 1L-23 -3L-19 -16Z', shade(q, -16, -18, 14, 18, ...(best ? ['#fbfdfe', '#c3d0d8', '#7f909c'] : ['#aab4bb', '#7a858d', '#4c565d'])), 1.5);
    if (best) { paint(q, 'M0 -16L0 21M-11.500 3Q0 8 11.500 3M-12 10Q0 15 12 10', null, 1); paint(q, 'M-8 -21Q0 -14 8 -21L9.500 -18Q0 -10.500 -9.500 -18Z', shade(q, 0, -20, 0, -12, ...GILT), 1); for (const s of [-1, 1]) paint(q, `M${s * 12} -20Q${s * 22} -19 ${s * 23} -8Q${s * 17} -5 ${s * 12} -8Z`, shade(q, s * 12, -20, s * 22, -6, '#ffffff', '#b3c1ca', '#7f909c')); }
    else { q.strokeStyle = '#2f373d'; q.lineWidth = .8; for (let y = -12; y < 20; y += 4) for (let x = -10; x < 11; x += 4) { q.beginPath(); q.arc(x + (y / 4 & 1) * 2, y, 1.900, .2, 2.900); q.stroke(); } } paint(q, 'M-12.500 11L12.500 11L12.600 14.500L-12.600 14.500Z', '#5a3320', 1); paint(q, 'M-2.200 10.300L2.200 10.300L2.200 15.200L-2.200 15.200Z', '#e2ad36', 1); },
  [K.SHIELDS]: (q, best) => { const D = 'M0 -23L18 -18Q19 8 0 24Q-19 8 -18 -18Z'; paint(q, D, best ? shade(q, -18, -20, 16, 20, '#ffffff', '#b9c6ce', '#73838f') : shade(q, -18, 0, 18, 0, ...WOOD), 1.6); if (!best) paint(q, 'M-9 -20.500L-9 14M0 -23L0 24M9 -20.500L9 14', null, .9);
    q.save(); q.scale(.68, .68); q.translate(0, -.5); paint(q, D, me ? '#2f55b0' : '#a8202c', 1.4); q.restore(); paint(q, 'M-1.800 -15L1.800 -15L1.800 -5L9 -5L9 -1.400L1.800 -1.400L1.800 13L-1.800 13L-1.800 -1.400L-9 -1.400L-9 -5L-1.800 -5Z', best ? shade(q, 0, -15, 0, 13, ...GILT) : '#e9dfc6', .8); q.fillStyle = best ? '#e2ad36' : '#aab4bb'; q.lineWidth = .8; for (const [x, y] of [[-14.500, -15.500], [0, -19.500], [14.500, -15.500], [-14, -2], [14, -2], [-9, 11], [9, 11], [0, 20]]) { q.beginPath(); q.arc(x, y, 1.900, 0, 7); q.fill(); q.stroke(); } },
};
// How far a side has got along one of the blacksmith's lines: 0, 1 or 2.
const craft = (line, o = me) => { const b = info[o === me ? 37 : 43] >> line - K.BLADES + 4; return (b & 1) + (b >> 1 & 1); };
function icon(c, k, o, w, h, look = 0) {
  c.width = w * 2; c.height = h * 2; const q = c.getContext('2d', { willReadFrequently: true }); q.scale(2, 2);
  if (k === 'attack' || k === K.AGE || k === K.AGE3) { const z = h / 47; q.translate(w / 2 - (k !== 'attack' ? 9 : 0), h * .92); q.scale(z, z); Art.put(q, Art.portrait(k === 'attack' ? 3 : k === K.AGE ? 2 : 7, o), 0, 0); if (k !== 'attack') Art.put(q, Art.portrait(k === K.AGE ? 5 : K.MONK, o), 18, 0); return; }
  if (String(k).startsWith('plan')) { // a small aerial view of the block
    const n = +k.slice(4), p = planOf(n), z = Math.min((w - 6) / (p.w + p.h), (h - 10) / (p.w + p.h) * 2), X0 = w / 2 - (p.w - p.h) * z / 2, Y0 = h * .54 - (p.w + p.h) * z / 4; q.lineJoin = 'round';
    if (n === 1) { const s = Art.house(0, o), k = h / 100; q.translate(w / 2, h * .74); q.scale(k, k); Art.put(q, s, 0, 0); return; }
    for (const [a, b, t] of p.cells) { const P = (x, y, u = 0) => [X0 + (x - y) * z, Y0 + (x + y) * z / 2 - u], u = (t === K.FLATS ? 2.6 : 1.1) * z, i = .12, A = a + i, B = b + i, C = a + 2 - i, D = b + 2 - i;
      Art.poly(q, [P(A, D), P(C, D), P(C, D, u), P(A, D, u)], '#e2cf9f', '#3a2413', .5); Art.poly(q, [P(C, D), P(C, B), P(C, B, u), P(C, D, u)], '#a98f64', '#3a2413', .5); Art.poly(q, [P(A, B, u), P(C, B, u), P(C, D, u), P(A, D, u)], t === K.FLATS ? '#d8763a' : '#b0402a', '#3a2413', .5); }
    return;
  }
  if (k === 'unload') { const s = Art.portrait(K.FERRY, o), z = h * .92 / s.h; q.save(); q.translate(w * .6 + (s.ox - s.w / 2) * z, h / 2 + (s.oy - s.h / 2) * z); q.scale(z, z); Art.put(q, s, 0, 0, true); q.restore(); q.save(); q.translate(15, h * .95); q.scale(-.8, .8); Art.put(q, Art.portrait(1, o, 0), 0, 0); q.restore(); return; }
  if (k === 'garrison' || k === 'release') { // a barracks with a villager going in, or coming out
    const s = Art.town(ageOf(o), o), z = h * .8 / (Art.townTop(ageOf(o)) + 40); q.save(); q.translate(w * .56, h * .66); q.scale(z, z); Art.put(q, s, 0, 0); q.restore();
    q.save(); q.translate(k === 'garrison' ? 14 : 18, h * .95); q.scale(k === 'garrison' ? .8 : -.8, .8); Art.put(q, Art.portrait(1, o, 0), 0, 0); q.restore(); return;
  }
  if (k === 'walls' || k === 'ladder') { // a stretch of wall, with a ladder against it
    const z = h / 88; q.translate(w / 2 - 6 * z, h * .7); q.scale(z, z); for (const i of [-1, 0, 1]) { Art.put(q, Art.fort('wa3', o), i * 32, i * 16); if (k === 'ladder' && !i) Art.put(q, Art.fort('lad0', o), 0, 0); } return;
  }
  if (k > K.AGE) { const z = Math.min(w, h * 1.1) / 60; q.translate(w / 2, h * .46); q.scale(z, z); if (isCraft(k)) CRAFT[k & ~1](q, k & 1); else TOOL[k](q); return; }
  if (k === 'back') { q.translate(w / 2, h / 2); q.fillStyle = '#f3d784'; q.strokeStyle = '#3a2413'; q.lineWidth = 2; q.beginPath(); for (const [x, y] of [[-20, 0], [-2, -15], [-2, -6], [18, -6], [18, 6], [-2, 6], [-2, 15]]) q.lineTo(x, y); q.closePath(); q.fill(); q.stroke(); return; }
  if (k === 'stop') { q.fillStyle = '#c94a35'; q.beginPath(); for (let i = 0; i < 8; i++) q.lineTo(w / 2 + Math.cos((i + .5) * .7854) * h * .34, h / 2 + Math.sin((i + .5) * .7854) * h * .34); q.fill(); return; }
  if (k === K.FLY) { const z = h / 168; q.translate(w / 2, h * .93); q.scale(z, z); Art.flight(q, o, 3, 0); return; }
  if (k === K.FISH) { const z = h / 46; q.translate(w / 2, h * .58); q.scale(z, z); Art.blob(q, 0, 0, 40, 30, '#4f8492'); shoal(q, 0, 0, 5, 900, true); return; }
  const big = !isMan(k), s = k === K.FARM ? Art.farm(4) : k === K.TREE ? Art.tree(look) : k === K.GOLD ? Art.gold(0) : k === K.STONE ? Art.stone(0) : k === K.BUSH ? Art.bush(0) : k === K.SHELL ? Art.shell(look, 0) : k === K.WRECK ? Art.wreck() : k === K.DEER ? Art.deer(look % 5 < 2, 0, 0, 1) : isHome(k) ? Art.house(k === K.HOUSE ? 0 : shape(k), o) : k === K.TOWN ? Art.town(ageOf(o), o) : big ? Art.building(k, o) : Art.portrait(k, o, look);
  const n = big && (k < 20 || isFort(k) || isHome(k) || k === K.ABBEY || k === K.CASTLE || k === K.WONDER || k === K.SMITHY || k === K.SHOP || k === K.DOCK) ? STATS[k].size : 0;
  if (isSiege(k) || isShip(k)) { const z = Math.min((h - 4) / s.h, (w - 4) / s.w); q.translate(w / 2 + (s.ox - s.w / 2) * z, h / 2 + (s.oy - s.h / 2) * z); q.scale(z, z); Art.put(q, s, 0, 0, true); return; }
  const top = k === K.FARM ? 61 : k === K.TOWN ? Art.townTop(ageOf(o)) : n ? Art.HEIGHT[k] : k === K.TREE ? Art.treeHeight(look) : k === K.DEER ? 44 : k === K.WRECK ? 52 : isRider(k) ? k === K.RIDER ? 72 : k === K.LANCE ? 84 : 62 : k === K.JAV ? 48 : k >= 21 ? 26 : k >= 10 ? 35 : k === K.ARCH || k === K.MONK ? 42 : k === K.KNIGHT ? 44 : k === K.DRUM ? 47 : 39;
  const bottom = n ? n * 16 : k === K.WRECK ? 30 : isRider(k) ? 13 : 6;
  const width = n ? n * 61 : k === K.TREE ? 88 : k === K.DEER ? 58 : k === K.WRECK ? 136 : k === K.GOLD || k === K.STONE || k === K.BUSH || k === K.SHELL ? 60 : isRider(k) ? 56 : 40;
  const z = Math.min(h / (top + bottom + 4), w / width);
  q.translate(w / 2, h / 2 + (top - bottom) * z / 2);
  q.scale(z, z);
  Art.put(q, s, 0, 0);
  if (k === K.MILL) Art.put(q, Art.goatMill(4), 0, 7);
  if (n && k !== K.FARM) Art.alive(q, s, 0, 0, o, 0, 0, true);
}
// The panel in the corner: at most eight buttons, always the same size and in the same place, sorted under tabs.
let tab = ''; // the open one; '' is the first
const TABS = { village: ['Village', 'Z'], army: ['Army', 'X'], defence: ['Defence', 'C'], people: ['People', 'Z'], machines: ['Machines', 'Z'], ships: ['Ships', 'Z'], upgrades: ['Upgrades', 'X'], orders: ['Orders', 'Z'] }, SPOT = 'QWERASDF';
// What can be learnt in or for each building. The blacksmith does his work for the barracks, the range and the stable, and takes
// the order from there as well.
const isCraft = k => k >= K.BLADES && k < K.AGE4, isElite = k => k >= K.CHAMPS, isAge = k => k === K.AGE || k === K.AGE3 || k === K.AGE4;
const ELITE = { [K.CHAMPS]: 'Champions', [K.MARKS]: 'Marksmen', [K.BARD]: 'Barding', [K.MASON]: 'Masonry', [K.ENGIN]: 'Engineers', [K.FERVOUR]: 'Fervour' };
const LINES = { [K.BLADES]: ['Blades', 'Steel'], [K.ARROWS]: ['Arrows', 'Bodkins'], [K.MAIL]: ['Mail', 'Plate'], [K.SHIELDS]: ['Shields', 'Iron'] };
const LEARN = { [K.TOWN]: [K.AXES, K.SICKLES, K.PICKS, K.BARROW, K.MASON, K.AGE], [K.BARR]: [K.BLADES, K.MAIL, K.SHIELDS, K.CHAMPS], [K.RANGE]: [K.ARROWS, K.MAIL, K.SHIELDS, K.MARKS], [K.STABLE]: [K.BLADES, K.ARROWS, K.MAIL, K.SHIELDS, K.BARD], [K.SHOP]: [K.ENGIN], [K.ABBEY]: [K.FERVOUR], [K.SMITHY]: [K.BLADES, K.ARROWS, K.MAIL, K.SHIELDS] };
const smiths = () => list.filter(e => e.kind === K.SMITHY && e.owner === me && e.built).map(e => e.id);
// What still stands in the way of building or learning something, in a word or two for its button and in a sentence.
function lock(k) {
  if (k === K.FARM && !info[22]) return ['Mill first', WHY[8]];
  if (!info[24] && [K.STABLE, K.SMITHY, K.SHOP, K.ABBEY, K.WALL, K.GATE, K.TOWER, K.CASTLE, K.WONDER].includes(k)) return ['Town first', 'Build a Town Centre first'];
  if (info[6] < 1 && k === K.GALLEY) return ['2nd Age', WHY[6]];
  if (k === K.JAV && info[6] < 1) return ['2nd Age', WHY[6]]; if (k === K.LANCE && info[6] < 2) return ['3rd Age', WHY[6]]; if ((k === K.CANNON || k === K.GUNSHIP) && info[6] < 3) return ['4th Age', WHY[6]];
  if (info[6] < 1 && (k === K.SMITHY || k === K.SHOP || k === K.KNIGHT || k === K.ABBEY || k === K.CASTLE)) return [k === K.SMITHY || k === K.SHOP || k === K.KNIGHT ? '2nd Age' : '3rd Age', WHY[6]];
  if (k === K.WONDER) return info[6] < 3 ? ['4th Age', WHY[6]] : list.some(e => e.kind === k && e.owner === me) ? ['Built', WHY[16]] : null;
  if (isElite(k)) return info[6] < 3 ? ['4th Age', WHY[6]] : null;
  if (isCraft(k) && !smiths().length) return info[6] < 1 ? ['2nd Age', WHY[6]] : ['Smith first', 'Build a blacksmith first'];
  if (info[6] < 2 && (k === K.ABBEY || k === K.TREB || k === K.CASTLE || isCraft(k) && k & 1)) return ['3rd Age', WHY[6]];
  return null;
}
const known = k => isElite(k) ? info[37] >> k - K.CHAMPS + 12 & 1 : isCraft(k) ? info[37] >> k - K.BLADES + 4 & 1 : k > K.AGE && k < K.AGE3 ? info[37] >> k - K.AXES & 1 : 0;
function openTab(t) { tab = t; placing = 0; aiming = false; wallFrom = rowFrom = null; refresh(); }
function setCommands() {
  const m = mine(), has = k => m.some(e => e.kind === k && (e.built || !e.size)), vil = has(1), army = m.some(e => isSoldier(e.kind)), C = [];
  const put = (k, label, run, price) => C.push({ key: SPOT[C.length], k, label, run, price: price || (typeof k === 'number' ? cost(k) : []) });
  const ids = k => m.filter(e => e.kind === k).map(e => e.id);
  const shut = k => { const l = lock(k); if (l) { say(l[1], 1); Snd.play('no'); } return l; };
  const start = k => () => { if (shut(k)) return; if (!afford(k)) return result(cost(k).find(c => info[c[2]] < c[0])[3]); placing = k; planN = 1; aiming = false; wallFrom = null; refresh(); };
  const train = (b, k) => () => { if (shut(k)) return; if (result(command(5, k, 0, 0, ids(b)))) { Snd.play('ok'); } after(); };
  const learn = k => () => { if (shut(k)) return; if (result(command(5, k, 0, 0, smiths()))) Snd.play('ok'); after(); };
  const builds = l => l.forEach(([k, name]) => put(k, name, start(k)));
  const wall = m.some(e => e.kind === K.WALL && !e.ladder && !isRound(e)), hall = vil || army ? 0 : [K.TOWN, K.BARR, K.RANGE, K.STABLE, K.SMITHY, K.SHOP, K.ABBEY, K.DOCK].find(has) || 0, aboard = m.some(e => e.kind === K.FERRY && e.carry), guests = aboard || !vil && !army && m.some(hosts), crew = m.some(e => isShip(e.kind));
  const studies = (LEARN[hall] || []).map(k => isCraft(k) ? k + Math.min(1, craft(k)) : k === K.AGE ? [K.AGE, K.AGE3, K.AGE4, 0][info[6]] : k).filter(Boolean);
  const tabs = vil ? ['village', 'army', 'defence'] : hall === K.SMITHY ? ['upgrades'] : hall === K.SHOP ? ['machines', 'upgrades'] : hall === K.DOCK ? ['ships'] : hall ? ['people', 'upgrades'] : army || wall || guests || crew ? ['orders'] : [], open = tabs.includes(tab) ? tab : tabs[0];
  if (vil && placing === K.HOUSE) {
    [1, 3, 4, 5, 6, 7, 8, 9].forEach(n => put('plan' + n, n > 1 ? `${n} × ${n}` : 'One house', () => { planN = n; refresh(); }, [[planOf(n).wood, 'wood', 2]]));
  } else if (open === 'village') {
    if (!info[24]) builds([[K.TOWN, 'Town Centre']]);
    builds([[K.HOUSE, 'House'], [K.LUMBER, 'Lumber'], [K.MILL, 'Mill'], [K.MINE, 'Mining'], [K.FARM, 'Farm']]); if (land === 2) builds([[K.DOCK, 'Dock']]); if (info[24]) builds([[K.ABBEY, 'Monastery'], [K.WONDER, 'Wonder']]);
  } else if (open === 'army') builds([[K.BARR, 'Barracks'], [K.RANGE, 'Range'], [K.STABLE, 'Stable'], [K.SMITHY, 'Blacksmith'], [K.SHOP, 'Siege']]);
  else if (open === 'defence') {
    builds([[K.WALL, 'Wall'], [K.GATE, 'Gate'], [K.TOWER, 'Tower'], [K.CASTLE, 'Castle']]);
    put('garrison', 'Garrison', () => { aiming = 'garrison'; placing = 0; refresh(); });
  } else if (open === 'people' || open === 'machines' || open === 'ships') {
    const folk = { [K.TOWN]: [[K.VIL, 'Villager'], info[28] > 0 && [K.FLY, `Balloon (${info[28]})`]], [K.BARR]: [info[6] ? [K.SWORD, NAME[K.SWORD]] : [K.AXE, NAME[K.AXE]], [K.KNIGHT, 'Knight'], [K.DRUM, 'Drummer']], [K.RANGE]: [info[6] ? [K.ARCH, me ? 'Crossbow' : 'Longbow'] : [K.SLING, NAME[K.SLING]], [K.JAV, 'Javelin']], [K.STABLE]: [...info[6] ? [[K.HSWORD, 'Swordsman'], [K.HARCH, 'Archer']] : [[K.RIDER, 'Light Rider']], [K.LANCE, 'Lancer']], [K.ABBEY]: [[K.MONK, 'Monk']], [K.SHOP]: [[K.RAM, 'Ram'], [K.CAT, 'Catapult'], [K.TREB, 'Trebuchet'], [K.CANNON, 'Cannon']], [K.DOCK]: [[K.FISHER, 'Fishing'], [K.FERRY, 'Transport'], [K.GALLEY, 'Galley'], [K.GUNSHIP, 'Galleon']] }[hall];
    folk.filter(Boolean).forEach(([k, l]) => put(k, l, train(hall, k)));
  } else if (open === 'upgrades') studies.forEach(k => isElite(k) ? put(k, ELITE[k], train(hall, k)) : isCraft(k) ? put(k, LINES[k - (k & 1)][k & 1], learn(k)) : put(k, { [K.AXES]: 'Axes', [K.SICKLES]: 'Sickles', [K.PICKS]: 'Picks', [K.BARROW]: 'Barrow' }[k] || NAME[k], train(K.TOWN, k)));
  else if (army) {
    put('attack', 'Attack', () => { aiming = 'attack'; placing = 0; refresh(); }); put('stop', 'Stop', () => command(3, 0, 0, 0, m.map(e => e.id)));
  } else if (crew) put('stop', 'Stop', () => command(3, 0, 0, 0, m.map(e => e.id)));
  else if (wall) put('ladder', 'Ladder', () => { if (result(command(19, 0, 0, 0, m.filter(e => e.kind === K.WALL && !isRound(e)).map(e => e.id)))) Snd.play('hammer'); after(); }, [[5, 'wood', 2]]);
  if (guests) { put(aboard ? 'unload' : 'release', aboard ? 'Unload' : 'Send out', () => { const r = command(10, 0, 0, 0, m.filter(e => !aboard || e.kind === K.FERRY && e.carry).map(e => e.id)); if (!aboard || result(r)) Snd.play('ok'); after(); }); C[C.length - 1].key = 'G'; }
  commands = [...C, ...tabs.map(t => ({ key: TABS[t][1], run: () => openTab(t) }))];
  const own = k => isElite(k) && k !== K.MASON, busy = k => k >= K.AGE && (own(k) ? !!(info[44] >> k - K.CHAMPS & 1) : isCraft(k) ? info[42] === k : info[38] === k || isAge(k) && !!info[15]), taken = k => k >= K.AGE && !own(k) && !!info[isCraft(k) ? 42 : 38];
  const key = open + ageOf(me) + Art.townHere(ageOf(me), me) + C.map(c => c.k + c.label).join();
  if (key !== shownKey) {
    shownKey = key; $('tip').hidden = true; $('cats').hidden = !tabs.length; $('well').classList.toggle('sorted', !!tabs.length);
    $('cats').replaceChildren(...tabs.map(t => { const b = document.createElement('button'), kb = document.createElement('b'); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', t === open); b.dataset.t = t; kb.textContent = TABS[t][1]; b.append(TABS[t][0], kb); b.onclick = () => { openTab(t); }; return b; }));
    $('cmds').replaceChildren(...[...C, ...Array(Math.max(0, 8 - C.length))].map((c, i) => {
      if (!c) { const d = document.createElement('div'); d.className = 'slot'; return d; }
      const b = document.createElement('button'), cn = document.createElement('canvas'), kb = document.createElement('b'), l = document.createElement('i'), u = document.createElement('u'); b.className = 'cmd bevel'; b.dataset.i = i; icon(cn, c.k, me, 70, 54); kb.textContent = c.key; l.textContent = c.label; b.append(cn, kb, u, l); b.setAttribute('aria-label', c.label);
      b.onclick = () => { commands[i].run(); b.blur(); }; b.onpointerenter = e => { if (e.pointerType !== 'touch') tip(c); }; b.onpointerleave = () => $('tip').hidden = true; return b;
    }));
  }
  $('cmds').querySelectorAll('.cmd').forEach((b, i) => {
    const { k, price } = C[i], num = typeof k === 'number', l = num && lock(k), got = num && known(k), at = num && busy(k), u = b.querySelector('u'), note = got ? 'Done' : at ? 'At work' : l ? l[0] : '';
    b.classList.toggle('no', num && !got && !at && (!!l || !afford(k) || taken(k))); b.classList.toggle('got', !!got); b.classList.toggle('shut', !!l && !got); b.classList.toggle('on', placing === k || aiming === k || (placing === K.HOUSE && k === 'plan' + planN));
    const v = note || price.map(([n, , r]) => n + (info[r] < n ? '!' : '')).join(' '); if (u.dataset.v === v) return; u.dataset.v = v;
    u.replaceChildren(...(note ? [note] : price.map(([n, r, at]) => { const s = document.createElement('span'); if (info[at] < n) s.className = 'short'; s.append(resIcon(r), n); return s; })));
  });
  // A gold stud on the tab when there is something to learn and the means for it.
  const up = $('cats').querySelector('[data-t=upgrades]'); if (up) up.classList.toggle('new', open !== 'upgrades' && studies.some(k => !known(k) && !taken(k) && !busy(k) && !lock(k) && afford(k)));
}
const resIcon = r => $(r).parentNode.querySelector('svg').cloneNode(true);
function tip(c) {
  if (String(c.k).startsWith('plan')) {
    const t = $('tip'), p = planOf(+c.k.slice(4)), a = document.createElement('h3'), b = document.createElement('p'), d = document.createElement('p'), w = document.createElement('span'), r = document.createElement('span'); a.textContent = `${p.n > 1 ? `${p.n} × ${p.n} block` : 'One house'} (${c.key})`;
    w.append(resIcon('wood'), p.wood); r.append(resIcon('pop'), p.n > 1 ? p.beds + '+' : p.beds); b.append(w, r); const f = p.cells.filter(x => x[2] === K.FLATS).length; d.textContent = p.n > 1 ? `${p.cells.length} homes with alleys. Side by side they grow into a town: apartments, and now and then a chapel or a school. Marking it out is free; each home is paid for when a villager starts it.` : 'Room for 5 people. Put it beside other houses and it may come up as something bigger. Drag to lay rows.'; t.replaceChildren(a, b, d); t.hidden = false; return;
  }
  const t = $('tip'); t.replaceChildren(); const h = document.createElement('h3'), p = document.createElement('p'), q = document.createElement('p');
  h.textContent = (nameOf(c.k) || { attack: 'Attack-move', stop: 'Stop', garrison: 'Garrison', release: 'Send out', unload: 'Unload', ladder: 'Ladder' }[c.k]) + ` (${c.key})`; p.textContent = blurb(c.k) || { attack: 'Click a spot: soldiers march there and fight whatever they meet.', stop: 'Drop everything and stand still.', garrison: 'Shelter in the Town Centre, Barracks or Archery Range. Villagers inside throw rocks, or shoot arrows in the Second Age, and slowly heal.', release: 'Everyone inside goes back to work.', unload: 'Everyone aboard goes ashore at the nearest beach.', ladder: 'A way up this piece of wall, for 5 wood.' }[c.k];
  if (STATS[c.k]) for (const [n, r, i] of cost(c.k)) { const s = document.createElement('span'); if (info[i] < n) s.className = 'short'; s.append(resIcon(r), n); s.title = r; q.append(s); } t.append(h, q, p); t.hidden = false;
}
let whoKey = '', townKey = '';
const SVG = { // small painted icons for the stat row
  atk: '<path d="M19 2l3 0 0 3-11 11-3-3z" fill="#cdd5da" stroke="#2f1c0b"/><path d="M5 12l7 7-2 1-7-7z" fill="#c4943a" stroke="#2f1c0b"/><path d="M6 16l2 2-4 4-2-2z" fill="#6b3f1a" stroke="#2f1c0b"/>',
  dagger: '<path d="M20 2l-1 6-8 8-3-3 8-8z" fill="#cdd5da" stroke="#2f1c0b"/><path d="M6 11l7 7-1.6 1.6-7-7z" fill="#c4943a" stroke="#2f1c0b"/><path d="M7 15l2 2-4 4-2-2z" fill="#6b3f1a" stroke="#2f1c0b"/>',
  fork: '<path d="M3 21L14 10" stroke="#2f1c0b" stroke-width="4"/><path d="M3 21L14 10" stroke="#a8713a" stroke-width="2.2"/><path d="M18 2l-7 6 5 5 6-7M20 4l-6 6" fill="none" stroke="#2f1c0b" stroke-width="3.4"/><path d="M18 2l-7 6 5 5 6-7M20 4l-6 6" fill="none" stroke="#cdd5da" stroke-width="1.7"/>',
  melee: '<path d="M12 2l9 3c0 9-3 14-9 17C6 19 3 14 3 5z" fill="#8f9aa2" stroke="#2f1c0b"/><path d="M12 2v20C6 19 3 14 3 5z" fill="#c9d1d6"/>',
  pierce: '<path d="M12 2l9 3c0 9-3 14-9 17C6 19 3 14 3 5z" fill="#a8713a" stroke="#2f1c0b"/><path d="M4 20L16 8" stroke="#2f1c0b" stroke-width="2.4"/><path d="M19 5l-1 6-5-5z" fill="#e4eaed" stroke="#2f1c0b"/>',
  room: '<path d="M3 22V9l3-1V5h3v2h6V5h3v3l3 1v13z" fill="#b5a888" stroke="#2f1c0b"/><path d="M9 22v-6a3 3 0 0 1 6 0v6z" fill="#3a2413"/><path d="M7 11v3M17 11v3" stroke="#3a2413" stroke-width="1.6"/>',
  range: '<path d="M6 2c12 3 12 17 0 20" fill="none" stroke="#6b3f1a" stroke-width="2.6"/><path d="M6 2v20" stroke="#2f1c0b"/><path d="M2 12h17" stroke="#8a5b2b" stroke-width="1.8"/><path d="M23 12l-6-3v6z" fill="#cdd5da" stroke="#2f1c0b"/>',
};
const chip = (k, v, title) => { const s = document.createElement('span'); s.title = title; if (SVG[k]) s.innerHTML = `<svg viewBox="0 0 24 24">${SVG[k]}</svg>`; else s.append(resIcon(k)); s.append(v); return s; };
function showHp(e) { const h = $('hp'); h.style.visibility = e ? '' : 'hidden'; if (!e) return; const f = e.hp / e.maxhp; h.querySelector('u').style.cssText = `width:${100 * f}%;${f < .3 ? 'background:#c8361f' : f < .6 ? 'background:#d9a521' : ''}`; h.querySelector('span').textContent = `${e.hp} / ${e.maxhp}`; }
function crest(o) { const c = $('crest'); c.style.visibility = o == null || o > 1 ? 'hidden' : ''; if (o < 2) arms(c, o); }
function infoPanel() {
  const all = [...sel].map(i => ents.get(i) || resAt.get(i)).filter(Boolean), who = $('who'), f = $('face');
  if (!all.length) { if (whoKey !== 'none') { whoKey = 'none'; $('facebox').style.display = 'none'; crest(me); who.innerHTML = '<h2>The ' + NATION[me] + '</h2><p>Nothing selected. Drag a box around units, or click a building.</p>'; } return; }
  $('facebox').style.display = '';
  if (all.length > 1) {
    showHp(null);
    const by = {}; for (const e of all) (by[e.kind] ||= []).push(e); const k = 'many' + Object.entries(by).map(([a, b]) => a + ':' + b.length); if (k === whoKey) return; whoKey = k;
    const top = Object.entries(by).sort((a, b) => b[1].length - a[1].length); crest(me); icon(f, +top[0][0], me, 104, 104); film = filmOf(top[0][1][0]); f.nextElementSibling.style.display = film ? '' : 'none'; who.innerHTML = `<h2>${all.length} selected</h2><div id="many"></div>`;
    for (const [kind, es] of top) { const b = document.createElement('button'), c = document.createElement('canvas'), m = document.createElement('em'); b.className = 'bevel'; icon(c, +kind, me, 44, 44); m.textContent = es.length; b.append(c, m); b.title = nameOf(+kind); b.onclick = () => choose(es.map(e => e.id)); $('many').append(b); } return;
  }
  const e = all[0], fr = e.owner === 1 - me, st = STATS[e.kind]; let line = '', chips = [];
  if (e.res || e.kind === K.DEER) { const ok = X.game_ent(H, e.id, small, STRIDE), a = ok ? i32(small, STRIDE)[14] : 0; line = `${a} ${e.kind === K.TREE ? 'wood' : e.kind === K.GOLD || e.kind === K.WRECK ? 'gold' : e.kind === K.STONE ? 'stone' : 'food'} left`; }
  else if (e.size) line = !e.built ? `Under construction, ${e.prog / 10 | 0}%` : e.kind === K.FARM ? `${e.amount} food until reseeding${fr ? '' : `. ${e.carry} of 2 at work`}` : fr ? NATION[e.owner] : e.q ? '' : blurb(e.kind);
  if (e.size && !fr && e.built && st.room) chips = [['room', `${e.carry}/${st.room}`, 'Villagers inside']];
  if (!e.size && !e.res && e.kind !== K.DEER) { let job; const w = stat(e.kind, e.owner), far = w.range > 0; if (isSoldier(e.kind) && !isHelper(e.kind) && !isSiege(e.kind) && !isShip(e.kind) || e.kind === K.GALLEY) { w.atk += craft(far ? K.ARROWS : K.BLADES, e.owner); if (!isShip(e.kind)) { w.melee += craft(K.MAIL, e.owner); w.pierce += craft(K.SHIELDS, e.owner); } } if ((isSiege(e.kind) || e.kind === K.GUNSHIP) && info[e.owner === me ? 37 : 43] >> K.ENGIN - K.CHAMPS + 12 & 1) w.atk = w.atk * 5 / 4 | 0; job = ['Idle', 'On the move', 'Fighting', ['Gathering food', 'Chopping wood', 'Mining gold', 'Cutting stone'][e.ck], 'Carrying goods home', 'Building', 'Running for shelter', 'Clearing trees'][e.st]; if (e.kind === K.DRUM && e.cd) job = 'Drumming'; if (e.kind === K.MONK) job = e.st === 2 ? e.amount ? 'Resting before he preaches again' : 'Converting' : e.cd ? 'Healing' : e.amount && !e.st ? `Can convert again in ${Math.ceil(e.amount / 20)} s` : job; if (e.kind === K.FLY) job = e.st ? 'Drifting more or less where you asked' : 'Scouting'; line = fr ? NATION[e.owner] : job; chips = [e.kind === 1 ? e.fork ? ['fork', w.atk + 2, 'Attack with a pitchfork'] : ['dagger', w.atk, 'Attack with a dagger'] : ['atk', w.atk, 'Attack'], ['melee', w.melee, 'Armour against blades'], ['pierce', w.pierce, 'Armour against arrows and stones']]; if (isShip(e.kind)) { job = e.kind === K.FISHER && e.st === 3 ? 'Fishing' : e.kind === K.FISHER && e.st === 4 ? 'Bringing in the catch' : e.kind === K.FERRY && !e.moving ? e.carry ? 'Ready to sail' : 'Waiting for passengers' : e.moving && e.st !== 2 ? 'Under sail' : job; if (!fr) line = job; if (e.kind !== K.GALLEY && e.kind !== K.GUNSHIP) chips.shift(); if (e.kind === K.FERRY && !fr) chips.push(['room', `${e.carry}/${st.room}`, 'People aboard']); } if (isHelper(e.kind)) chips.shift(); if (w.range) chips.push(['range', w.range, 'Range']); if (e.carry && e.kind !== K.FERRY) chips.push([['food', 'wood', 'gold', 'stone'][e.ck], e.carry, 'Carrying']); }
  const qn = e.size && !fr ? X.game_queue(H, e.id, small, 11) : 0, q = [...i32(small, qn)], ages = q[qn - 1] >= K.AGE; if (qn) line = [ages && (isAge(q[qn - 1]) ? 'Advancing to the ' + NAME[q[qn - 1]] : 'Working on ' + NAME[q[qn - 1]].toLowerCase()), q[0] < K.AGE && `${ages ? 'training' : 'Training'} ${nameOf(q[0]).toLowerCase()}`].filter(Boolean).join(' and ');
  const k = [e.id, e.kind, e.built, line, q, chips, e.kind === K.TOWN && ageOf(e.owner) + '' + Art.townHere(ageOf(e.owner), Math.min(1, e.owner))].join('|');
  if (k !== whoKey) {
    whoKey = k; icon(f, e.kind, Math.min(1, e.owner), 104, 104, e.kind === K.TREE ? e.v : e.kind === K.DEER ? e.id : lookOf(e.id)); film = filmOf(e); f.nextElementSibling.style.display = film ? '' : 'none'; crest(e.owner); who.innerHTML = '<h2></h2><p></p><div id="stats"></div><div id="queue"></div>'; $('stats').append(...chips.map(c => chip(...c))); who.children[0].textContent = nameOf(e.kind, e.owner); who.children[1].textContent = line;
    q.forEach((u, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); b.className = 'bevel'; icon(c, u, me, 44, 44); b.append(c); if (!i || u >= K.AGE) { const s = document.createElement('s'); s.className = u >= K.AGE ? 'era' : 'prog'; b.append(s); } b.title = `${nameOf(u)}: click to cancel and get the cost back`; b.onclick = () => { command(6, i, 0, 0, [e.id]); after(); }; u >= K.AGE ? $('queue').prepend(b) : $('queue').append(b); });
  }
  showHp(e.res || e.kind === K.DEER ? null : e);
  for (const s of who.querySelectorAll('s')) s.style.width = (s.className === 'era' ? e.era : e.prog || 0) / 10 + '%';
}
let goalText = '', film = '';
const FILMED = { [K.TOWN]: 'town', [K.MILL]: 'mill', [K.LUMBER]: 'lumber', [K.MINE]: 'mine', [K.BARR]: 'barr', [K.RANGE]: 'range', [K.STABLE]: 'stable', [K.ABBEY]: 'monast', [K.CASTLE]: 'castle', [K.WONDER]: 'wonder', [K.SMITHY]: 'smith', [K.SHOP]: 'siege', [K.DOCK]: 'dock', [K.WALL]: 'wall', [K.GATE]: 'gatex', [K.TOWER]: 'tower' };
// The film that shows this very thing on the turntable.
const filmOf = e => { const c = e.owner === 1 ? 'f' : 'b', look = lookOf(e.id); return e.kind === 1 ? 'v' + (c === 'f' ? 4 + look % 4 : look % 6) + c : e.kind === K.FLY ? '' : isMan(e.kind) ? 's' + e.kind + c : e.kind === K.TREE ? 'tree' + (e.v / 3 | 0) : e.kind === K.GOLD ? 'gold' : e.kind === K.STONE ? 'stone' : e.kind === K.FISH ? '' : e.kind === K.BUSH ? 'bush' : e.kind === K.WRECK ? 'wreck' : e.kind === K.SHELL ? Art.SHELLS[e.v % 3] : e.kind === K.DEER ? e.id % 5 < 2 ? 'stag' : 'doe' : e.kind === K.FARM ? 'farm' : isHome(e.kind) ? (e.kind === K.CHAPEL ? 'chapel' : e.kind === K.SCHOOL ? 'school' : 'h' + (e.kind === K.FLATS ? 6 : shape(e.kind, e.x | 0, e.y | 0))) + c : e.kind === K.TOWN ? ['town1', 'town2', 'town', 'town4'][ageOf(e.owner)] + c : FILMED[e.kind] ? FILMED[e.kind] + c : ''; };
const AGES = ['First Age', 'Second Age', 'Third Age', 'Fourth Age'];
// A Wonder's countdown, for each side that has one. A click goes there.
function wonders() {
  for (const [id, left, o] of [['wonder0', info[45], me], ['wonder1', info[46], 1 - me]]) { const b = $(id); b.hidden = !left || !playing || over; if (b.hidden) continue; const sec = Math.ceil(left / 20), t = `${sec / 60 | 0}:${String(sec % 60).padStart(2, '0')}`; b.querySelector('b').textContent = t; b.classList.toggle('soon', left <= 1200); const c = b.querySelector('canvas'); if (b.dataset.o !== String(o)) { b.dataset.o = o; icon(c, K.WONDER, o, 44, 44); } b.querySelector('span').textContent = o === me ? 'You win in' : `The ${NATION[o]} win in`; }
}
for (const [id, own] of [['wonder0', 1], ['wonder1', 0]]) $(id).onclick = e => { const w = list.find(u => u.kind === K.WONDER && (u.owner === me) === !!own); if (w) lookAt(w.x, w.y); e.currentTarget.blur(); };
const badge = (id, n) => { $(id).classList.toggle('off', !n); $(id).querySelector('em').textContent = n; };
function hud() {
  const key = ` (${Menu.label('bell')})`; treaty();
  $('food').textContent = info[1]; $('wood').textContent = info[2]; $('gold').textContent = info[3]; $('stone').textContent = info[39]; $('pop').textContent = info[5] ? `${info[4]}/${info[5]}` : info[4]; $('popbox').classList.toggle('low', info[5] > 0 && info[4] >= info[5]);
  const grown = ageOf(me) + '' + me + Art.townHere(ageOf(me), me); if (grown !== townKey) { townKey = grown; icon($('gotown').querySelector('canvas'), K.TOWN, me, 34, 34); } if (info[15] && info[6] < 3) Art.townHere(info[6] + 1, me); // the next look is fetched while the people advance
  $('agename').textContent = info[15] ? `Advancing… ${Math.floor((list.find(e => e.kind === K.TOWN && e.owner === me)?.era || 0) / 10)}%` : AGES[info[6]]; const sec = info[0] / 20 | 0, two = n => String(n).padStart(2, '0'); $('clock').textContent = sec < 3600 ? `${sec / 60 | 0}:${two(sec % 60)}` : `${sec / 3600 | 0}:${two((sec / 60 | 0) % 60)}:${two(sec % 60)}`; badge('idle', info[8]); badge('touch', info[14]); $('gotown').classList.toggle('off', !info[24]); $('bell').classList.toggle('off', !info[24]); $('bell').classList.toggle('rung', !!info[25]); $('bell').title = info[25] ? 'Send everyone back to work' + key : 'Ring the town bell: every villager runs for shelter' + key; $('ageback').style.width = $('age').offsetWidth + 8 + 'px';
  wonders();
  if (over) { $('goal').hidden = true; return; }
  const have = k => list.some(e => e.kind === k && e.owner === me), t = placing === K.HOUSE ? (planN > 1 ? `${planN} × ${planN} block: ${planFit} of ${planN * planN} houses fit here.${planClear ? ` Yellow ones need trees cleared first.` : ''}${planFit < planN * planN ? ' Red spots are left out.' : ''}${spots.length ? ' Delete clears a marked block.' : ''}` : touchy ? 'Tap to build one house, or pick a block size below' : 'Click to build one house, drag to lay rows of them, or pick a block size below') : placing ? (touchy ? 'Tap where to build' : placing === K.DOCK ? 'Click on the water by the shore to build the dock. Right-click cancels.' : `Click where to build the ${NAME[placing].toLowerCase()}. Right-click cancels.`) : aiming === 'garrison' ? 'Choose a Town Centre, Barracks, Archery Range or Stable to garrison' : aiming ? 'Choose where to attack' : !info[24] ? 'Select your villagers and build a Town Centre' : !have(K.TOWN) || !list.find(e => e.kind === K.TOWN && e.owner === me).built ? '' : info[17] < 1 && info[0] < 3000 ? 'Send villagers to berries, deer and trees, and your slinger out to scout' : info[4] >= info[5] && info[5] < 100 ? 'No room for more people: build a house' : land === 2 && info[0] > 3600 && info[0] < 12000 && !have(K.DOCK) ? 'Build a dock (under Village). Fishing ships bring food, and transports reach the islands with gold' : '';
  if (t !== goalText) { goalText = t; $('goal').textContent = t; $('goal').hidden = !t; }
}
function refresh() { setCommands(); infoPanel(); hud(); }
const after = () => { read(); refresh(); };
$('idle').onclick = e => { idleNext(); e.currentTarget.blur(); }; $('touch').onclick = e => { allArmy(); e.currentTarget.blur(); };
$('facebox').onclick = () => { if (film) Turn.open(film); }; $('models2').onclick = e => { Turn.open('town1b'); e.currentTarget.blur(); };
$('gotown').onclick = e => { goTown(); e.currentTarget.blur(); }; $('bell').onclick = e => { ringBell(); e.currentTarget.blur(); };
function pause(v = !paused) { paused = v; $('halt').hidden = !paused; }
function mute() { say(Menu.flip('sound') ? 'Sound on' : 'Sound off'); }

// ---- match flow ----
let land = 0; // the map picked on the start screen: 0 Two Rivers, 1 the Great River, 2 Islands
let timber = null, terms = 0, warned = false; // the woods as they stood at the start; terms with the rival, as last seen
// Peace that runs out by itself is announced, and so is its last minute.
function treaty() {
  if (!playing || over) return; const now = info[29], foe = NATION[1 - me];
  if (now !== terms) { if (!now) { say(`You are at war with the ${foe}!`, 1); Snd.play('alarm'); } else say(now === 2 ? `The ${foe} are your friends` : `Truce with the ${foe}`); terms = now; warned = false; }
  else if (now === 1 && info[30] < 1200 && !warned) { warned = true; say(`The truce with the ${foe} ends in a minute`, 1); }
}
// old: a saved battle to take up. Its memory goes back exactly as it was, so the simulation notices nothing.
function fresh(auto, again, old) {
  boot(); if (old) { const more = old.mem.byteLength - X.memory.buffer.byteLength; if (more > 0) X.memory.grow(more / 65536); new Uint8Array(X.memory.buffer).set(new Uint8Array(old.mem)); ({ H, buf, small, mapBuf, idBuf, seed } = old); }
  else { if (!again) seed = (Math.random() * 1e9 | 0) + 1; H = X.game_new(seed, auto ? 1 : 0, me, land); } terms = old ? old.terms : 0; warned = false; STATS = {}; for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 100, 101, 102, 103, 104, 46, 47, 48, 49]) STATS[k] = stat(k, me);
  X.game_map(H, 0, mapBuf, N * N); terrain = new Uint8Array(X.memory.buffer, mapBuf, N * N).slice(); X.game_map(H, 2, mapBuf, (N + 1) * (N + 1)); const rise = new Uint8Array(X.memory.buffer, mapBuf, (N + 1) * (N + 1)).slice(), woods = old ? old.timber : new Uint8Array(N * N), hills = []; timber = woods;
  if (!old) { const m = X.game_resources(H, buf, 100000), r = i32(buf, m * 4); for (let i = 0; i < m; i++) if ((r[i * 4 + 1] & 255) === K.TREE) woods[r[i * 4 + 3] * N + r[i * 4 + 2]] = 1; }
  if (ground && ground.drop) ground.drop(); ground = Ground.make(terrain, rise, N, seed, woods); layFog(); for (let y = 2; y < N; y += 3) for (let x = 2; x < N; x += 3) if (rise[y * (N + 1) + x] > 26) hills.push([x, y]); Birds.start(N, hills); Pets.clear(); Snd.calm(); wildAt = null;
  glints = []; for (let i = 0; i < N * N; i++) if (terrain[i] === 4 && i % 3 === 0 || terrain[i] === 7) glints.push([i % N + .5, (i / N | 0) + .5, i * 1.7]);
  ents = new Map(); resVer = -1; falling.clear(); roadKey = ''; streets = { lanes: [], roads: [] }; sel.clear(); rallies.clear(); groups = {}; fx = []; alarmAt = null; placing = 0; aiming = false; over = asking = asked = false; $('yield').hidden = true; acc = 0; fogA.fill(1); shownKey = whoKey = goalText = '';
  townKey = ''; for (const [id, k] of [['idle', K.VIL], ['touch', K.SWORD]]) icon($(id).querySelector('canvas'), k, me, 34, 34);
}
const home = () => me ? [N - HOME, HOME + .6] : [HOME, N - HOME + .6];
function begin(side, again, old) {
  me = side; Snd.start(); fresh(false, again, old); document.querySelectorAll('#age .arm').forEach(c => arms(c, me)); playing = true; pause(false); $('start').hidden = $('end').hidden = true; $('top').style.visibility = $('bar').style.visibility = '';
  read(); resize(); cam.z = W < 760 ? .95 : 1.25; lookAt(...home()); choose(list.filter(e => e.kind === 1 && e.owner === me).map(e => e.id)); Menu.began(old); if (old) { cam = { ...old.cam }; groups = old.groups; rallies.clear(); for (const [k, v] of old.rallies) rallies.set(k, v); choose([]); clampCam(); } cv.focus();
}
// Nearly everything is lost: offer a way out, once. It comes back only if the town recovers and falls again.
function ask() { asking = asked = true; placing = 0; aiming = false; drag = null; for (const k in keys) keys[k] = false; Snd.play('alarm'); $('yield').hidden = false; $('fighton').focus(); }
function answer(quit) { if (!asking) return; asking = false; $('yield').hidden = true; if (quit) command(14, 0, 0, 0, []); after(); cv.focus(); }
$('fighton').onclick = () => answer(false); $('forfeit').onclick = () => answer(true);
addEventListener('keydown', e => { if (!asking) return; e.stopImmediatePropagation(); if (e.key === 'Escape') answer(false); else if (e.key === 'Tab') { e.preventDefault(); $(document.activeElement === $('fighton') ? 'forfeit' : 'fighton').focus(); } }, true);
function finish() {
  over = true; Menu.ended(); const win = info[7] === me + 1, foe = NATION[1 - me], m = info[0] / 1200; Snd.play(win ? 'win' : 'lose'); $('endh').textContent = win ? 'Victory' : 'Defeat'; $('endp').textContent = info[47] ? win ? `Your Wonder stood for ten minutes. Nobody will forget it.` : `The Wonder of the ${foe} stood for ten minutes.` : win ? info[26] ? `The ${foe} surrendered after ${m.toFixed(0)} minutes.` : `The last ${foe} building fell after ${m.toFixed(0)} minutes.` : info[26] ? `You yielded after ${m.toFixed(0)} minutes.` : `Your town lasted ${m.toFixed(0)} minutes.`; arms($('endarm'), win ? me : 1 - me);
  $('tally').innerHTML = '<tr><th></th><th>' + NATION[me] + '</th><th>' + foe + '</th></tr>' + [['Enemies killed', info[11], info[12]], ['Buildings razed', info[16], info[19]], ['People trained', info[17], info[20]], ['Resources gathered', info[18], info[21]]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  setTimeout(() => { $('end').hidden = false; $('again').focus(); }, 1600);
}
function arms(c, civ) { c.width = 144; c.height = 168; const q = c.getContext('2d', { willReadFrequently: true }); Art.shield(q, 72, 80, 5.6, civ); c.classList.add('drawn'); }
// Where an animal may set foot: dry, level ground with nothing on it.
function roam(x, y) {
  if (x < 1 || y < 1 || x > N - 1 || y > N - 1) return false; const t = terrain[(y | 0) * N + (x | 0)]; if (t === 4 || t === 6 || t === 7) return false;
  for (const e of list) if (e.size && e.kind !== K.FARM && Math.abs(e.x - x) < e.size / 2 + .15 && Math.abs(e.y - y) < e.size / 2 + .15) return false;
  if (takenVer !== res) { takenVer = res; taken.fill(0); for (const r of res) taken[(r.y | 0) * N + (r.x | 0)] = 1; }
  return !taken[(y | 0) * N + (x | 0)];
}
let takenVer = null, wildAt = null; const taken = new Uint8Array(N * N);
let last = performance.now(), n = 0, broken = false;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(100, now - last); last = now; if (broken) return;
  try {
    if (!(paused || held || asking || Turn.shown) || !playing) { clock += dt * (playing ? speed : 1); acc += dt * (playing ? speed : 1); let k = 0; while (acc >= TICK && k < 6) { acc -= TICK; k++; X.game_step(H, 1); read(); events(); } if (k === 6) acc = 0; }
    if (!playing) { cam.x += dt * .006; if (info[7]) { demo(); } }
    const still = playing && (paused || held || asking || Turn.shown);
    if (!still) {
      const ms = dt * (playing ? speed : 1), people = list.filter(e => isMan(e.kind) && e.kind !== K.FLY), cry = (n, p) => { if (n && playing && fog[(p.y | 0) * N + (p.x | 0)] === 2 && onScreen(p.x, p.y)) Snd.play(n, hear(p.x, p.y)); };
      if (wildAt !== ground) { wildAt = ground; Wild.start(N, terrain, res.filter(r => r.kind === K.TREE).map(r => [r.x, r.y]), ground.high, [[HOME, N - HOME], [N - HOME, HOME]], roam); }
      Pets.step(ms, list.filter(e => e.kind === K.TOWN && e.built), people, roam, cry); Wild.step(ms, people, cry);
    }
    Snd.frame(dt, !playing || still || over, playing && !over, !!info[6], !playing ? 'title' : !over ? '' : info[7] === me + 1 ? 'win' : 'lose'); scroll(dt); draw(dt); if (playing) { if (n % 6 === 0) refresh(); if (n % 8 === 0) minimap(); if (info[7] && !over) finish(); else if (!info[27]) asked = false; else if (!asked && !over) ask(); } if (++n === 3) cv.classList.add('lit');
  } catch (err) { broken = true; console.error(err); $('endh').textContent = 'The game stopped'; $('endp').textContent = 'Something broke in the simulation. Start a new battle to carry on.'; $('tally').innerHTML = ''; $('tour').hidden = true; $('end').hidden = false; }
}
function demo() { me = 0; fresh(true); X.game_step(H, 6200); read(); X.game_events(H, buf, 6400); fogA.fill(0); cam.z = innerWidth < 760 ? .8 : 1.3; lookAt(HOME, N - HOME); }
$('keys').innerHTML = $('keys2').innerHTML = (matchMedia('(pointer:coarse)').matches ? [['Tap', 'select, then tap a target'], ['Double-tap', 'all of one kind'], ['Drag', 'move the view'], ['Pinch', 'zoom']] : [['Drag', 'select a group'], ['Right-click', 'move, gather, build, attack'], ['Right-click, nobody selected', 'go to that spot; hold and drag to pull the map'], ['Arrow keys', 'move the view'], ['Wheel', 'zoom'], ['idle,army', 'idle villager, whole army'], ['Ctrl+1 to 9', 'make a group'], ['pause', 'pause'], ['Esc', 'menu']]).map(([a, b]) => `<li><b${/^(idle,army|pause)$/.test(a) ? ` data-keys="${a}"` : ''}>${a}</b> ${b}</li>`).join('');
// The start screen deals two pairs of cards: first the maps, then the nations.
const sides = [$('go0'), $('go1')], lands = [$('land0'), $('land1'), $('land2')];
// Last, how strong the computer plays, in five steps. What was chosen the time before is still set.
let side = 0; $('lvgo').onclick = () => begin(side);
sides.forEach((b, i) => { b.disabled = true; b.onclick = () => { side = i; deal(2); $('ask').focus(); }; });
lands.forEach((b, i) => { b.onclick = () => { land = i; deal(1); $('ask').focus(); }; });
function deal(step) {
  $('lands').hidden = step > 0; $('sides').hidden = step !== 1; $('levels').hidden = step !== 2; $('backmap').hidden = !step; $('backmap').textContent = step > 1 ? 'Back to the nations' : 'Back to the maps'; $('ask').textContent = ['Choose your map', 'Choose your nation', 'How hard should it be?'][step]; if (step) $('carry').hidden = true; else Menu.carry();
  document.querySelectorAll('#steps li').forEach((l, i) => i === step ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current')); $('start').scrollTop = 0;
}
$('backmap').onclick = () => { if ($('sides').hidden) { deal(1); sides[side].focus(); } else { deal(0); lands[land].focus(); } };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('start').hidden && $('lands').hidden && !(window.Turn && Turn.shown)) { e.stopPropagation(); $('backmap').onclick(); } });
$('howto').onclick = () => { const open = $('help').hidden; $('help').hidden = !open; $('howto').setAttribute('aria-expanded', open); if (open) $('help').scrollIntoView({ block: 'nearest' }); };
// Every battle starts with the same questions: which map, and which side?
addEventListener('pointerdown', () => { if (!playing) Snd.start(); }); addEventListener('keydown', () => { if (!playing) Snd.start(); }); // a browser lets nothing sound before the first click
function leave() { broken = playing = touring = false; pause(false); $('end').hidden = true; $('top').style.visibility = $('bar').style.visibility = 'hidden'; demo(); $('start').hidden = false; deal(0); lands[land].focus(); }
$('again').onclick = leave;
// When the battle is over the land is still there to look at, without the panels: drag, the arrow keys and the wheel as ever.
function tour(on) {
  touring = on; drag = slide = null; sel.clear(); document.body.classList.toggle('touring', on); $('tourbar').hidden = !on; $('end').hidden = on; $('top').style.visibility = $('bar').style.visibility = on ? 'hidden' : ''; $(on ? 'snap' : 'tour').focus({ focusVisible: false });
}
$('tour').onclick = () => tour(true); $('results').onclick = () => tour(false); addEventListener('keydown', e => { if (touring && e.key === 'Escape') { e.preventDefault(); tour(false); } });
// The picture is what the window shows, signed in the corner. A phone offers to share it, a computer saves it.
$('snap').onclick = async () => {
  const c = document.createElement('canvas'), q = c.getContext('2d'), k = dpr * (W < 760 ? .8 : 1); c.width = cv.width; c.height = cv.height; q.drawImage(cv, 0, 0); q.textAlign = 'right'; q.shadowColor = '#000'; q.shadowBlur = 6 * k; q.fillStyle = '#f6dc97'; q.font = `600 ${34 * k}px "Grenze Gotisch",serif`; q.fillText('Longbows & Swords', c.width - 20 * k, c.height - 42 * k); q.fillStyle = '#fbf0d6'; q.font = `700 ${17 * k}px Alegreya,Georgia,serif`; q.fillText('The ' + match.line, c.width - 20 * k, c.height - 19 * k);
  $('shutter').classList.remove('go1'); void $('shutter').offsetWidth; $('shutter').classList.add('go1'); Snd.play('ok');
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); if (!blob) return; const file = new File([blob], 'longbows-and-swords.png', { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
};
document.querySelectorAll('.arm').forEach(c => arms(c, +c.dataset.c)); $('top').style.visibility = $('bar').style.visibility = 'hidden';
Promise.all([WebAssembly.compile(bytes), Art.ready]).then(([m]) => { Art.rest(); mod = m; resize(); Cursor.dress(); demo(); sides.forEach(b => b.disabled = false); requestAnimationFrame(frame); if (location.hash === '#test') window.T = { get ground() { return ground; }, get s() { return { info, ents, list, res, sel, cam, fog, commands, drawn, placing, hover, beasts, terrain }; }, aimed, pick, intent, cmd: command, step(k) { X.game_step(H, k); read(); events(); refresh(); }, toScreen, lookAt, begin, choose, refresh }; }).catch(err => {
  console.error(err);
  $('ask').textContent = 'Could not load the game. Check the web folder and reload.';
});
// What menu.js may do with the battle.
window.match = {
  get on() { return playing && !over && !asking && !broken; },
  get line() { return `${NATION[me]} on ${['Two Rivers', 'the Great River', 'the Islands'][land]}, ${Math.floor(info[0] / 1200)} min`; },
  hold(v) { held = v; drag = null; for (const k in keys) keys[k] = false; if (!v) pause(false); },
  // Orders to the rival's court: 15 terms, 16 trade, 17 gifts. 0 when it is done.
  order(op, a, b = 0, c = 0) { const r = command(op, a, b, c, []); read(); refresh(); return r; },
  save: () => ({ mem: X.memory.buffer.slice(0), H, buf, small, mapBuf, idBuf, seed, land, me, timber, terms, cam: { ...cam }, groups, rallies: [...rallies], line: match.line }),
  load(old) { land = old.land; begin(old.me, false, old); },
  get info() { return info; }, get us() { return NATION[me]; }, get foe() { return NATION[1 - me]; }, arms: c => arms(c, 1 - me),
  say, pause, leave, restart: () => begin(me, true), resign() { command(14, 0, 0, 0, []); after(); },
  speed(v) { speed = v; }, scroll(v) { pace = v; }, edges(v) { edges = v; },
};
// Read-only view for scoreboard.js.
window.scoreState = () => ({ info, playing, me });
}
