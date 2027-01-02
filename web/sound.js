// Sound, all of it computed here: no recordings. Blows, voices and drums are worked out sample by sample the first time
// they are wanted, a few variants of each, and then played back placed left or right and near or far.
// Music and the roar of the fight follow how hard the fighting is.
'use strict';
const Snd = (() => {
  const TAU = Math.PI * 2, R = Math.random, between = (a, b) => a + R() * (b - a);
  let rate = 44100;

  // ---- building blocks: each adds to a run of samples ----
  const blank = len => new Float32Array(Math.ceil(len * rate));
  // A ringing body: partials that are not in tune with each other, as in struck metal, the high ones dying first.
  function ring(d, at, f, parts, len, vol) {
    for (const [m, v, k] of parts) { const w = TAU * f * m / rate, i0 = at * rate | 0, n = Math.min(d.length - i0, len * k * rate | 0), ph = R() * TAU; if (f * m > rate * .45) continue; for (let i = 0; i < n; i++) { const u = i / n; d[i0 + i] += Math.sin(w * i + ph) * v * vol * Math.min(1, i / 30) * (1 - u) ** 3; } }
  }
  // Noise through a band-pass filter that can slide from one pitch to another.
  function hiss(d, at, len, f0, f1, q, vol, rise = .002, fade = 2) {
    const i0 = at * rate | 0, n = Math.min(d.length - i0, len * rate | 0); let lo = 0, band = 0;
    for (let i = 0; i < n; i++) { const u = i / n, k = 2 * Math.sin(Math.PI * Math.min(.16, f0 * (f1 / f0) ** u / rate)), x = R() * 2 - 1; lo += k * band; band += k * (x - lo - band / q); d[i0 + i] += band * vol * Math.min(1, i / (rise * rate)) * (1 - u) ** fade; }
  }
  // A skin or a body struck: a tone that drops as it dies.
  function thump(d, at, len, f0, f1, vol) { const i0 = at * rate | 0, n = Math.min(d.length - i0, len * rate | 0); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += TAU * (f1 + (f0 - f1) * Math.exp(-u * 9)) / rate; d[i0 + i] += Math.sin(ph) * vol * Math.min(1, i / 60) * (1 - u) ** 2.5; } }
  // A voice: a buzzing throat heard through the shape of a mouth. pitch: [time 0..1, Hz] points. vowels: from, to.
  const VOWEL = { a: [760, 1200, 2550], e: [530, 1800, 2500], o: [480, 860, 2400], u: [380, 950, 2250], i: [320, 2150, 2900] };
  function voice(d, at, len, pitch, from, to, vol, rough = .3, breath = .12) {
    const i0 = at * rate | 0, n = Math.min(d.length - i0, len * rate | 0), size = between(.92, 1.1), st = [0, 0, 0, 0, 0, 0]; let ph = 0, shake = 0, k = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n; while (k < pitch.length - 2 && u > pitch[k + 1][0]) k++; const [a, fa] = pitch[k], [b, fb] = pitch[k + 1], f = fa + (fb - fa) * Math.min(1, (u - a) / (b - a));
      shake += (R() * 2 - 1 - shake) * .02; ph += f * (1 + shake * rough) / rate; const saw = 1 - 2 * (ph % 1), x = saw * (1 - rough * .5 * (Math.floor(ph) % 2)) + (R() * 2 - 1) * breath * 3; let y = 0;
      for (let j = 0; j < 3; j++) { const F = (VOWEL[from][j] + (VOWEL[to][j] - VOWEL[from][j]) * u) * size, c = 2 * Math.sin(Math.PI * F / rate); st[j * 2] += c * st[j * 2 + 1]; st[j * 2 + 1] += c * (x - st[j * 2] - st[j * 2 + 1] * (.1 + j * .04)); y += st[j * 2 + 1] * [.5, .4, .22][j]; }
      d[i0 + i] += y * vol * Math.min(1, i / (.018 * rate)) * Math.min(1, (1 - u) * 5) * (1 - u * .4);
    }
  }
  const BLADE = [[1, 1, 1], [1.51, .8, .85], [2.32, .7, .7], [3.17, .55, .5], [4.46, .4, .38], [5.83, .3, .25]];
  const shout = (d, at, vol, deep = 1) => { const f = between(150, 215) * deep, [a, b] = [['a', 'a'], ['e', 'a'], ['a', 'o'], ['o', 'a']][R() * 4 | 0]; voice(d, at, between(.32, .6), [[0, f * .9], [.2, f * 1.45], [.6, f * 1.3], [1, f * .8]], a, b, vol, .5, .2); };

  // ---- the cues: [seconds, variants, how loud, painter] ----
  const CUES = {
    // Blade on blade, with a scrape as they part; a blade in cloth and mail; an axe in timber.
    clash: [.75, 7, .5, d => { const f = between(1050, 1900); hiss(d, 0, .035, 5200, 3000, 1, 1.1); ring(d, 0, f, BLADE, .62, .19); ring(d, .004, f * between(1.06, 1.2), BLADE, .42, .13); thump(d, 0, .07, 260, 120, .4); if (R() < .45) hiss(d, .05, .26, 3000, 6800, 5, .3, .06, 1.4); }],
    hack: [.35, 6, .75, d => { hiss(d, 0, .11, 1500, 380, 1.1, 1); thump(d, 0, .15, between(170, 220), 62, .8); if (R() < .6) ring(d, .005, between(1900, 2600), BLADE, .14, .06); }],
    cleave: [.95, 5, .8, d => { hiss(d, 0, .15, 500, 2400, 1.6, .5, .1, .8); hiss(d, .11, .05, 4600, 2200, 1, 1.1); ring(d, .11, between(620, 860), BLADE, .8, .2); thump(d, .11, .26, 180, 48, 1); }],
    wall: [.5, 6, .8, d => { hiss(d, 0, .05, 2300, 900, 1.5, 1); thump(d, 0, .16, 240, 85, .9); ring(d, 0, between(260, 360), [[1, 1, 1], [2.1, .6, .6], [3.4, .4, .4]], .15, .28); for (let i = 0; i < 4; i++) hiss(d, between(.05, .3), .02, between(1400, 3200), 1200, 3, .4); }],
    // The string slaps, the shaft flies off.
    bow: [.45, 6, .5, d => { thump(d, 0, .11, between(210, 260), 115, .7); ring(d, 0, between(150, 185), [[1, 1, 1], [2, .5, .7], [3, .35, .5]], .17, .3); hiss(d, 0, .02, 3200, 1800, 1, .7); hiss(d, .02, .3, 3600, 1500, 2.2, .5, .03, 1.4); }],
    crossbow: [.45, 5, .55, d => { hiss(d, 0, .025, 2700, 1400, 1, 1.2); ring(d, 0, between(520, 640), BLADE, .12, .16); thump(d, 0, .13, 300, 90, .9); hiss(d, .015, .24, 4300, 1900, 2.5, .45, .02, 1.4); }],
    sling: [.4, 5, .45, d => { hiss(d, 0, .17, 500, 1700, 2.4, .8, .1, .5); hiss(d, .16, .02, 3600, 2300, 1, 1.2); hiss(d, .17, .2, 1900, 900, 2.5, .4); }],
    thud: [.3, 6, .55, d => { hiss(d, 0, .04, 1900, 700, 1.2, .9); thump(d, 0, .12, between(190, 250), 80, .8); ring(d, .01, between(120, 150), [[1, 1, 1], [2.3, .5, .6]], .22, .22); }],
    stone: [.25, 5, .5, d => { ring(d, 0, between(900, 1500), [[1, 1, 1], [1.7, .7, .6], [2.9, .5, .4]], .06, .4); hiss(d, 0, .05, 1700, 700, 1.2, .8); thump(d, 0, .1, 170, 70, .6); }],
    cry: [.75, 8, .3, d => shout(d, 0, .5)],
    die: [1.2, 9, .36, d => { const f = between(135, 215), len = between(.45, 1); voice(d, 0, len, [[0, f * 1.2], [.15, f * 1.5], [.5, f], [1, f * .5]], ['a', 'o', 'e'][R() * 3 | 0], 'u', .5, .7, .3); hiss(d, len * .8, .1, 500, 200, 1, .5); thump(d, len * .8, .2, 120, 45, .6); }],
    dieher: [1.1, 5, .3, d => { const f = between(290, 390), len = between(.45, .85); voice(d, 0, len, [[0, f], [.2, f * 1.4], [.6, f * 1.1], [1, f * .6]], 'a', 'e', .5, .4, .25); thump(d, len * .85, .18, 120, 45, .5); }],
    // A horse screams, or a few of them set off.
    whinny: [1.3, 5, .3, d => { const f = between(620, 800), len = between(.8, 1.1), run = []; for (let i = 0; i <= 18; i++) { const u = i / 18; run.push([u, f * (1 + .9 * Math.sin(Math.min(1, u * 2.4) * 1.6) - .95 * u) * (i & 1 ? 1.13 : .92)]); } voice(d, 0, len, run, 'i', 'a', .5, .45, .3); hiss(d, len, .16, 900, 420, 1.2, .6, .02); }],
    hooves: [.95, 5, .5, d => { for (let i = 0; i < 9; i++) { const t = (i / 3 | 0) * .27 + i % 3 * .075 + between(0, .012), v = i % 3 === 2 ? 1 : .65; thump(d, t, .08, between(150, 200), 72, v); hiss(d, t, .025, 1300, 500, 1.2, .5 * v); } }],
    // A catapult or trebuchet lets go: the catch, the arm round, and the beam thumping into its stop.
    fling: [1.1, 4, .8, d => { hiss(d, 0, .04, 2600, 1500, 1.4, .9); hiss(d, .03, .3, 260, 900, 1.3, 1, .12, .8); thump(d, .24, .3, 130, 45, 1.1); hiss(d, .24, .09, 900, 400, 1.2, .8); for (let i = 0; i < 4; i++) hiss(d, .4 + i * .1, .05, between(700, 1100), 500, 5, .35 - i * .07); }],
    boulder: [1.2, 4, .95, d => { thump(d, 0, .5, 110, 30, 1.3); hiss(d, 0, .3, 700, 160, .9, 1.1, .005, 1.2); for (let i = 0; i < 9; i++) { const t = between(.04, .7); hiss(d, t, .04, between(900, 2400), 600, 2, .45 * (1 - t)); } }],
    // A cannon: the crack, the boom under it, and its echo rolling away over the fields.
    cannon: [2.4, 4, 1, d => { hiss(d, 0, .05, 4200, 900, .8, 1.5, .001); thump(d, 0, .6, 120, 26, 1.8); hiss(d, .01, .5, 1100, 120, .7, 1.5, .003, 1.4); for (let i = 0; i < 4; i++) hiss(d, .35 + i * .34, .4, 260 - i * 35, 80, .9, .34 - i * .07, .08, 1.3); thump(d, .42, .6, 70, 30, .45); }],
    javelin: [.45, 5, .4, d => { hiss(d, 0, .3, 700, 2100, 2.2, .8, .05, 1.2); thump(d, 0, .07, 210, 110, .3); }],
    ram: [.9, 4, .9, d => { thump(d, 0, .42, 105, 36, 1.3); hiss(d, 0, .07, 1300, 420, 1, 1); ring(d, 0, between(240, 300), [[1, 1, 1], [2.3, .5, .5]], .22, .25); for (let i = 0; i < 5; i++) hiss(d, between(.05, .4), .04, between(700, 1900), 500, 2, .3); hiss(d, .5, .16, 520, 700, 8, .18, .05); }],
    crash: [2.6, 3, 1, d => { hiss(d, 0, 1.6, 340, 90, .8, 1.4, .03, 1.6); thump(d, 0, .7, 95, 30, 1.2); thump(d, .28, .6, 80, 28, 1); for (let i = 0; i < 26; i++) { const t = between(0, 1.7) ** 1.2; hiss(d, t, between(.02, .08), between(500, 2600), 400, 2, between(.2, .7) * (1 - t / 2.6)); if (i % 3 === 0) thump(d, t, .12, between(150, 300), 80, .35); } }],
    heal: [1.8, 3, .22, d => { const f = [392, 440, 523.25][R() * 3 | 0]; [1, 1.5, 2].forEach((m, i) => ring(d, i * .09, f * m, [[1, 1, 1], [2.01, .3, .7], [3.9, .1, .3]], 1.5, .3)); }],
    // A line of plainsong, low and far off.
    chant: [1.9, 4, .2, d => { const f = [130.8, 146.8, 164.8, 174.6][R() * 4 | 0]; for (const m of [1, 1.5]) voice(d, 0, 1.6, [[0, f * m], [.35, f * m], [.45, f * m * 1.122], [.75, f * m], [1, f * m]], 'o', 'a', .5 / m, .12, .1); }],
    snare: [.24, 6, .55, d => { thump(d, 0, .12, 290, 185, .7); hiss(d, 0, .17, 2800, 2200, .8, .8, .001, 2.4); }],
    tom: [1.1, 4, 1, d => { thump(d, 0, 1, between(118, 126), 54, 1.1); hiss(d, 0, .03, 900, 400, 1, .8); hiss(d, 0, .4, 160, 90, 1, .8); }],
    tap: [.4, 4, .55, d => { thump(d, 0, .3, 210, 112, .8); hiss(d, 0, .02, 1800, 900, 1, .6); }],
    chop: [.25, 5, .55, d => { hiss(d, 0, .05, 1500, 600, 1.5, 1); thump(d, 0, .1, 230, 95, .7); ring(d, 0, between(330, 430), [[1, 1, 1], [2.4, .5, .5]], .08, .3); }],
    pick: [.3, 5, .3, d => { ring(d, 0, between(2100, 2700), BLADE, .2, .2); hiss(d, 0, .04, 3300, 1600, 1.2, .9); }],
    hammer: [.22, 5, .45, d => { hiss(d, 0, .03, 2300, 1000, 1.4, 1); ring(d, 0, between(480, 640), [[1, 1, 1], [2.7, .4, .5]], .09, .35); thump(d, 0, .07, 280, 130, .5); }],
    fell: [1.3, 3, .8, d => { for (let i = 0; i < 7; i++) hiss(d, i * i * .009, .03, between(700, 1600), 500, 2, .7); hiss(d, .25, .8, 1500, 500, .8, .5, .3, 1.2); hiss(d, .7, .4, 320, 110, .8, 1.1); thump(d, .7, .35, 100, 38, 1); }],
    cluck: [.6, 5, .16, d => { let t = 0; for (let i = 0; i < 3 && t < .45; i++) { const f = between(560, 760); voice(d, t, .07, [[0, f], [.4, f * 1.5], [1, f * .8]], 'a', 'e', .6, .3, .1); t += between(.1, .17); } }],
    quack: [.5, 3, .16, d => { for (let i = 0; i < 3; i++) voice(d, i * .15, .11, [[0, 330], [.3, 390], [1, 270]], 'a', 'e', .6 - i * .13, .7, .2); }],
    grunt: [.45, 3, .24, d => { for (let i = 0; i < 2; i++) voice(d, i * .2, .15, [[0, 95], [.4, 130], [1, 75]], 'o', 'u', .8, 1.1, .4); }],
    splash: [.7, 3, .2, d => { hiss(d, 0, .5, 1900, 500, .8, .8, .02, 1.6); thump(d, 0, .16, 190, 70, .5); for (let i = 0; i < 6; i++) hiss(d, .12 + i * .06, .05, between(1500, 3000), 900, 3, .35); }],
    bark: [.55, 4, .26, d => { for (let i = 0; i < 2; i++) { const f = between(270, 330); voice(d, i * .24, .14, [[0, f], [.3, f * 1.9], [1, f * .7]], 'a', 'o', .8, .8, .35); hiss(d, i * .24, .08, 1200, 700, 1, .4); } }],
    cheer: [3.2, 1, .5, d => { for (let i = 0; i < 26; i++) shout(d, between(0, 1.4), between(.08, .2), between(.85, 1.5)); for (let i = 0; i < 26; i++) voice(d, between(.9, 1.6), between(.9, 1.4), [[0, between(170, 300)], [.3, between(260, 380)], [1, between(150, 240)]], 'e', 'a', between(.05, .13), .4, .3); }],
    // Six seconds of a crowd in a fight, to go round and round: far voices, feet, and iron.
    roar: [6, 1, .5, d => { for (let i = 0; i < 44; i++) shout(d, between(0, 5.3), between(.05, .16), between(.75, 1.15)); for (let i = 0; i < 24; i++) ring(d, between(0, 5.6), between(900, 2300), BLADE, .3, between(.01, .035)); for (let i = 0; i < 60; i++) thump(d, between(0, 5.8), .12, between(80, 130), 45, between(.08, .2)); hiss(d, 0, 6, 300, 300, .7, .12, .4, 0); const n = .4 * rate | 0; for (let i = 0; i < n; i++) { const u = i / n; d[i] *= u; d[d.length - 1 - i] *= u; } }],
  };

  // ---- the desk: dry sound and echo, music on its own, and a limiter at the end so that a big battle does not crackle ----
  let ac = null, out, dry, wet, music, bed, peace, band = null, scored = true, on = true, live = 0, stereo = true; const level = { all: 1, battle: 1, work: 1, calls: 1, music: 1 }, banks = {}, last = {}; // calls: horns, bells and small signals
  const WORK = new Set(['quack', 'grunt', 'splash', 'chop', 'pick', 'hammer', 'fell', 'cluck', 'bark']);
  function bank(n) {
    if (banks[n]) return banks[n]; const [len, many, , paint] = CUES[n], full = rate; if (len > 3) rate /= 2; // crowds are long, far off and dull: half the work will do
    banks[n] = Array.from({ length: many }, () => { const d = blank(len); paint(d); let top = .001; for (const x of d) top = Math.max(top, Math.abs(x)); const b = ac.createBuffer(1, d.length, rate), c = b.getChannelData(0); for (let i = 0; i < d.length; i++) c[i] = d[i] / top * .9; return b; });
    rate = full; return banks[n];
  }
  const loud = () => on ? .62 * level.all ** 2 : 0; // squared, so that half way round sounds about half as loud
  const settle = () => { if (ac) out.gain.setTargetAtTime(loud(), ac.currentTime, .03); };
  function setup(ctx) {
    ac = ctx; rate = ac.sampleRate; for (const n in banks) delete banks[n]; const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const limit = ac.createDynamicsCompressor(); limit.threshold.value = -14; limit.knee.value = 12; limit.ratio.value = 8; limit.attack.value = .003; limit.release.value = .18; limit.connect(ac.destination);
    out = gain(loud(), limit); dry = gain(1, out); music = gain(.55, out); bed = gain(0, out);
    const hall = ac.createConvolver(), b = ac.createBuffer(2, rate * 1.5 | 0, rate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; y += (R() * 2 - 1 - y) * (.5 - .38 * u); d[i] = y * (1 - u) ** 4; } } hall.buffer = b; hall.connect(out); wet = gain(.55, hall); music.connect(wet);
    peace = gain(0, out); { const w = gain(.5, wet); peace.connect(w); } band = Tunes.band(ac, peace, (t, vol, low) => shot(low ? 'tom' : 'tap', { at: t, vol, pitch: low ? 1.5 : 1, pan: .1, to: peace }));
  }
  // Plays one variant. o: vol, pan -1..1, far 0..1 (dulls it and adds echo), pitch, at (context time), to (which channel).
  function shot(n, o = {}) {
    if (live > 44) return; const all = bank(n), s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), t = o.at || ac.currentTime, far = o.far || 0; let end = s;
    s.buffer = all[R() * all.length | 0]; s.playbackRate.value = (o.pitch || 1) * between(.94, 1.06); g.gain.value = CUES[n][2] * (o.vol ?? 1) * between(.82, 1) * (o.to ? 1 : level[WORK.has(n) ? 'work' : 'battle'] ** 2); p.pan.value = stereo ? Math.max(-1, Math.min(1, o.pan || 0)) : 0;
    if (far > .05) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 15000 * (1 - far) ** 2 + 900; s.connect(f); end = f; }
    end.connect(g).connect(p).connect(o.to || dry); if (!o.to) { const w = ac.createGain(); w.gain.value = .22 + far * .7; p.connect(w).connect(wet); } live++; s.onended = () => { live--; }; s.start(t);
  }

  // ---- notes, for the horn calls and the small signals ----
  const tone = (f, at, len, vol, type = 'triangle', to) => { vol *= level.calls ** 2; if (!vol) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(dry); o.start(t); o.stop(t + len + .02); };
  // A horn: two reeds a hair apart, opening up as the player leans in.
  function brass(f, t, len, vol, to = dry, bright = 5) {
    if (to === dry) vol *= level.calls ** 2; if (!vol) return;
    const g = ac.createGain(), k = ac.createBiquadFilter(); k.type = 'lowpass'; k.Q.value = 1; k.frequency.setValueAtTime(f * 1.5, t); k.frequency.linearRampToValueAtTime(f * bright, t + Math.min(.16, len * .4)); k.frequency.linearRampToValueAtTime(f * 2, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .05); g.gain.setValueAtTime(vol, t + Math.max(.05, len - .12)); g.gain.linearRampToValueAtTime(0, t + len); k.connect(g).connect(to); if (to === dry) g.connect(wet);
    for (const d of [.996, 1.004]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * d * .97, t); o.frequency.linearRampToValueAtTime(f * d, t + .06); o.connect(k); o.start(t); o.stop(t + len + .02); }
  }
  const SIGNALS = {
    built: () => { [392, 494, 587].forEach((f, i) => tone(f, i * .09, .3, .13)); }, ready: () => { tone(440, 0, .14, .1); tone(660, .1, .2, .1); },
    bell: () => { for (let i = 0; i < 4; i++) for (const [m, v] of [[.5, .08], [1, .2], [1.19, .08], [2.02, .1], [2.98, .06], [4.1, .03]]) tone(392 * m, i * .45, 1.6 / m + .3, v); },
    alarm: () => { const t = ac.currentTime; [[220, 0, .28], [330, .3, .28], [330, .6, .75]].forEach(([f, a, l]) => { brass(f, t + a, l, .17); brass(f / 2, t + a, l, .1); }); },
    horn: () => { const t = ac.currentTime; [[196, 0, .3], [294, .28, .3], [392, .56, 1.1]].forEach(([f, a, l]) => { brass(f, t + a, l, .16); brass(f * .75, t + a, l, .09); }); },
    ok: () => tone(520, 0, .06, .07), pick1: () => tone(380, 0, .07, .08), no: () => tone(150, 0, .16, .14, 'square', 110),
    win: () => { const t = ac.currentTime; [[294, 0, .2], [294, .2, .2], [294, .4, .2], [440, .6, .5], [392, 1.1, .25], [440, 1.35, .25], [587, 1.6, 1.4]].forEach(([f, a, l]) => { brass(f, t + a, l, .15); brass(f * .75, t + a, l, .09); }); shot('cheer', { at: t + .7 }); for (let i = 0; i < 6; i++) shot('tom', { at: t + .6 + i * .25, vol: .6 }); },
    lose: () => { const t = ac.currentTime; [330, 294, 247, 196].forEach((f, i) => brass(f / 2, t + i * .55, .75, .2, dry, 3)); shot('tom', { at: t + 1.7 }); shot('tom', { at: t + 2.4, vol: .7 }); },
  };

  // ---- battle music: drums first, then a low drone, then horns, as the fighting grows ----
  // Two bars of eight steps. 1 is a big drum, 2 a big one softly, 3 a small one.
  const BEATS = [['1...2...1...2.3.', '1...2.3.1..32...'], ['1.3.2.3.1.3.2.33', '1..31.3.1..32.33'], ['1.331.231.331233', '1.3123313.312333']];
  const TUNES = [[0, 0, 2, 3, , 2, 0, , 4, , 3, 2, 0, , , ,], [4, , 4, 5, 4, 3, 2, , 3, , 2, 0, 2, , , ,], [0, 2, 3, 4, , 4, 7, , 6, 4, 3, 4, 2, , 0, ,], [7, , 6, 4, 5, 4, 3, , 2, 3, 2, 0, 0, , , ,]], SCALE = [0, 2, 3, 5, 7, 9, 10, 12]; // Dorian on D
  const STEP = 60 / 104 / 2, note = k => 146.83 * 2 ** (SCALE[k] / 12);
  let heat = 0, step = 0, due = 0, quiet = true, beds = null, tune = 0, drums = 0;
  function compose(t) {
    const h = Math.min(1, heat), bar = step >> 4, level = h > .7 ? 2 : h > .35 ? 1 : 0, b = BEATS[level][bar % 2][step % 16], v = .3 + h * .6;
    if (b === '1') shot('tom', { at: t, vol: v, to: music }); else if (b === '2') shot('tom', { at: t, vol: v * .5, pitch: 1.3, to: music, pan: -.25 }); else if (b === '3') shot('tap', { at: t, vol: v * .7, to: music, pan: .3 });
    if (h > .3 && step % 16 === 0) { brass(73.42, t, STEP * 15, .1 + h * .07, music, 4); brass(110, t, STEP * 15, .05 + h * .05, music, 3); }
    if (step % 32 === 0) tune = (tune + 1 + (R() * 3 | 0)) % 4;
    if (h > .5 && bar % 4 < 2 && step % 2 === 0) { const line = TUNES[tune], i = step % 32 / 2, k = line[i]; if (k !== undefined) { let n = 1; while (i + n < 16 && line[i + n] === undefined) n++; brass(note(k), t, STEP * 2 * Math.min(n, 3) * .95, .07 + h * .06, music); if (h > .8) brass(note(k) * .75, t, STEP * 2 * Math.min(n, 3) * .95, .05, music); } }
    step++;
  }

  const GAP = { clash: 45, hack: 45, wall: 60, bow: 35, crossbow: 35, sling: 40, thud: 45, stone: 45, cry: 330, die: 90, dieher: 120, heal: 260, chant: 1500, snare: 0, ram: 90, fling: 90, boulder: 90, cannon: 70, javelin: 40 }, HOT = { clash: .035, hack: .03, cleave: .05, wall: .02, bow: .018, crossbow: .018, sling: .014, die: .09, dieher: .05, crash: .12 };
  return {
    start() { try { if (!ac) setup(new AudioContext()); ac.resume(); for (const n in CUES) setTimeout(() => { if (ac) bank(n); }, 200 + 60 * Object.keys(CUES).indexOf(n)); } catch { ac = null; } },
    // where: { vol, pan, far } from the page, or nothing for signals that come from no place.
    play(n, where) {
      if (HOT[n] && where) heat = Math.min(1.25, heat + HOT[n] * where.vol); if (!ac || !on || where && where.vol < .02) return;
      const t = performance.now(); if (t - (last[n] ?? -1e9) < (GAP[n] ?? 75)) return; last[n] = t; if (SIGNALS[n]) SIGNALS[n](); else shot(n, where);
    },
    // One beat of a drummer: a pattern of the small drum, a different one each time round.
    drum(where) { if (!ac || !on || where.vol < .02) return; const now = performance.now(); if (now - (last.drum ?? -1e9) < 700) return; last.drum = now; const t = ac.currentTime; for (const [k, v] of [[[0, 1], [.25, .5], [.5, .8], [.75, .5], [.875, .4]], [[0, 1], [.375, .5], [.5, .8], [.75, .7]]][drums++ % 2]) shot('snare', { ...where, vol: where.vol * v, at: t + k }); },
    // Called every frame: lets the battle cool, and writes the music a little ahead. calm: paused, or no match on.
    // match: a battle is on, paused or not. grown: the town has reached the second age, and the band with it.
    // scene: 'title', 'win' or 'lose' when there is no battle to play for.
    frame(dt, calm, match, grown, scene = '') {
      heat = Math.max(0, heat - dt / 1000 * (.035 + heat * .09)); if (!ac) return; const t = ac.currentTime, hush = calm || !on;
      if (!beds && banks.roar) { beds = ac.createBufferSource(); beds.buffer = bank('roar')[0]; beds.loop = true; beds.connect(bed); beds.start(); }
      bed.gain.setTargetAtTime(hush ? 0 : Math.min(.3, Math.max(0, heat - .12) * .38) * level.battle ** 2, t, .5); music.gain.setTargetAtTime(hush || !scored ? 0 : 1.12 * level.music ** 2, t, calm ? .12 : .4);
      // Peaceful tunes until the drums start, and while the game is stopped.
      const calmly = (match || scene) && on && scored && level.music > 0 && (calm || quiet && heat < .22); peace.gain.setTargetAtTime(calmly ? .8 * level.music ** 2 : 0, t, .3); if (calmly) band.play(t, grown, scene); else band.stop(t);
      if (hush) { quiet = true; return; } if (quiet) { if (heat < .22) return; quiet = false; step = 0; due = t + .08; } if (heat < .05 && step % 32 === 0) { quiet = true; return; }
      if (due < t - .3) due = t + .05; while (due < t + .15) { compose(due); due += STEP; }
    },
    calm() { heat = 0; quiet = true; },
    sound(v) { on = v; settle(); },
    volume(what, v) { level[what] = v; settle(); },
    stereo(v) { stereo = v; },
    music(v) { scored = v; if (v && band) band.now(); },
    // Lets the player hear what the music knob does.
    tuneUp() { if (band) band.now(); },
    get tune() { return band ? band.tune : ''; },
    hush(v) { if (ac) { if (v) ac.suspend(); else ac.resume(); } },
    get heat() { return heat; },
    // For tests: draw everything on a given context instead of the speakers.
    probe(ctx) { setup(ctx); live = -1e6; return { shot, compose, cues: Object.keys(CUES), signals: SIGNALS, set heat(v) { heat = v; }, STEP, bank, band, peace, music }; },
  };
})();
