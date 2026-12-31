// The soundtrack: short tunes for lute, recorder, fiddle and small drum, written for this game and played by the browser
// as it goes. Seven sound while the town is at peace, one on the start screen, and one each for victory and defeat.
// sound.js decides when, and takes over with drums in a fight.
'use strict';
const Tunes = (() => {
  // A bar is a run of notes: name, octave, and length in eighths. r is a rest. chords: one to a bar.
  // beat: eighths a minute. pluck: which note of the chord the lute takes on each eighth, 0 the lowest, . for none.
  const BOOK = [
    { name: 'The Mill Stream', beat: 196, bar: 6, pluck: '0.2132', tap: '1..2.2',
      A: ['D4-2 F4-2 A4-2', 'G4-3 F4-1 E4-2', 'F4-2 D4-2 F4-2', 'E4-4 C4-2', 'D4-2 F4-2 A4-2', 'C5-3 B4-1 A4-2', 'G4-2 E4-2 C4-2', 'D4-6'], a: 'Dm C Dm C Dm F C Dm',
      B: ['A4-2 D5-2 D5-2', 'C5-3 B4-1 C5-2', 'A4-2 F4-2 A4-2', 'G4-4 E4-2', 'A4-2 D5-2 E5-2', 'F5-3 E5-1 D5-2', 'C5-2 A4-2 E4-2', 'D4-6'], b: 'Dm Am Dm C Dm Dm Am Dm' },
    { name: 'Harvest Round', beat: 250, bar: 6, pluck: '0.21.2', tap: '1.212.',
      A: ['G4-2 B4-1 D5-2 B4-1', 'C5-2 A4-1 F4-3', 'G4-2 B4-1 D5-1 E5-1 D5-1', 'B4-3 G4-3', 'E5-2 D5-1 C5-2 B4-1', 'A4-2 B4-1 C5-2 A4-1', 'B4-2 G4-1 A4-2 F4-1', 'G4-6'], a: 'G F G G C F G G',
      B: ['D5-2 D5-1 G5-2 F5-1', 'E5-2 C5-1 C5-3', 'D5-2 B4-1 C5-2 A4-1', 'B4-3 D5-3', 'G5-2 F5-1 E5-2 D5-1', 'C5-2 D5-1 E5-2 C5-1', 'D5-2 B4-1 A4-1 B4-1 A4-1', 'G4-6'], b: 'G C G G C C G G' },
    { name: 'Snow on the Road', beat: 138, bar: 8, pluck: '0.213.21', tap: '',
      A: ['A4-3 B4-1 C5-2 E5-2', 'D5-3 C5-1 B4-4', 'C5-3 D5-1 E5-2 C5-2', 'B4-6 r-2', 'A4-3 B4-1 C5-2 E5-2', 'F5-3 E5-1 D5-4', 'E5-2 C5-2 B4-2 G4-2', 'A4-8'], a: 'Am G C G Am Dm Em Am',
      B: ['E5-4 G5-2 E5-2', 'D5-3 E5-1 F5-4', 'E5-2 D5-2 C5-2 B4-2', 'C5-6 r-2', 'A4-2 C5-2 E5-4', 'D5-3 C5-1 A4-4', 'G4-2 A4-2 B4-2 D5-2', 'A4-8'], b: 'C Dm Am C Am Dm G Am' },
    { name: 'Market Day', beat: 224, bar: 8, pluck: '0.2.1.2.', tap: '1.2.1.22',
      A: ['C5-1 D5-1 E5-2 G5-2 E5-2', 'D5-1 E5-1 F5-2 D5-4', 'E5-1 D5-1 C5-2 D5-2 B4-2', 'C5-2 G4-2 C5-4', 'C5-1 D5-1 E5-2 G5-2 E5-2', 'D5-1 E5-1 F5-2 D5-4', 'E5-2 C5-2 D5-2 B4-2', 'C5-8'], a: 'C Dm G C C Dm C C',
      B: ['A4-2 C5-2 C5-1 B4-1 A4-2', 'B4-2 D5-2 D5-4', 'A4-2 D5-2 D5-1 C5-1 A4-2', 'C5-2 E5-2 E5-4', 'G5-2 E5-2 C5-2 E5-2', 'F5-2 D5-2 A4-2 D5-2', 'D5-1 E5-1 D5-1 C5-1 B4-2 G4-2', 'C5-8'], b: 'Am G Dm C C Dm G C' },
    { name: 'The Night Watch', beat: 124, bar: 8, pluck: '0...2.3.', tap: '',
      A: ['D5-4 C5-2 A4-2', 'A4-6 G4-2', 'Bb4-3 A4-1 G4-2 F4-2', 'A4-8', 'D5-4 F5-2 E5-2', 'C5-3 D5-1 A4-4', 'Bb4-2 G4-2 A4-2 E4-2', 'D4-8'], a: 'Dm F Gm Dm Dm F Gm Dm',
      B: ['F4-2 G4-2 A4-4', 'C5-3 Bb4-1 A4-4', 'G4-2 A4-2 Bb4-2 D5-2', 'C5-8', 'D5-2 E5-2 F5-4', 'E5-3 D5-1 C5-4', 'D5-2 A4-2 Bb4-2 G4-2', 'A4-2 F4-2 D4-4'], b: 'F F Gm C Dm C Gm Dm' },
    { name: 'Riders at Dawn', beat: 262, bar: 6, pluck: '0.12.1', tap: '1.21.2',
      A: ['G4-1 G4-1 D5-1 D5-2 B4-1', 'C5-2 B4-1 A4-3', 'F4-1 F4-1 C5-1 C5-2 A4-1', 'B4-2 A4-1 G4-3', 'G4-1 G4-1 D5-1 D5-2 B4-1', 'C5-2 D5-1 E5-3', 'D5-2 C5-1 A4-2 F4-1', 'G4-6'], a: 'G Am F G G C F G',
      B: ['D5-2 E5-1 F5-2 D5-1', 'E5-2 C5-1 G4-3', 'F5-2 D5-1 E5-2 C5-1', 'D5-6', 'B4-2 D5-1 G5-2 D5-1', 'E5-2 C5-1 E5-2 C5-1', 'A4-1 B4-1 C5-1 A4-2 F4-1', 'G4-6'], b: 'Dm C F G G C F G' },
    { name: 'Lanterns on the Wall', beat: 132, bar: 8, pluck: '0.2.3.2.', tap: '',
      A: ['E4-2 A4-2 C5-4', 'B4-3 A4-1 G4-4', 'A4-2 C5-2 E5-4', 'D5-3 C5-1 B4-4', 'C5-3 B4-1 A4-2 E4-2', 'F4-2 A4-2 C5-4', 'B4-2 G4-2 E4-2 G4-2', 'A4-8'], a: 'Am G Am G Am F Em Am',
      B: ['E5-4 D5-2 C5-2', 'D5-4 B4-4', 'C5-3 D5-1 E5-2 C5-2', 'A4-8', 'F4-2 A4-2 D5-4', 'C5-2 B4-2 G4-4', 'E4-2 G4-2 B4-2 D5-2', 'A4-8'], b: 'C G Am Am Dm C Em Am' },
  ];
  // For the start screen and the end of a battle.
  const SCENES = {
    title: { name: 'The Banner Raised', beat: 172, bar: 8, pluck: '0.2.1.23', tap: '1...2.22',
      A: ['D4-3 E4-1 F4-2 G4-2', 'A4-4 D5-4', 'C5-3 B4-1 A4-2 G4-2', 'A4-8', 'D5-3 C5-1 A4-2 F4-2', 'G4-3 A4-1 F4-2 D4-2', 'E4-2 F4-2 E4-2 C4-2', 'D4-8'], a: 'Dm Dm C Am Dm G C Dm',
      B: ['F4-2 A4-2 C5-4', 'D5-3 C5-1 A4-4', 'F5-3 E5-1 D5-2 C5-2', 'E5-8', 'D5-2 E5-2 F5-2 D5-2', 'C5-3 A4-1 G4-2 F4-2', 'G4-2 A4-2 E4-2 G4-2', 'D4-8'], b: 'F Dm F C Dm F C Dm' },
    win: { name: 'Home in Triumph', beat: 200, bar: 8, pluck: '0.2.1.2.', tap: '1.2.1.22',
      A: ['C4-2 E4-2 G4-2 C5-2', 'E5-3 D5-1 C5-4', 'D5-2 E5-2 F5-2 D5-2', 'G5-8', 'E5-3 F5-1 G5-2 E5-2', 'D5-2 C5-2 B4-2 G4-2', 'A4-2 B4-2 C5-2 D5-2', 'C5-8'], a: 'C C G G C G F C' },
    lose: { name: 'The Cold Hearth', beat: 108, bar: 8, pluck: '0...2...', tap: '',
      A: ['D5-4 C5-4', 'Bb4-4 A4-4', 'G4-3 A4-1 Bb4-2 G4-2', 'A4-8', 'F4-4 G4-2 A4-2', 'Bb4-3 A4-1 G4-4', 'F4-2 E4-2 D4-2 C4-2', 'D4-8'], a: 'Dm Gm Gm Dm F Gm C Dm' },
  };
  const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const midi = s => { const m = /^([A-G])(b?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + STEP[m[1]] - (m[2] ? 1 : 0); };
  // A chord as the lute holds it: root low, then fifth, octave and third above.
  const chord = c => { const m = /^([A-G]b?)(m?)$/.exec(c), root = midi(m[1] + '3') - (STEP[m[1][0]] > 5 ? 12 : 0); return [root, root + 7, root + 12, root + 12 + (m[2] ? 3 : 4)]; };
  // Written out once: for every eighth of a part, the note that starts there and its chord.
  const part = (bars, chords, size) => { const by = chords.split(' ').map(chord), out = []; bars.forEach((b, i) => { let at = i * size; for (const n of b.split(' ')) { const [name, len] = n.split('-'); out[at] = name === 'r' ? null : [midi(name), +len]; at += +len; } }); return { notes: out, chords: by, size: bars.length * size }; };
  const ready = t => ({ ...t, A: part(t.A, t.a, t.bar), B: t.B && part(t.B, t.b, t.bar) }), SET = BOOK.map(ready); for (const k in SCENES) SCENES[k] = ready(SCENES[k]);
  // Each tune goes round twice, the players changing places. The fiddle and drum come once the town has grown.
  const FORM = [['A', 'lute'], ['A', 'pipe'], ['B', 'pipe'], ['B', 'fiddle'], ['A', 'all'], ['B', 'all'], ['A', 'lute']];
  const FORMS = { title: [['A', 'pipe'], ['A', 'all'], ['B', 'fiddle'], ['B', 'all'], ['A', 'all']], win: [['A', 'pipe'], ['A', 'all'], ['A', 'all']], lose: [['A', 'fiddle'], ['A', 'pipe']] };

  // A band on one context. to: where it plays. tap(t, vol, low): the drum, borrowed from sound.js.
  function band(ac, to, tap) {
    const strings = {}, rate = ac.sampleRate; let song = null, order = [], turn = 0, i = 0, due = 0, wait = 0, grown = false, players = [], form = FORM, scene = '', played = false;
    // A plucked string: a burst of noise going round and round a loop the length of one wave, dulling as it goes.
    function string(m) {
      if (strings[m]) return strings[m]; const n = rate * 2.4 | 0, b = ac.createBuffer(1, n, rate), d = b.getChannelData(0), f = hz(m), size = rate / f - .5, whole = Math.floor(size), part = size - whole, loop = new Float32Array(whole + 1); let y = 0, k = 0, last = 0;
      for (let j = 0; j <= whole; j++) { y += (Math.random() * 2 - 1 - y) * .5; loop[j] = y; }
      for (let j = 0; j < n; j++) { const a = loop[k], b2 = loop[(k + 1) % loop.length], v = a * part + b2 * (1 - part), s = (v + last) * .5 * .9965; last = v; loop[k] = s; k = (k + 1) % loop.length; d[j] = v; }
      let top = .001; for (const x of d) top = Math.max(top, Math.abs(x)); for (let j = 0; j < n; j++) d[j] *= .9 / top * Math.min(1, (n - j) / (rate * .3)); return strings[m] = b;
    }
    const out = (vol, pan) => { const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = vol; p.pan.value = pan; g.connect(p).connect(to); return g; };
    const keep = (o, end) => { players.push(o); o.onended = () => { players = players.filter(x => x !== o); }; o.stop(end); };
    function lute(m, t, vol, pan = -.2) { const s = ac.createBufferSource(); s.buffer = string(m); s.connect(out(vol, pan)); s.start(t); keep(s, t + 2.4); }
    // Air through wood, with a tremble that comes in late on long notes.
    function pipe(m, t, len, vol) {
      const f = hz(m + 12), g = out(0, .25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol * .85, t + Math.max(.06, len - .07)); g.gain.linearRampToValueAtTime(0, t + len);
      const shake = ac.createOscillator(), by = ac.createGain(); shake.frequency.value = 5.1; by.gain.setValueAtTime(0, t); by.gain.linearRampToValueAtTime(len > .5 ? f * .006 : 0, t + len); shake.connect(by); shake.start(t); keep(shake, t + len);
      for (const [type, k, v] of [['sine', 1, 1], ['triangle', 1, .3], ['sine', 2, .1]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f * k * .985, t); o.frequency.linearRampToValueAtTime(f * k, t + .04); by.connect(o.frequency); a.gain.value = v; o.connect(a).connect(g); o.start(t); keep(o, t + len); }
    }
    // Bowed gut: a buzz with the edge taken off, leaning into each note.
    function fiddle(m, t, len, vol, pan = -.35) {
      const f = hz(m), g = out(0, pan), k = ac.createBiquadFilter(); k.type = 'lowpass'; k.frequency.value = Math.min(3200, f * 4.5); k.Q.value = .8; k.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.12, len * .4)); g.gain.setValueAtTime(vol, t + Math.max(.12, len - .1)); g.gain.linearRampToValueAtTime(0, t + len + .05);
      const shake = ac.createOscillator(), by = ac.createGain(); shake.frequency.value = 5.6; by.gain.value = f * .004; shake.connect(by); shake.start(t); keep(shake, t + len + .06);
      for (const q of [.998, 1.002]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * q; by.connect(o.frequency); o.connect(k); o.start(t); keep(o, t + len + .06); }
    }
    function next() { turn = i = 0; if (scene) { song = SCENES[scene]; form = FORMS[scene]; return; } form = FORM; if (!order.length) { order = SET.map((_, k) => k).sort(() => Math.random() - .5); if (SET[order[0]] === song) order.reverse(); } song = SET[order.shift()]; turn = i = 0; }
    // One eighth of the tune, at time t.
    function eighth(t) {
      const [p, who] = form[turn], P = song[p], all = who === 'all', e = 60 / song.beat, now = t + Math.random() * .012, bar = Math.floor(i / song.bar), k = i % song.bar, n = P.notes[i], held = P.chords[bar], finger = song.pluck[k];
      if (finger !== '.') lute(held[+finger], now, (k ? .13 : .2) * (who === 'lute' ? 1.1 : .9), -.3);
      if (n) { const len = n[1] * e; if (who === 'lute') lute(n[0], now, .34); if (who === 'pipe' || all) pipe(n[0], now, len * .94, .085); if (who === 'fiddle') { if (grown) fiddle(n[0], now, len, .075); else lute(n[0], now, .34); } }
      if (grown && all && k === 0) fiddle(held[1], now, song.bar * e * .97, .03); // the fiddle holds a note under the pipe
      if (grown && song.tap && (all || who === 'fiddle')) { const hit = song.tap[k]; if (hit !== '.') tap(now, hit === '1' ? .3 : .16, hit === '1'); }
      if (++i >= P.size) { i = 0; if (++turn >= form.length) { played = true; lute(P.chords.at(-1)[0], t + e * 1.5, .22); song = null; wait = 9 + Math.random() * 9; } }
    }
    return {
      // Writes the music a little ahead of time t. After a fight the players wait a moment, then start a fresh tune.
      // where: 'title', 'win' or 'lose', or nothing for the town at peace. The end of a battle is played once.
      play(t, old, where = '') { if (where !== scene) { this.stop(t); scene = where; played = false; due = 0; wait = where === 'title' ? .3 : where ? 3.6 : 1; } grown = old || !!scene; if (played && (scene === 'win' || scene === 'lose')) return; if (!song) { if (!due) due = t + wait; if (t < due) return; next(); due = t + .1; } if (due < t - .5) due = t + .05; while (song && due < t + .25) { eighth(due); due += song ? 60 / song.beat : 0; } if (!song) due = t + wait; },
      stop(t, after = 5) { if (!song && !players.length) return; song = null; due = 0; wait = after; for (const p of players) try { p.stop(t + 1.2); } catch {} },
      // Somebody is trying out the knob: no waiting for the next tune.
      now() { if (!song) { due = 0; wait = 0; } },
      get tune() { return song ? song.name : ''; }, get busy() { return players.length; }, pick(k) { song = SCENES[k] || SET[k]; form = FORMS[k] || FORM; turn = i = 0; }, lute, pipe, fiddle, eighth, get done() { return !song; }, set grown(v) { grown = v; },
    };
  }
  return { band, SET, SCENES, FORM, FORMS };
})();
