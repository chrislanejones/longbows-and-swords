// The turntable: every model in the game, filmed through one full turn. Drag to spin it by hand.
'use strict';
const Turn = (() => {
  const $ = id => document.getElementById(id), LIST = [], add = (film, name, note) => LIST.push([film, name, note]);
  for (const [c, who] of [['b', 'British'], ['f', 'French']]) {
    ['town1', 'town2', 'town', 'town4'].forEach((k, i) => add(k + c, 'Town Centre', `${who}, ${['First', 'Second', 'Third', 'Fourth'][i]} Age`));
    for (const [k, name] of [['barr', 'Barracks'], ['range', 'Archery Range'], ['stable', 'Stable'], ['monast', 'Monastery'], ['castle', 'Castle'], ['wonder', 'Wonder'], ['smith', 'Blacksmith'], ['siege', 'Siege Workshop'], ['dock', 'Dock'], ['wall', 'Wall'], ['gatex', 'Gate'], ['tower', 'Tower'], ['mill', 'Mill'], ['lumber', 'Lumber Yard'], ['mine', 'Mining Camp']]) add(k + c, name, who);
    for (let i = 0; i < 6; i++) add('h' + i + c, 'House', `${who}, ${i + 1} of 6`); add('h6' + c, 'Apartments', who); add('chapel' + c, 'Chapel', who); add('school' + c, 'School', who);
    for (const [k, name] of [[3, 'Axeman'], [4, 'Slinger'], [2, 'Swordsman'], [5, c === 'b' ? 'Longbowman' : 'Crossbowman'], [7, 'Knight'], [8, 'Drummer'], [9, 'Monk'], [24, 'Light Rider'], [25, 'Horse Archer'], [46, 'Javelin Thrower'], [26, 'Mounted Swordsman'], [47, 'Lancer'], [37, 'Battering Ram'], [38, 'Catapult'], [39, 'Trebuchet'], [48, 'Cannon'], [42, 'Fishing Ship'], [43, 'Transport Ship'], [44, 'Galley'], [49, 'Cannon Galleon']]) add('s' + k + c, name, who);
    const looks = c === 'b' ? [0, 1, 2, 3, 4, 5] : [4, 5, 6, 7]; looks.forEach((v, i) => add('v' + v + c, 'Villager', `${who}, ${i + 1} of ${looks.length}`));
  }
  add('farm', 'Farm', 'Ripe wheat'); add('goatmill', 'Goat mill', 'The goat walks, the stone rolls'); add('goat', 'Goat', 'Works at the mill'); add('stag', 'Stag', 'Food for hunters'); add('doe', 'Doe', 'Food for hunters');
  add('wreck', 'Shipwreck', 'Driven ashore with gold in the hold'); add('crabs', 'Crabs', 'Gathered on the beach'); add('lobsters', 'Lobsters', 'Gathered on the beach'); add('mussels', 'Mussels and oysters', 'Gathered on the beach');
  add('dog', 'Town dog', 'Barks at strangers'); add('hen', 'Hen', 'Runs from everyone'); add('gator', 'Alligator', 'Basks on the river banks'); add('duck', 'Duck', 'Lives on the river'); add('boar', 'Wild boar', 'Roots about in the woods'); add('fox', 'Fox', 'Keeps to the edge of the woods'); add('hare', 'Hare', 'Lives in the meadows');
  ['Oak', 'Spruce', 'Beech', 'Silver birch', 'Elm', 'Scots pine', 'Weeping willow', 'Poplar', 'Copper beech', 'Apple in blossom', 'Dead oak', 'Rowan', 'Field maple', 'Hazel'].forEach((n, i) => add('tree' + i, n, 'Tree'));
  for (const [k, name, note] of [['bush', 'Berry bush', 'Food for gatherers'], ['gold', 'Gold', 'For the miners'], ['stone', 'Stone', 'What towers are built from'], ['rock', 'Boulder', 'Found along cliffs and rivers'], ['crag', 'Cliff', 'Nobody can climb it'], ['fern', 'Fern', 'Grows under trees'], ['flower', 'Wild flowers', 'In the meadows'], ['reed', 'Bulrushes', 'On the river bank'], ['bird0', 'Rook', 'Flies up when a tree falls'], ['bird1', 'Dove', 'In small flocks'], ['bird2', 'Buzzard', 'Circles over the hills'], ['bird3', 'Goose', 'Flies in a wedge']]) add(k, name, note);
  let at = 0, back = null, held = null, want = -1; const still = matchMedia('(prefers-reduced-motion:reduce)'), video = $('film'), urls = new Map(), T = { shown: false };
  // The whole film is fetched first, so that it can be wound to any angle at once.
  const load = film => { if (!urls.has(film)) urls.set(film, fetch(`art/turn/${film}.webm`).then(r => { if (!r.ok) throw r.status; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => `art/turn/${film}.webm`)); return urls.get(film); };
  const wrap = i => (i + LIST.length) % LIST.length;
  async function show(i) {
    at = wrap(i); const [film, name, note] = LIST[at]; $('turnname').textContent = name; $('turnnote').textContent = note + '. Drag to spin.'; $('turncount').textContent = `${at + 1} of ${LIST.length}`; $('turnbad').hidden = true; video.setAttribute('aria-label', `${name}, turning`);
    const url = await load(film); if (LIST[at][0] !== film || !T.shown) return; video.src = url; want = -1; if (!still.matches) video.play().catch(() => {}); load(LIST[wrap(at + 1)][0]);
  }
  function close() { T.shown = false; $('turn').hidden = true; video.pause(); if (back) back.focus(); }
  T.open = film => { const i = LIST.findIndex(e => e[0] === film); back = document.activeElement; T.shown = true; $('turn').hidden = false; show(Math.max(0, i)); $('turnnext').focus(); };
  // Winding: one full turn for a drag across the picture. Seeks wait for one another.
  const wind = t => { const d = video.duration; if (!d) return; want = ((t % d) + d) % d; if (!video.seeking) { video.currentTime = want; want = -1; } };
  video.onseeked = () => { if (want >= 0) { video.currentTime = want; want = -1; } }; video.onerror = () => { if (T.shown) $('turnbad').hidden = false; };
  video.onpointerdown = e => { if (!video.duration) return; video.setPointerCapture(e.pointerId); video.pause(); held = [e.clientX, video.currentTime, video.duration / video.clientWidth]; };
  video.onpointermove = e => { if (held) wind(held[1] + (e.clientX - held[0]) * held[2]); }; video.onpointerup = video.onpointercancel = () => { held = null; };
  const play = () => { if (video.paused) video.play().catch(() => {}); else video.pause(); }; video.ondblclick = play; $('turnplay').onclick = play;
  video.onplay = video.onpause = () => { $('turnplay').textContent = video.paused ? 'Turn' : 'Hold'; };
  $('turnprev').onclick = () => show(at - 1); $('turnnext').onclick = () => show(at + 1); $('turnclose').onclick = close; $('turn').onpointerdown = e => { if (e.target === $('turn')) close(); };
  addEventListener('keydown', e => { // keep every key from the game underneath
    if (!T.shown) return; e.stopImmediatePropagation(); if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(at - 1); else if (e.key === 'ArrowRight') show(at + 1); else if (e.key === 'Tab') { const f = [...$('turn').querySelectorAll('button')], i = f.indexOf(document.activeElement); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } else return; e.preventDefault();
  }, true);
  T.films = LIST; return T;
})();
