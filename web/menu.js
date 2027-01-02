// The battle menu: tabs for the game on the left, tabs for this battle on the right. Menu button or Escape.
// Loaded after game.js, which it drives through window.match. Settings are kept in the browser.
'use strict';
const Menu = (() => {
  const $ = id => document.getElementById(id), box = $('gamemenu'), all = (s, el = box) => [...el.querySelectorAll(s)], M = { shown: false };
  const KEYS = { pause: 'p', sound: 'm', scores: 'F4', town: 'h', bell: 'b', idle: '.', army: ',', alarm: ' ' };
  const KEEP = 'longbows.settings', set = { volume: 100, music: 70, battle: 100, work: 100, calls: 100, sound: true, tunes: true, stereo: true, hush: true, speed: 1, scroll: 1, edges: true, scores: false, auto: true, level: 1, five: false, keys: { ...KEYS } };
  try { const old = JSON.parse(localStorage.getItem(KEEP)) || {}; for (const k in set) if (k !== 'keys' && typeof old[k] === typeof set[k]) set[k] = old[k]; for (const k in KEYS) if (typeof old.keys?.[k] === 'string') set.keys[k] = old.keys[k]; } catch {}
  const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(set)); } catch {} };
  const RES = ['food', 'wood', 'gold', 'stone'], ours = k => match.info[k > 2 ? 39 : 1 + k], theirs = k => match.info[k > 2 ? 40 : 32 + k], pic = r => $(r).previousElementSibling.outerHTML, foe = () => match.foe;

  // ---- dials: a round knob over an ordinary range input, so that keys and screen readers work too ----
  const SWEEP = 135, percent = v => v + '%', times = v => v + '×', DIALS = {
    volume: { name: 'Volume', min: 0, max: 100, step: 5, say: percent, use: v => Snd.volume('all', v / 100), hear: 'ready' },
    speed: { name: 'Game speed', min: 1, max: 2, step: .5, say: times, use: v => match.speed(v) },
    scroll: { name: 'Scroll speed', min: .5, max: 2, step: .25, say: times, use: v => match.scroll(v) },
    music: { name: 'Music', min: 0, max: 100, step: 5, say: percent, use: v => Snd.volume('music', v / 100), wake: 'tunes', then: () => Snd.tuneUp() },
    battle: { name: 'Battle', min: 0, max: 100, step: 5, say: percent, use: v => Snd.volume('battle', v / 100), hear: 'clash' },
    work: { name: 'Work and animals', min: 0, max: 100, step: 5, say: percent, use: v => Snd.volume('work', v / 100), hear: 'chop' },
    calls: { name: 'Horns and bells', min: 0, max: 100, step: 5, say: percent, use: v => Snd.volume('calls', v / 100), hear: 'ready' },
  };
  function show(key) { const d = DIALS[key]; d.faces.forEach(f => f()); d.use(set[key]); }
  function dial(key, host) {
    const d = DIALS[key], el = document.createElement('label'), steps = Math.min(10, Math.round((d.max - d.min) / d.step)); el.className = 'dial';
    let ticks = ''; for (let i = 0; i <= steps; i++) ticks += `<path d="M50 5v7" transform="rotate(${-SWEEP + i / steps * SWEEP * 2} 50 50)"/>`;
    el.innerHTML = `<span class="knob"><svg viewBox="0 0 100 100" aria-hidden="true"><g class="ticks">${ticks}</g><circle class="well" cx="50" cy="50" r="36"/><path class="arc" pathLength="100" d="M24.5 75.5A36 36 0 1 1 75.5 75.5"/><circle class="cap" cx="50" cy="50" r="29"/><g class="hand"><circle class="boss" cx="50" cy="50" r="20"/><path d="M50 25v15"/></g></svg><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${d.name}"></span><b>${d.name}</b><output></output>`;
    const input = el.querySelector('input'), knob = el.querySelector('.knob'); host.append(el);
    // Out-of-range or off-step values from an old save are put right by the input itself.
    (d.faces ||= []).push(() => { input.value = set[key]; const v = set[key] = +input.value, u = (v - d.min) / (d.max - d.min); el.querySelector('.hand').style.transform = `rotate(${-SWEEP + u * SWEEP * 2}deg)`; el.querySelector('.arc').style.strokeDasharray = `${u * 100} 200`; el.querySelector('output').textContent = d.say(v); input.setAttribute('aria-valuetext', d.say(v)); });
    const to = v => { const was = set[key]; input.value = v; set[key] = +input.value; if (was === set[key]) return; if (d.hear && !set.sound && set[key] > was) turn('sound', true); if (d.wake && set[key] > was) { if (!set.sound) turn('sound', true); if (!set[d.wake]) turn(d.wake, true); } show(key); keep(); if (d.hear) Snd.play(d.hear); if (d.then) d.then(); };
    input.oninput = () => to(input.value);
    // Turning: the mark follows the pointer round, and stops at either end instead of jumping across the gap.
    let held = false; const aim = (e, first) => { const r = knob.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; if (Math.hypot(x, y) < r.width * .08) return; const a = Math.max(-SWEEP, Math.min(SWEEP, Math.atan2(x, -y) * 180 / Math.PI)), v = d.min + (a + SWEEP) / (SWEEP * 2) * (d.max - d.min); if (first || Math.abs(v - set[key]) < (d.max - d.min) * .6) to(v); };
    knob.onpointerdown = e => { e.preventDefault(); held = true; knob.setPointerCapture(e.pointerId); input.focus({ focusVisible: false }); aim(e, true); };
    knob.onpointermove = e => { if (held) aim(e); }; knob.onpointerup = knob.onpointercancel = () => { held = false; };
    knob.addEventListener('wheel', e => { e.preventDefault(); to(set[key] + (e.deltaY < 0 ? d.step : -d.step)); }, { passive: false }); knob.onclick = e => e.preventDefault();
  }

  // ---- switches ----
  const SWITCHES = {
    sound: ['Sound', v => Snd.sound(v)], tunes: ['Music', v => Snd.music(v)], edges: ['Scroll at the screen edge', v => match.edges(v)],
    stereo: ['Hear where it comes from, left or right', v => Snd.stereo(v)], hush: ['Go quiet when I leave this browser tab', () => hush()],
    auto: ['Save my battle by itself', () => tellAuto()],
    scores: ['Show scores on the battlefield', v => { Scores.show(v); $('scores').setAttribute('aria-pressed', v); }],
  };
  // ---- the game's own save: every two minutes, and whenever the page is left ----
  const EVERY = 120000; let lastAt = 0, lastTick = 0, putting = false, trouble = false, battle = 0, ended = 0, home = null, kept = 0;
  // Each battle has a place of its own among the last three: an empty one, or else the oldest, or the one it was taken up from.
  async function settle(old) { if (old && !(old.slot > 0 && old.slot < 4)) return old.slot; const own = (await Saves.list()).filter(s => s.auto).sort((a, b) => !!a.line - !!b.line || b.stale - a.stale || a.when - b.when); return own[0].slot; }
  function tellAuto() {
    const ago = Math.floor((Date.now() - lastAt) / 60000);
    $('autonote').textContent = !set.auto ? 'Off. Closing the tab loses the battle unless you press Save.' : trouble ? 'The last try did not work. The browser may be out of space, or this is a private window.' : lastTick ? `Last saved ${ago ? `${ago} minute${ago > 1 ? 's' : ''} ago` : 'just now'}.` : 'Nothing saved yet in this battle.';
  }
  // As the page goes, the battle is first put away as it is, which is quick, and then packed if there is still time.
  async function autosave(leaving) {
    const tick = match.on ? match.info[0] : 0, mine = battle; if (!set.auto || putting || tick < 600 || Math.abs(tick - lastTick) < 100) return; putting = true;
    try { const slot = await home, game = match.save(); if (battle !== mine) { putting = false; return; } if (leaving) await Saves.put(slot, game, true); await Saves.put(slot, game); if (ended === mine) await Saves.drop(slot); if (battle === mine) lastTick = tick; trouble = false; } catch (e) { console.error(e); trouble = true; }
    lastAt = Date.now(); putting = false; if (M.shown) tellAuto();
  }
  M.began = old => { if (old) { set.level = match.info[41]; levels(); } else match.order(21, set.level); battle++; lastAt = Date.now(); lastTick = 0; kept = old && old.slot > 0 && old.slot < 4 ? old.slot : 0; home = settle(old); home.catch(() => {}); };
  M.ended = () => { ended = battle; home.then(Saves.drop).catch(() => {}); };
  setInterval(() => { if (!document.hidden && Date.now() - lastAt > EVERY) autosave(false); }, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(true); }); addEventListener('pagehide', () => autosave(true));
  const hush = () => Snd.hush(document.hidden && set.hush); document.addEventListener('visibilitychange', hush);
  function lever(key, host) {
    if (key === 'edges' && matchMedia('(pointer:coarse)').matches) return;
    const el = document.createElement('label'); el.className = 'switch'; el.innerHTML = `<input type="checkbox" role="switch" data-set="${key}"><i></i><span>${SWITCHES[key][0]}</span>${KEYS[key] ? `<kbd data-keys="${key}"></kbd>` : ''}`; host.append(el);
    el.firstChild.onchange = e => turn(key, e.target.checked);
  }
  function turn(key, v) { set[key] = v; all(`[data-set=${key}]`).forEach(el => { el.checked = v; }); SWITCHES[key][1](v); keep(); }
  M.flip = key => { turn(key, !set[key]); return set[key]; };

  for (const host of all('[data-dials]')) host.dataset.dials.split(' ').forEach(k => dial(k, host));
  for (const host of all('[data-switches]')) host.dataset.switches.split(' ').forEach(k => lever(k, host));

  // ---- how strong the computer plays: asked before a battle, and open to change in the middle of one ----
  const LEVELS = [['Easy', 'Raids · Every 6 minutes', 'A handful at a time, and they go home again. Time to build in peace.'], ['Moderately Easy', 'Raids · Every 5½ minutes', 'Few raiders, a little sooner. It looks after its weapons, but builds no siege machines.'], ['Medium', 'Raids · Every 5 minutes', 'Small raids that slowly grow. Never the whole army.'], ['Moderately Hard', 'Raids · Every 4 minutes', 'Bigger raids, better weapons and a catapult or two. Some always stay at home.'], ['Hard', 'Raids · Every 3 minutes', 'Everyone it has, again and again, until one of you falls.']];
  function levels() {
    const [name, type, text] = LEVELS[set.level], card = $('lvcard'); card.dataset.k = set.level; card.querySelector('b').textContent = name; card.querySelector('.ptype').textContent = type; card.querySelector('.ptext').textContent = text; card.querySelector('img').src = `art/cards/level${set.level}.webp`;
    all('[data-levels]', document).forEach(host => { const p = host.querySelector('p'); if (p) p.textContent = `${type.replace(' · Every', ' every')}. ${text}`; all('button', host).forEach((b, k) => { b.setAttribute('aria-checked', k === set.level); b.classList.toggle('on', k === set.level); b.tabIndex = k === set.level ? 0 : -1; }); });
  }
  // There used to be three steps. The middle and the hardest have moved up.
  if (!set.five) { set.level *= 2; set.five = true; }
  if (!LEVELS[set.level]) set.level = 2;
  all('[data-levels]', document).forEach(host => {
    const bare = host.dataset.levels === 'bare', rail = `<div class="rail" role="radiogroup" aria-label="The computer plays">${LEVELS.map(l => `<button role="radio">${l[0]}</button>`).join('')}</div>`; host.innerHTML = bare ? rail : `<b>The computer plays</b>${rail}<p aria-live="polite"></p>`;
    all('button', host).forEach((b, k, row) => {
      b.onclick = () => { set.level = k; keep(); levels(); if (match.info && host.closest('#gamemenu')) match.order(21, k); };
      b.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const to = row[Math.max(0, Math.min(row.length - 1, k + d))]; to.focus(); to.click(); } };
    });
  });
  levels();

  // ---- keys ----
  const DOES = { pause: 'Pause', sound: 'Sound on or off', scores: 'Show scores', town: 'Go to your Town Centre', bell: 'Ring the town bell', idle: 'Next idle villager', army: 'Select the whole army', alarm: 'Go to the last alarm' };
  const TAKEN = /^([qwertyuasdfgzxc\d]|arrow.*|escape|delete|tab|enter|shift|control|alt|meta|capslock|dead|unidentified|process)$/i, norm = k => k.length === 1 ? k.toLowerCase() : k;
  M.label = a => { const k = set.keys[a]; return k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k; };
  M.action = k => Object.keys(KEYS).find(a => set.keys[a] === norm(k));
  let asking = null;
  function labels() {
    all('[data-keys]', document).forEach(el => { el.textContent = el.dataset.keys.split(',').map(M.label).join(' and '); });
    for (const [id, a] of [['gotown', 'town'], ['idle', 'idle'], ['touch', 'army'], ['scores', 'scores']]) $(id).title = $(id).title.replace(/ \(.*\)$|$/, ` (${M.label(a)})`);
    all('.bind').forEach(b => { const a = b.dataset.bind, on = asking === a; b.classList.toggle('on', on); b.textContent = on ? 'Press a key' : M.label(a); b.setAttribute('aria-label', `${DOES[a]}: ${b.textContent}`); });
  }
  $('binds').innerHTML = Object.keys(KEYS).map(a => `<li><span>${DOES[a]}</span><button class="bind bevel" data-bind="${a}"></button></li>`).join('');
  all('.bind').forEach(b => { b.onclick = () => { asking = asking === b.dataset.bind ? null : b.dataset.bind; note(''); labels(); }; b.onblur = () => { if (asking) { asking = null; labels(); } }; });
  const note = t => { $('bindnote').textContent = t || 'Click a key to change it.'; };
  function bind(k) {
    if (TAKEN.test(k)) { note(`${k.length === 1 ? k.toUpperCase() : k} is already used in battle. Try another key.`); return; }
    const a = asking, was = M.action(k), old = set.keys[a]; if (was && was !== a) set.keys[was] = old; set.keys[a] = norm(k); asking = null; keep(); labels(); note(was && was !== a ? `Swapped with “${DOES[was]}”.` : 'Changed.');
  }
  $('bindreset').onclick = () => { set.keys = { ...KEYS }; asking = null; keep(); labels(); note('Back to the usual keys.'); };

  // ---- the Game tab: settings, the saves, or a question ----
  const ASK = {
    restart: ['Restart this battle?', 'The same map and the same side, from the first minute. This battle is lost unless you saved it.', 'Restart', () => match.restart()],
    fresh: ['Start a new battle?', 'You choose the map and your side again. This battle is lost unless you saved it.', 'New battle', () => match.leave()],
    resign: ['Resign this battle?', 'Your rival wins, and you see how both sides did.', 'Resign', () => match.resign()],
  };
  let page = 'settings', from = null, tab = 'game';
  function turnTo(p) {
    page = p; const q = ASK[p], s = p === 'save' || p === 'load'; for (const [id, on] of [['settings', p === 'settings'], ['saves', s], ['ask', q]]) $('pane-' + id).classList.toggle('away', !on);
    all('.tile').forEach(b => b.classList.toggle('on', b.dataset.do === p)); if (s) slots();
    if (q) { $('askh').textContent = q[0]; $('askp').textContent = q[1]; $('askyes').textContent = q[2]; $('askno').focus(); }
  }
  const back = () => { const b = box.querySelector(`.tile[data-do="${page}"]`); turnTo('settings'); if (b) b.focus(); };
  all('.tile').forEach(b => { b.onclick = () => { const d = b.dataset.do; if (d === 'models') Turn.open('town1b'); else if (d === page) back(); else turnTo(d); }; });
  $('askyes').onclick = () => { const go = ASK[page][3]; M.close(); go(); }; $('askno').onclick = $('savesback').onclick = back;

  const day = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  let busy = false;
  async function slots(word = '') {
    const saving = page === 'save'; $('savesh').textContent = saving ? 'Save this battle' : 'Load a battle'; $('savesnote').textContent = word || 'Saves are kept in this browser, on this device.';
    let list; try { list = (await Saves.list()).filter(s => !s.auto || !saving && s.line); } catch { $('slots').replaceChildren(); $('savesnote').textContent = 'This browser will not let the game keep saves. A private window can be the cause.'; return; }
    $('slots').replaceChildren(...list.map(s => {
      const li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('span'); t.innerHTML = '<b></b><small></small>'; t.firstChild.textContent = s.line || 'Empty'; t.lastChild.textContent = !s.line ? `Slot ${s.slot}` : s.stale ? 'From an older version of the game: cannot be opened' : (s.auto ? 'Saved by itself, ' : '') + day(s.when);
      b.className = 'bevel'; b.textContent = saving ? 'Save' : 'Load'; b.disabled = !saving && (!s.line || s.stale); let sure = !saving || !s.line;
      b.onclick = async () => { if (busy) return; if (!sure) { sure = true; b.textContent = 'Replace?'; return; } busy = true; try { if (saving) { await Saves.put(s.slot, match.save()); kept = s.slot; await slots('Saved.'); $('slots').children[s.slot - 1].querySelector('button').focus(); } else { const old = await Saves.get(s.slot); M.close(); match.load({ ...old, slot: s.slot }); } } catch (e) { console.error(e); $('savesnote').textContent = saving ? 'That did not work. The browser may be out of space.' : 'That save could not be opened.'; } busy = false; };
      li.append(t, b); return li;
    }));
  }
  // The start screen offers what was saved, so that a battle can be taken up after closing the page.
  const DISC = $('quicksave').innerHTML, GLASS = $('timebox').firstElementChild.outerHTML.replace('<svg', '<svg class="glass"');
  async function carry() {
    let list = []; try { list = (await Saves.list()).filter(s => s.line && !s.stale); } catch {} $('carry').hidden = !list.length;
    for (const [id, auto] of [['last', true], ['kept', false]]) {
      const own = list.filter(s => s.auto === auto).sort((a, b) => b.when - a.when); $(id + 'box').hidden = !own.length;
      $(id + 'row').replaceChildren(...own.map(s => { const b = document.createElement('button'); b.className = 'quiet bevel'; b.innerHTML = (auto ? GLASS : DISC) + '<span><b></b><small></small></span>'; b.querySelector('b').textContent = s.line; b.querySelector('small').textContent = day(s.when); b.onclick = async () => { if (busy) return; busy = true; try { match.load({ ...await Saves.get(s.slot), slot: s.slot }); } catch (e) { console.error(e); b.textContent = 'Could not be opened'; b.disabled = true; } busy = false; }; return b; }), ...Array.from({ length: 3 - own.length }, () => Object.assign(document.createElement('i'), { textContent: 'Empty' })));
    }
  }
  // The little disc in the top bar: one click saves into this battle's own place, or the first empty one. With all three taken
  // by other battles, the menu asks which to replace.
  $('quicksave').onclick = async e => {
    e.currentTarget.blur(); if (busy || !match.on || M.shown) return; busy = true;
    try { let slot = kept; if (!slot) { const free = (await Saves.list()).find(s => !s.auto && !s.line); slot = free ? free.slot : 0; } if (slot) { await Saves.put(slot, match.save()); kept = slot; match.say('Battle saved. Open it again from the first screen, or under Load.'); } else { M.open(); turnTo('save'); $('savesnote').textContent = 'All three places are taken. Pick one to replace.'; } } catch (x) { console.error(x); match.say('That did not save. The browser may be out of space.', true); } busy = false;
  };
  M.carry = carry;

  // ---- diplomacy ----
  const STAND = ['Enemy', 'Neutral', 'Friendly'], clockOf = t => `${Math.floor(t / 1200)}:${String(Math.floor(t / 20) % 60).padStart(2, '0')}`;
  let answer = '';
  function talks() {
    const i = match.info, now = i[29], will = i[35], they = `The ${foe()}`; all('.foename').forEach(e => { e.textContent = they; }); all('.foearms').forEach(c => match.arms(c));
    all('.standing').forEach(e => { e.textContent = STAND[now]; e.dataset.now = now; }); $('peaceleft').textContent = now ? `Peace holds for ${clockOf(i[30])}` : 'You are at war';
    all('#stances button').forEach((b, k) => { b.setAttribute('aria-checked', k === now); b.classList.toggle('on', k === now); b.tabIndex = k === now ? 0 : -1; });
    $('answer').textContent = answer || (now === 2 ? 'Friends renew the peace by themselves as long as goodwill stays above half.' : will === 2 ? 'They think well of you, and would be your friends.' : now === 1 ? 'Gifts and trade build goodwill. At half they would be your friends.' : will ? 'They would agree to a truce.' : 'They think they can beat you, and would refuse a truce. Gifts may change their mind.');
    $('goodwill').value = i[31]; $('goodwill').textContent = i[31] + '%'; all('#gifts button').forEach((b, r) => { b.disabled = ours(r) < 100; });
  }
  all('#stances button').forEach((b, k) => {
    b.onclick = () => { if (k === match.info[29]) return; const c = match.order(15, k); answer = c ? `They refuse. ${k === 2 ? 'You need more goodwill to be friends.' : match.info[31] ? 'They need more goodwill, or time to forget.' : 'Gifts may change their mind.'}` : k === 0 ? 'War! They will need time to gather their army, and will not forget this soon.' : k === 1 ? 'Agreed: five minutes of truce. Nobody attacks.' : 'Agreed: friends for ten minutes, and better prices.'; Snd.play(c ? 'no' : k ? 'built' : 'horn'); talks(); };
    b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); all('#stances button')[(k + d + 3) % 3].focus(); } };
  });
  $('gifts').innerHTML = RES.map(r => `<button class="bevel" aria-label="Send 100 ${r}">${pic(r)}100</button>`).join('');
  all('#gifts button').forEach((b, r) => { b.onclick = () => { if (match.order(17, r)) return Snd.play('no'); answer = `The ${foe()} thank you for the ${RES[r]}.`; Snd.play('built'); talks(); if (b.disabled) (all('#gifts button').find(x => !x.disabled) || $('resume')).focus(); }; });

  // ---- trade ----
  const deal = { give: 1, get: 2, lots: 1 }; let bargain = '';
  for (const side of ['give', 'get']) $(side).innerHTML = RES.map(r => `<button class="bevel" aria-label="${r}">${pic(r)}<span>${r[0].toUpperCase() + r.slice(1)}</span></button>`).join('');
  $('lots').innerHTML = [1, 2, 5].map(n => `<button class="bevel">${n * 100}</button>`).join('');
  function market() {
    const i = match.info, war = !i[29], back = deal.lots * i[36], short = ours(deal.give) < deal.lots * 100, lack = theirs(deal.get) < back + 50; $('tradewar').hidden = !war; $('tradepeace').hidden = war;
    for (const [side, other] of [['give', 'get'], ['get', 'give']]) all(`#${side} button`).forEach((b, r) => { b.setAttribute('aria-pressed', deal[side] === r); b.classList.toggle('on', deal[side] === r); b.onclick = () => { if (deal[other] === r) deal[other] = deal[side]; deal[side] = r; bargain = ''; market(); }; });
    all('#lots button').forEach((b, k) => { const n = [1, 2, 5][k]; b.setAttribute('aria-pressed', deal.lots === n); b.classList.toggle('on', deal.lots === n); b.onclick = () => { deal.lots = n; bargain = ''; market(); }; });
    RES.forEach((r, k) => { $('have-' + r).textContent = ours(k); $('their-' + r).textContent = war ? '?' : theirs(k); });
    $('dotrade').disabled = war || short || lack; $('dotrade').textContent = `Trade ${deal.lots * 100} ${RES[deal.give]} for ${back} ${RES[deal.get]}`;
    $('tradenote').textContent = short ? `You do not have ${deal.lots * 100} ${RES[deal.give]}.` : lack ? `The ${foe()} cannot spare that much ${RES[deal.get]}.` : bargain || (i[29] === 2 ? 'Friends give 80 for every 100.' : 'They give 60 for every 100. Friends give 80.');
  }
  $('dotrade').onclick = () => { if (match.order(16, deal.give, deal.get, deal.lots)) Snd.play('no'); else { bargain = 'Done. The goods have changed hands.'; Snd.play('built'); } market(); if ($('dotrade').disabled) $('resume').focus(); };
  $('totalks').onclick = () => { go('talks'); all('#stances button').find(b => b.tabIndex === 0).focus(); };

  // ---- scores ----
  function tally() {
    const [a, b] = Scores.both(), i = match.info, rows = [['Score', a.score, b.score], ['Age', a.age, b.age], ['Enemies killed', i[11], i[12]], ['Buildings razed', i[16], i[19]], ['People trained', i[17], i[20]], ['Resources gathered', i[18], i[21]]];
    $('breakdown').innerHTML = `<tr><th></th><th>You, the ${match.us}</th><th>The ${foe()}</th></tr>` + rows.map((r, k) => `<tr${k ? '' : ' class="sum"'}><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
  }

  // ---- tabs ----
  const tabs = all('[role=tab]'), DRAW = { talks, trade: market, scores: tally };
  function go(name) { tab = name; answer = bargain = ''; if (page !== 'settings') turnTo('settings'); tabs.forEach(b => { const on = b.dataset.tab === name; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('tab-' + b.dataset.tab).classList.toggle('away', !on); }); if (DRAW[name]) DRAW[name](); box.scrollTop = 0; }
  tabs.forEach((b, k) => { b.onclick = () => go(b.dataset.tab); b.onkeydown = e => { const to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); const n = tabs[(to + tabs.length) % tabs.length]; go(n.dataset.tab); n.focus(); }; });

  M.open = () => { if (M.shown || !match.on) return; from = document.activeElement; M.shown = true; $('menuline').textContent = match.line; match.hold(true); note(''); tellAuto(); turnTo('settings'); go('game'); box.hidden = false; $('resume').focus({ focusVisible: false }); };
  M.close = () => { if (!M.shown) return; M.shown = false; asking = null; labels(); box.hidden = true; match.hold(false); if (from && from !== $('menubtn') && from !== document.body) from.focus(); else $('view').focus(); };
  $('resume').onclick = M.close; $('menubtn').onclick = M.open; $('halt').onclick = e => { e.currentTarget.blur(); match.pause(); }; $('scores').onclick = e => { M.flip('scores'); e.currentTarget.blur(); };
  let down = null; box.onpointerdown = e => { down = e.target; }; box.onclick = e => { if (e.target === box && down === box) M.close(); };
  addEventListener('keydown', e => { // keep every key from the game underneath
    if (!M.shown) return;
    if (asking) { e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return; if (e.key === 'Escape') { asking = null; labels(); } else bind(e.key); return; }
    if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) { if (page === 'settings') M.close(); else back(); } }
    else if (e.key === 'Tab') { const f = all('button,input').filter(b => !b.disabled && b.tabIndex >= 0 && b.checkVisibility({ visibilityProperty: true })), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { const a = M.action(e.key); if (a === 'sound' || a === 'scores') { e.preventDefault(); M.flip(a); } }
    // The tabs and the stances listen for arrows themselves; nothing goes on to the battle.
    e.fromMenu = true;
  }, true);

  for (const k in DIALS) show(k); for (const k in SWITCHES) turn(k, set[k]); labels(); note(''); carry();
  return M;
})();
