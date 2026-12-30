// The town's hens and its dog. For looks only: the page keeps them, and the simulation knows nothing of them.
'use strict';
const Pets = (() => {
  const HENS = 5, near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); let all = [], homes = new Map();
  const make = (kind, town, i) => { const a = i * 1.3 + town.id, r = town.size / 2 + 1; return { kind, town, x: town.x + Math.cos(a) * r, y: town.y + Math.sin(a) * r, face: a, wait: i * 400, to: null, run: false, step: i * 3, bark: 0, i }; };
  // Somewhere free to go, close to the town.
  function pick(p, free, reach, from = p.town) { for (let k = 0; k < 8; k++) { const a = Math.random() * 6.28, r = from === p.town ? p.town.size / 2 + .6 + Math.random() * reach : Math.random() * reach, x = from.x + Math.cos(a) * r, y = from.y + Math.sin(a) * r; if (free(x, y)) return { x, y }; } return null; }
  return {
    clear() { all = []; homes.clear(); },
    // towns: finished Town Centres in view or known. units: everyone about. free: whether feet can stand there.
    step(dt, towns, units, free, bark) {
      for (const t of towns) if (!homes.has(t.id)) { homes.set(t.id, t); for (let i = 0; i < HENS; i++) all.push(make('hen', t, i)); all.push(make('dog', t, HENS)); }
      if (homes.size > towns.length) { const up = new Set(towns.map(t => t.id)); all = all.filter(p => up.has(p.town.id)); for (const id of [...homes.keys()]) if (!up.has(id)) homes.delete(id); }
      for (const p of all) {
        const hen = p.kind === 'hen'; p.look = (p.look || 0) - dt; p.wait -= dt; p.bark -= dt;
        if (p.look <= 0) { // a few times a second: is anyone coming?
          p.look = 260 + p.i * 20; let best = null, d = hen ? 1.5 : 6;
          for (const u of units) if (hen ? u.moving || u.owner !== p.town.owner : u.owner !== p.town.owner && u.owner < 2) { const q = near(p, u); if (q < d) { d = q; best = u; } }
          if (hen) for (const o of all) if (o.kind === 'dog' && o.to && near(p, o) < 1.2) best = o;
          if (best && hen && !p.run) { const l = near(p, best) || 1, a = Math.atan2((p.y - best.y) / l, (p.x - best.x) / l) + Math.random() - .5, x = p.x + Math.cos(a) * 2.2, y = p.y + Math.sin(a) * 2.2; p.to = free(x, y) ? { x, y } : pick(p, free, 3); p.run = !!p.to; if (p.run) bark('cluck', p); }
          else if (best && !hen) { p.face = Math.atan2(best.y - p.y, best.x - p.x); p.to = null; p.wait = 700; if (p.bark <= 0) { p.bark = 1500 + Math.random() * 2500; bark('bark', p); } }
        }
        if (p.to) {
          const d = near(p, p.to), v = (hen ? p.run ? 2.7 : .6 : p.run ? 2.3 : 1.2) * dt / 1000; if (d <= v) { p.to = null; p.run = false; p.wait = 900 + Math.random() * (hen ? 5000 : 6000); continue; }
          const x = p.x + (p.to.x - p.x) / d * v, y = p.y + (p.to.y - p.y) / d * v; if (!free(x, y) && free(p.x, p.y)) { p.to = null; p.run = false; p.wait = 300; continue; }
          p.face = Math.atan2(p.to.y - p.y, p.to.x - p.x); p.x = x; p.y = y; p.step += dt / (p.run ? 45 : hen ? 85 : 90);
        } else if (p.wait <= 0) { // the dog likes company, and goes to see what someone is doing
          const pal = hen || Math.random() < .4 ? null : units.filter(u => u.kind === 1 && u.owner === p.town.owner && near(u, p.town) < 9)[Math.random() * 12 | 0]; p.run = !hen && Math.random() < .4; p.to = pal ? pick(p, free, 1.2, pal) : pick(p, free, hen ? 2.6 : 4); p.wait = 800;
        }
      }
    },
    // Gives each animal, its picture (kind, pace, frame, facing 0..7) and where it stands.
    each(clock, f) {
      for (const p of all) { const dir = Math.round(Math.atan2(Math.cos(p.face) - Math.sin(p.face), Math.cos(p.face) + Math.sin(p.face)) / (Math.PI / 4)) & 7, t = (clock / 230 + p.i * 7 | 0) % 30; f(p, p.kind, p.to ? p.run ? 2 : 1 : 0, p.to ? p.step & 7 : t < 12 ? t : p.kind === 'hen' ? 4 + t % 7 : 2, dir); }
    },
    get count() { return all.length; },
  };
})();
