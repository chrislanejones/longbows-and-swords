// Sprites: people, animals, buildings and trees from rendered sheets, terrain painted on canvases at twice world resolution.
'use strict';
const Art = (() => {
  const SS = 2, TW = 32, TH = 16; // half tile sizes
  const cache = new Map();
  const TEAM = [
    { main: '#b3202c', dark: '#7c121d', light: '#dc4a4c', trim: '#f3ead6' },
    { main: '#2b4fae', dark: '#1a3176', light: '#5478d6', trim: '#f0cf5a' },
  ];
  const rnd = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0) >>> 0) / 4294967296;

  function sprite(key, w, h, ox, oy, paint) {
    let s = cache.get(key);
    if (s) return s;
    const c = document.createElement('canvas');
    c.width = w * SS; c.height = h * SS;
    const g = c.getContext('2d', { willReadFrequently: true }); // kept in main memory, where a graphics card that resets cannot lose it
    g.scale(SS, SS); g.translate(ox, oy); g.lineCap = g.lineJoin = 'round';
    paint(g);
    s = { c, w, h, ox, oy };
    cache.set(key, s);
    return s;
  }
  function put(g, s, x, y, bare) {
    if (!s.img) return g.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h);
    if (!bare && !s.bare) put(g, shadow(), x, y);
    part(g, s, 0, 0, s.pw, s.ph, x - s.ox, y - s.oy, s.w, s.h);
  }

  // ---- isometric drawing kit: x, y in tiles from the footprint's centre, z in pixels ----
  const P = (x, y, z = 0) => [(x - y) * TW, (x + y) * TH - z];
  function poly(g, pts, fill, stroke, lw = 0.8) {
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
  }
  function seg(g, a, b, col, lw = 1) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const blob = (g, x, y, rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  function fleur(g, x, y, s, c) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath();
    g.moveTo(0, -10); g.bezierCurveTo(5, -5, 3, 0, 1.4, 3); g.lineTo(-1.4, 3); g.bezierCurveTo(-3, 0, -5, -5, 0, -10); g.fill();
    for (const k of [1, -1]) { g.beginPath(); g.moveTo(k * 1.6, 3); g.bezierCurveTo(k * 2, -4, k * 9, -7, k * 9, -1); g.bezierCurveTo(k * 9, 2, k * 5.5, 2, k * 6, -.5); g.bezierCurveTo(k * 4, -1, k * 3, 1, k * 2.8, 3); g.fill(); }
    g.fillRect(-4.5, 3, 9, 1.8); g.beginPath(); g.moveTo(-2, 5.4); g.lineTo(2, 5.4); g.lineTo(0, 10); g.fill();
    g.beginPath(); g.moveTo(1, 5); g.quadraticCurveTo(5, 6, 5, 9); g.quadraticCurveTo(2, 9, 1, 5); g.moveTo(-1, 5); g.quadraticCurveTo(-5, 6, -5, 9); g.quadraticCurveTo(-2, 9, -1, 5); g.fill();
    g.restore();
  }
  function shield(g, x, y, s, civ) {
    g.save(); g.translate(x, y); g.scale(s, s);
    const path = () => { g.beginPath(); g.moveTo(-10, -12); g.lineTo(10, -12); g.lineTo(10, 0); g.bezierCurveTo(10, 8, 4, 12, 0, 14); g.bezierCurveTo(-4, 12, -10, 8, -10, 0); g.closePath(); };
    path(); g.fillStyle = civ ? '#2b4fae' : '#f5efe0'; g.fill();
    g.save(); path(); g.clip();
    if (civ) { fleur(g, -4.6, -5.5, .42, '#f0cf5a'); fleur(g, 4.6, -5.5, .42, '#f0cf5a'); fleur(g, 0, 4.5, .46, '#f0cf5a'); }
    else { g.fillStyle = '#b3202c'; g.fillRect(-2.6, -12, 5.2, 28); g.fillRect(-10, -5.4, 20, 5.2); }
    g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(-10, -12, 10, 28);
    g.restore(); path(); g.strokeStyle = '#3a2413'; g.lineWidth = 1.6; g.stroke(); g.restore();
  }
  function shade(g, x, y, rx, ry, color) {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(.55, color);
    grad.addColorStop(1, 'transparent');
    blob(g, 0, 0, 1, 1, grad);
    g.restore();
  }

  // ---- sheets: big pictures with many frames each ----
  // Unpacked they come to over half a gigabyte, far more than a browser will keep on the graphics card, and it stalls
  // when asked to. So a frame is cut from its sheet when first drawn, and only frames go to the card. Sheets that are
  // not always wanted are unpacked as needed; those and the frames idle longest are let go beyond a fixed allowance.
  const files = {}, SHEETS = 160e6, CUTS = 96e6, frames = new Set(), bench = new OffscreenCanvas(1, 1), knife = bench.getContext('2d', { willReadFrequently: true });
  let held = 0, cutting = 0, direct = true;
  const picture = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  // Fetched, a sheet is unpacked off the main thread. Straight from disk fetching is not allowed, and an image has to do.
  const get = src => direct ? fetch(src).then(r => { if (!r.ok) throw r.status; return r.blob(); }).catch(() => { direct = false; return picture(src); }) : picture(src);
  function need(name) { // asked for the first time, a sheet is fetched; those always in use are unpacked too
    let s = files[name]; if (s) return s;
    s = files[name] = { src: 'art/' + name + '.webp', raw: null, img: null, ok: false, busy: false, at: 0, keep: !/-(work|load|fall)$|\/[bf][013456]$/.test(name), whole: /^nature\/(trees|land|birds|shade|shadows)|flags|buildings\/shadows|portraits|fire/.test(name), done: null };
    s.raw = get(s.src); if (s.keep) wake(s); else s.raw.catch(() => { s.raw = null; }); return s;
  }
  function wake(s) {
    if (s.ok || s.busy) return; s.busy = true;
    s.done = (s.raw = s.raw || get(s.src)).then(r => createImageBitmap(r)).then(b => { s.img = b; s.ok = true; s.busy = false; s.at = performance.now(); if (!s.keep) { held += b.width * b.height * 4; tidy(); } }, () => { s.raw = null; setTimeout(() => { s.busy = false; }, 3000); });
  }
  function tidy() {
    if (held <= SHEETS) return; const now = performance.now();
    for (const s of Object.values(files).filter(s => s.ok && !s.keep && now - s.at > 1000).sort((a, b) => a.at - b.at)) { held -= s.img.width * s.img.height * 4; s.img.close(); s.img = null; s.ok = false; if (held <= SHEETS * .8) break; }
  }
  function trim() { for (const f of [...frames].sort((a, b) => a.at - b.at)) { cutting -= f.pw * f.ph * 4; f.cut.close(); f.cut = null; frames.delete(f); if (cutting <= CUTS * .75) break; } }
  // Whether a frame can be drawn now. If not, its sheet is on the way.
  const here = f => !!f.cut || f.img.ok || (wake(f.img), false);
  // Draws a piece of a frame, given in the sheet's own pixels.
  function part(g, f, px, py, pw, ph, x, y, w, h) {
    const s = f.img; if (!f.cut) {
      if (!s.ok) return wake(s); if (s.whole) return g.drawImage(s.img, f.x + px, f.y + py, pw, ph, x, y, w, h);
      s.at = performance.now(); if ((cutting += f.pw * f.ph * 4) > CUTS) trim(); bench.width = f.pw; bench.height = f.ph; knife.drawImage(s.img, f.x, f.y, f.pw, f.ph, 0, 0, f.pw, f.ph); f.cut = bench.transferToImageBitmap(); frames.add(f);
    }
    f.at = performance.now(); g.drawImage(f.cut, px, py, pw, ph, x, y, w, h);
  }

  // ---- buildings: rendered from 3D models by tools/figures, one sheet for each side and stage ----
  // stage: 0 a tenth built, 1 half built, 2 finished, 3 a tenth destroyed, 4 half destroyed, 5 burnt out, 6 rubble.
  const NAMES = { 10: 'town', 12: 'mill', 13: 'lumber', 14: 'mine', 16: 'barr', 17: 'range' }, stages = new Map();
  function structure(name, civ, stage) {
    const key = name + '.' + (civ ? 'f' : 'b') + '.' + stage; let f = stages.get(key); if (f) return f;
    const [file, x, y, w, h, ox, oy, sx, sy, sw, sh, sox, soy, fires, flags, flues] = BUILDINGS.at[key], k = BUILDINGS.scale;
    f = { img: need('buildings/' + file), x, y, pw: w, ph: h, w: w / k, h: h / k, ox: ox / k, oy: oy / k, bare: true, stage, fires, flags, flues, shadow: { img: need('buildings/shadows'), x: sx, y: sy, pw: sw, ph: sh, w: sw * 2, h: sh * 2, ox: sox, oy: soy, bare: true } };
    stages.set(key, f); return f;
  }
  // Until its own sheet has arrived a building is shown finished.
  const settled = (name, civ, stage) => { const f = structure(name, civ, stage); return here(f) ? f : structure(name, civ, 2); };
  const building = (kind, civ, stage = 2) => settled(NAMES[kind], civ, stage);
  const house = (v, civ, stage = 2) => settled(v === 'tall' ? 'h6' : 'h' + v % 6, civ, stage);
  const farm = stage => settled('farm', 0, stage);
  const HEIGHT = { 15: 4, 18: 0 }; for (const k in NAMES) HEIGHT[k] = structure(NAMES[k], 0, 2).oy;
  const houseTop = (v, civ = 0) => house(v, civ).oy; HEIGHT[11] = houseTop(0); HEIGHT[18] = houseTop('tall');
  // A flame, or with row 2 a column of smoke, standing on x, y.
  function fire(g, x, y, size, clock, row) { const s = need('fire'); if (s.ok) g.drawImage(s.img, (clock / 62 | 0) % 16 * 100, row * 150, 100, 150, x - size / 2, y - size * 1.44, size, size * 1.5); }

  // What moves on a standing building: flags in the wind, and smoke from the chimneys that have a fire lit.
  function alive(g, s, x, y, civ, clock, id, still) {
    for (let i = 0; i < s.flags.length; i += 2) { const [px, py, w, h, ox, oy] = BUILDINGS.flags[civ ? 'f' : 'b'][(clock / 70 + id * 5 | 0) % 16], k = BUILDINGS.scale, sheet = need('buildings/flags'); if (sheet.ok) g.drawImage(sheet.img, px, py, w, h, x + s.flags[i] - ox / k, y + s.flags[i + 1] - oy / k, w / k, h / k); }
    if (still) return; const a = g.globalAlpha; g.globalAlpha = a * .55; for (let i = 0; i < s.flues.length; i += 2) if ((id + i) % 3) fire(g, x + s.flues[i] + 3, y + s.flues[i + 1] + 2, 24, clock * .36 + id * 230 + i * 410, 2); g.globalAlpha = a;
  }

  // A plot marked out with pegs and string.
  const lot = kind => sprite('lot' + kind, 140, 76, 70, 40, g => {
    const h = .9, c = [P(-h, -h), P(h, -h), P(h, h), P(-h, h)]; poly(g, c, kind === 18 ? '#c98f3a40' : '#d9c08c38'); g.setLineDash([4, 3]); poly(g, c, null, '#f4e6bd', 1.2); g.setLineDash([]);
    for (const p of c) { seg(g, p, [p[0], p[1] - 6], '#4a2d16', 2.6); seg(g, [p[0] - .5, p[1] - 1], [p[0] - .5, p[1] - 6], '#c49056', 1); }
  });

  // ---- nature: trees grown and rendered by tools/figures, 14 kinds with three of each ----
  // v is kind * 3 + which of the three. Shadows are drawn apart, under everything that stands.
  const OAK = 0, SPRUCE = 1, BEECH = 2, BIRCH = 3, ELM = 4, PINE = 5, WILLOW = 6, POPLAR = 7, COPPER = 8, APPLE = 9, DEAD = 10, ROWAN = 11, MAPLE = 12, HAZEL = 13, woods = new Map();
  function wood(key) {
    let f = woods.get(key); if (f) return f; const [x, y, w, h, ox, oy, sx, sy, sw, sh, sox, soy] = TREES.at[key], k = TREES.scale;
    f = { img: need('nature/trees'), x, y, pw: w, ph: h, w: w / k, h: h / k, ox: ox / k, oy: oy / k, bare: true, shadow: { img: need('nature/shadows'), x: sx, y: sy, pw: sw, ph: sh, w: sw * 2, h: sh * 2, ox: sox, oy: soy, bare: true } }; woods.set(key, f); return f;
  }
  const tree = v => wood((v / 3 | 0) + '.' + v % 3), treeHeight = v => tree(v).oy;
  const stump = v => { const k = v / 3 | 0; return wood((k === SPRUCE || k === PINE ? 'stump1' : k === BIRCH ? 'stump2' : 'stump0') + '.0'); };
  // Which tree grows on a tile: groves of a kind, willows and poplars by the water, and now and then something rare.
  const GROVES = [[SPRUCE, SPRUCE, PINE, SPRUCE, PINE, BIRCH], [PINE, PINE, BIRCH, SPRUCE, HAZEL, PINE], [BIRCH, BIRCH, BIRCH, HAZEL, ROWAN, OAK], [OAK, OAK, HAZEL, BEECH, ELM, OAK], [BEECH, BEECH, MAPLE, OAK, BEECH, HAZEL], [ELM, OAK, MAPLE, BIRCH, ELM, SPRUCE]], WET = [WILLOW, WILLOW, POPLAR, HAZEL, POPLAR, BIRCH], RARE = [COPPER, APPLE, DEAD, ROWAN, MAPLE, APPLE, COPPER, DEAD];
  function grows(x, y, seed, wet) {
    const h = (a, b, c) => { let n = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c + seed, 1274126177); n = Math.imul(n ^ n >>> 13, 1103515245); n ^= n >>> 16; return (n >>> 0) / 4294967296; };
    let best = 9, grove = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = Math.floor(x / 8) + i, cy = Math.floor(y / 8) + j, d = Math.hypot(x / 8 - cx - h(cx, cy, 1), y / 8 - cy - h(cx, cy, 2)) + h(x, y, 3) * .16; if (d < best) { best = d; grove = h(cx, cy, 4) * 6 | 0; } }
    const r = h(x, y, 5), set = r < .06 ? RARE : wet && r < .7 ? WET : GROVES[grove]; return set[h(x, y, 6) * set.length | 0] * 3 + (h(x, y, 7) * 3 | 0);
  }
  // ---- the land: rocks, bushes, small plants and birds, modelled and rendered by tools/figures ----
  function thing(key) {
    let f = woods.get(key); if (f) return f; const [x, y, w, h, ox, oy, sx, sy, sw, sh, sox, soy] = LAND.at[key], k = LAND.scale;
    f = { img: need(key[0] === 'b' && key[1] === 'i' ? 'nature/birds' : 'nature/land'), x, y, pw: w, ph: h, w: w / k, h: h / k, ox: ox / k, oy: oy / k, bare: true, shadow: { img: need('nature/shade'), x: sx, y: sy, pw: sw, ph: sh, w: sw * 2, h: sh * 2, ox: sox, oy: soy, bare: true } }; woods.set(key, f); return f;
  }
  const gold = v => thing('gold.' + v % 3), bush = v => thing('bush.' + v % 3), bird = (kind, n) => thing('bird' + kind + '.' + n);

  // ---- people: rendered from 3D figures by tools/figures, five facings each and mirrored for the rest ----
  const FRAMES = [4, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8], START = {}, figures = new Map();
  for (const [group, anims] of [['base', [0, 1, 14]], ['work', [2, 3, 4, 5, 6, 7, 8, 15, 16]], ['load', [9, 10, 11, 12, 13]], ['fall', [17]]]) { let n = 0; for (const a of anims) { START[a] = [group, n]; n += FRAMES[a] * 5; } }
  const shadow = () => sprite('shadow', 40, 16, 16, 8, g => { shade(g, 5, -.4, 14, 4.6, '#14100a70'); shade(g, 0, 0, 8.5, 3.4, '#100c0880'); });
  // A spy's balloon: patched cloth, frayed ropes and a wicker basket, hanging in the air over (0, 0).
  const balloon = o => sprite('balloon' + o, 84, 124, 42, 120, g => {
    const dark = '#2f1c0b', cloth = o ? ['#3f5fae', '#d9cfae'] : ['#a8322c', '#dccfa8'], Y = -80, R = 34;
    const skin = () => { g.beginPath(); g.moveTo(-9, -36); g.bezierCurveTo(-14, -48, -R, -58, -R, Y); g.bezierCurveTo(-R, Y - 46, R, Y - 46, R, Y); g.bezierCurveTo(R, -58, 14, -48, 9, -36); g.closePath(); };
    for (const x of [-8, -3, 3, 8]) seg(g, [x, -36], [x * .85, -15], '#5b4022', 1);
    g.save(); skin(); g.clip();
    for (let i = 0; i < 7; i++) { const a = Math.sin((i / 7 - .5) * Math.PI) * R, b = Math.sin(((i + 1) / 7 - .5) * Math.PI) * R; g.fillStyle = cloth[i % 2]; g.beginPath(); g.moveTo(0, Y - 36); g.quadraticCurveTo(a * 1.25, Y - 26, a, Y); g.quadraticCurveTo(a * .9, -56, a * .26, -35); g.lineTo(b * .26, -35); g.quadraticCurveTo(b * .9, -56, b, Y); g.quadraticCurveTo(b * 1.25, Y - 26, 0, Y - 36); g.fill(); }
    // Patches, none of them matching, with their stitches showing.
    for (const [x, y, w, h, r, c] of [[-17, -88, 13, 11, .2, '#8a7a4c'], [11, -72, 12, 13, -.25, '#6f5636'], [-6, -62, 10, 9, .5, '#b59a5c'], [18, -96, 10, 9, .4, '#7d8a5a']]) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.setLineDash([2, 1.6]); g.strokeStyle = dark; g.lineWidth = .9; g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); }
    blob(g, 3, -100, 2.4, 3.4, '#2a1a10'); // a hole nobody has got to yet
    const q = g.createRadialGradient(-12, Y - 14, 4, 0, Y, R * 1.5); q.addColorStop(0, '#fff4d050'); q.addColorStop(.45, '#fff4d000'); q.addColorStop(1, '#1a0f0890'); g.fillStyle = q; g.fillRect(-R, -120, R * 2, 90);
    g.restore(); skin(); g.strokeStyle = dark; g.lineWidth = 1.2; g.stroke();
    for (const [x, y] of [[-8, -36], [-2, -36], [5, -36]]) poly(g, [[x, y - 1], [x + 4, y - 1], [x + 1.5, y + 5]], cloth[0]); // the hem has gone to rags
    blob(g, 0, -28, 2.4, 4.6, '#e0701c'); blob(g, 0, -27, 1.3, 2.8, '#ffe08a');
    // The spy, hooded, leaning out with his spyglass.
    poly(g, [[-5, -10], [-4, -20], [3, -20], [4, -10]], '#3d3a30'); blob(g, -.5, -21, 3.8, 4, '#2d2b24'); blob(g, 1, -20.6, 2.2, 2.5, '#d9a878'); seg(g, [2, -20.6], [10, -18.6], dark, 2.6); seg(g, [2, -20.6], [9.6, -18.8], '#c4943a', 1.4);
    poly(g, [[-9, -13], [9, -13], [7, 0], [-7, 0]], '#9a6a34', dark, 1); for (let i = 0; i < 3; i++) seg(g, [-8 + i * .5, -9.5 + i * 3.3], [8 - i * .5, -9.5 + i * 3.3], '#6b4520', .9); for (let x = -6; x < 7; x += 3) seg(g, [x, -12], [x * .85, -1], '#c08d4e', .7); seg(g, [-9.5, -13], [9.5, -13], '#5b3a18', 2.2);
    blob(g, -10, -5, 2.4, 3.2, '#8d8264'); blob(g, 9.5, -5, 2.4, 3.2, '#8d8264'); // sandbags
  });
  const haze = () => sprite('haze', 64, 64, 32, 32, g => { const q = g.createRadialGradient(0, 0, 2, 0, 0, 32); q.addColorStop(0, '#b9ab90e0'); q.addColorStop(.5, '#b0a28a70'); q.addColorStop(1, '#a89a8200'); g.fillStyle = q; g.fillRect(-32, -32, 64, 64); });
  function frameOf(name, n, scale) {
    const key = name + n, s = need('people/' + name); let f = figures.get(key); if (f) return f;
    const [x, y, w, h, ox, oy] = PEOPLE.sheets[name].slice(n * 6, n * 6 + 6);
    f = { img: s, x, y, pw: w, ph: h, w: w / scale, h: h / scale, ox: ox / scale, oy: oy / scale }; figures.set(key, f); return f;
  }
  // The French have four of the eight villagers, so that each side needs fewer pictures.
  const setOf = (kind, civ, look) => kind === 1 ? `v${civ ? 4 + look % 4 : look % 6}${civ ? 'f' : 'b'}` : `s${kind}${civ ? 'f' : 'b'}`;
  // look: even numbers are men, odd are women. tool: 1 axe, 2 pick, 3 hoe, 4 hammer, 5 bow, 6 picking berries, 7 butchering, 8 dagger, 9 pitchfork.
  // load: 1 grain, 2 wood, 3 gold, 4 berries, 5 meat. anim: 0 idle, 1 walk, 2 act. dir: 0 towards the viewer .. 2 right .. 4 away.
  function person(kind, civ, anim, f, tool, load, dir, look = 0) {
    const set = setOf(kind, civ, look); let a = anim === 2 ? kind === 1 ? tool > 7 ? 7 + tool : 1 + (tool || 1) : 14 : anim === 1 && load ? 8 + load : anim, [group, start] = START[a];
    const s = frameOf(set + '-' + group, start + (f % FRAMES[a]) * 5 + dir, PEOPLE.scale); if (here(s)) return s;
    a = anim === 1 ? 1 : 0; [group, start] = START[a]; return frameOf(set + '-' + group, start + (f % FRAMES[a]) * 5 + dir, PEOPLE.scale);
  }
  // Struck down: eight frames from standing to lying still. Nothing until its sheet has loaded.
  function fallen(kind, civ, f, dir, look = 0) { const s = frameOf(setOf(kind, civ, look) + '-fall', f * 5 + dir, PEOPLE.scale); return here(s) ? s : null; }
  const portrait = (kind, civ, look = 0) => frameOf('portraits', PEOPLE.sets.indexOf(setOf(kind, civ, look)), PEOPLE.big);
  const first = ['portraits', ...[0, 1, 2, 3, 4, 5].map(v => `v${v}b-base`), 's3b-base', 's4b-base', 's3f-base'].map(n => 'people/' + n).concat('buildings/b2', 'buildings/f2', 'buildings/shadows', 'buildings/farm', 'buildings/flags', 'nature/trees', 'nature/shadows', 'nature/land', 'nature/shade', 'nature/birds', 'nature/stag', 'nature/doe', 'nature/goatmill', 'fire');

  // ---- animals: rendered like the people, in eight facings and with their own shadows ----
  // anim: 0 looking up and grazing, 1 walking, 2 bounding, 3 dead. dir: 0 towards the viewer, 2 right, 4 away, 6 left.
  const beasts = new Map(), PACES = [12, 8, 8, 1], FROM = [0, 96, 160, 224];
  function beast(name, n) {
    const key = name + n; let f = beasts.get(key); if (f) return f; const [x, y, w, h, ox, oy] = PEOPLE.beasts[name].slice(n * 6, n * 6 + 6), k = PEOPLE.scale;
    f = { img: need('nature/' + name), x, y, pw: w, ph: h, w: w / k, h: h / k, ox: ox / k, oy: oy / k, bare: true }; beasts.set(key, f); return f;
  }
  const deer = (stag, anim, f, dir) => beast(stag ? 'stag' : 'doe', FROM[anim] + f % PACES[anim] * 8 + dir);
  const pet = (kind, anim, f, dir) => beast(kind, FROM[anim] + f % PACES[anim] * 8 + dir); // tame and wild animals, as the deer but never dead
  const goatMill = f => beast('goatmill', f & 127); // once round in 128 steps

  return { ready: Promise.all([Ground.load(), ...first.map(n => need(n).done)]), rest: () => { for (const s of ['b0', 'b1', 'b3', 'b4', 'b5', 'b6', 'f0', 'f1', 'f3', 'f4', 'f5', 'f6']) need('buildings/' + s); for (const n of ['dog', 'hen', 'gator', 'duck', 'boar', 'fox', 'hare', 'goat']) need('nature/' + n); for (const n in PEOPLE.sheets) need('people/' + n); }, SS, TEAM, put, part, here, get memory() { return { held, cutting, frames: frames.size }; }, person, fallen, haze, balloon, portrait, building, house, houseTop, lot, farm, fire, alive, tree, treeHeight, grows, gold, bush, thing, bird, deer, pet, goatMill, stump, shield, fleur, blob, seg, poly, P, HEIGHT, sprite };
})();
