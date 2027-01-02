// The pointers: a steel arrowhead, and beside it a picture of what a click will do. Drawn here, twice over for sharp screens.
'use strict';
const Cursor = (() => {
  const SIZE = 46, INK = '#22140a', IRON = '#d5dde2', DIM = '#8b979f', OAK = '#a8713a', GOLD = '#f0bf3f', made = {};
  const line = (g, pts, c, w) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineWidth = w + 2.6; g.strokeStyle = INK; g.stroke(); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  const shape = (g, d, c) => { const p = new Path2D(d); g.lineWidth = 2.4; g.strokeStyle = INK; g.stroke(p); g.fillStyle = c; g.fill(p); };
  const dot = (g, x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill(); };
  const sword = (g, d) => { g.save(); g.translate(13, 13); g.scale(d, 1); line(g, [[-9, 10], [8, -10]], IRON, 2.8); line(g, [[-9.5, 4], [-3, 9.5]], GOLD, 1.8); line(g, [[-6, 6.6], [-10, 11]], OAK, 2.4); g.restore(); };
  // Each fills a box of 26 by 26.
  const TOOLS = {
    fight: g => { sword(g, 1); sword(g, -1); },
    chop: g => { line(g, [[5, 24], [18, 4]], OAK, 3); shape(g, 'M12 5L17 1.5C21 2 25 6 25.5 11C22 14 18.5 13.5 16 11Z', IRON); },
    mine: g => { line(g, [[5, 24], [16, 7]], OAK, 3); shape(g, 'M4 6C11 0 21 2 25 14C20 8.5 13 6 4 6Z', IRON); dot(g, 21, 21, 3.2, GOLD); },
    hunt: g => { line(g, [[8, 2], [8, 24]], '#efe6cf', .8); g.beginPath(); g.moveTo(8, 2); g.bezierCurveTo(24, 5, 24, 21, 8, 24); g.lineWidth = 5.4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.8; g.strokeStyle = OAK; g.stroke(); line(g, [[1, 13], [20, 13]], '#d9b98a', 1.6); shape(g, 'M25.5 13L18.5 9.5V16.5Z', IRON); },
    fish: g => { shape(g, 'M2 13C7 5 15 5 19 11L25 6V20L19 15C15 21 7 21 2 13Z', '#b9ccd3'); line(g, [[13, 9], [14.5, 13], [13, 17]], '#7f97a1', .8); dot(g, 7, 12, 1, '#22140a'); },
    pick: g => { for (const [x, y] of [[8, 9], [15, 7], [12, 13]]) dot(g, x, y, 3.9, '#c2314f'); shape(g, 'M2 14H24L21 25H5Z', '#b98645'); line(g, [[4.5, 19], [21.5, 19]], '#e2b878', .8); },
    farm: g => { for (const a of [-5, 0, 5]) { line(g, [[13, 25], [13 + a, 9]], '#c99a35', 1.6); shape(g, `M${13 + a * 1.25} 1L${16.4 + a * 1.25} 6L${13 + a} 12L${9.8 + a} 6Z`, '#f0cb58'); } },
    build: g => { line(g, [[6, 24], [15, 9]], OAK, 3.4); shape(g, 'M7 2.5L22 9.5L19.5 15L4.5 8Z', IRON); },
    drop: g => { shape(g, 'M9 7C1 14 1 25 8 25H18C25 25 25 14 17 7Z', '#cfa767'); shape(g, 'M8 2L18 2L16 7H10Z', '#b98645'); line(g, [[13, 11], [13, 20]], '#fff3d0', 1.8); line(g, [[9.5, 17], [13, 20.5], [16.5, 17]], '#fff3d0', 1.8); },
    shelter: g => { shape(g, 'M3 25V6H7V9H11V6H15V9H19V6H23V25Z', '#c6b996'); shape(g, 'M9 25V18A4 4 0 0 1 17 18V25Z', '#3a2413'); },
    rally: g => { line(g, [[6, 25], [6, 2]], OAK, 2.2); shape(g, 'M7.5 2.5L24 7.5L7.5 13Z', '#cf3b3b'); },
    move: g => { for (const y of [4, 12]) line(g, [[6, y], [13, y + 6], [20, y]], '#bfe884', 2.8); },
    grab: g => { shape(g, 'M4 13C2 9 5 8 7 11V7C7 4 11 4 11 7C11 4 15 4 15 7C15 4 19 4.5 19 7.5C19 6 23 6 23 9V17C23 22 20 25 15 25C10 25 8 22 4 13Z', '#f3dfbb'); for (const x of [11, 15, 19]) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 13); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke(); } },
    no: g => { g.beginPath(); g.arc(13, 13, 9, 0, 7); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#e2513c'; g.stroke(); line(g, [[7, 7], [19, 19]], '#e2513c', 2.4); },
  };
  function head(g, bright) {
    const l = g.createLinearGradient(2, 2, 18, 18); l.addColorStop(0, '#fbfdff'); l.addColorStop(.5, bright ? '#ffe9a6' : '#c4ced5'); l.addColorStop(1, bright ? '#d79a2b' : '#7d8a93');
    g.lineJoin = 'round'; const p = new Path2D('M2 2L20.5 9.5L12.8 12.8L9.5 20.5Z'); g.lineWidth = 3.4; g.strokeStyle = INK; g.stroke(p); g.fillStyle = l; g.fill(p); g.beginPath(); g.moveTo(3.4, 3.4); g.lineTo(12.4, 12.4); g.lineWidth = 1.2; g.strokeStyle = 'rgba(34,20,10,.55)'; g.stroke(); line(g, [[12.6, 12.6], [16.5, 16.5]], GOLD, 2.4);
  }
  const paint = (name, k) => { const c = document.createElement('canvas'); c.width = c.height = SIZE * k; const g = c.getContext('2d'); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; head(g, name && name !== 'no'); if (TOOLS[name]) { g.translate(17, 17); g.scale(1.06, 1.06); TOOLS[name](g); } return c.toDataURL(); };
  // The CSS for one: the plain arrowhead without a name. The second form is for browsers that know sharper pictures.
  const css = name => made[name] ||= [`url(${paint(name, 1)}) 2 2, auto`, `image-set(url(${paint(name, 1)}) 1x, url(${paint(name, 2)}) 2x) 2 2, auto`];
  let now;
  return {
    TOOLS,
    set(el, name = '') { if (now === name) return; now = name; for (const c of css(name)) el.style.cursor = c; },
    // One of the pictures on another canvas, about its middle.
    draw(g, name, x, y, k) { g.save(); g.translate(x - 13 * k, y - 13 * k); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; TOOLS[name](g); g.restore(); },
    // The page around the battlefield gets the arrowhead too.
    dress() { const s = document.documentElement.style, use = (k, n) => { const [a, b] = css(n); s.setProperty(k, CSS.supports('cursor', b) ? b : a); }; use('--arrow', ''); use('--hand', 'hand'); },
  };
})();
