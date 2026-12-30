// Headless matches: AI plays both sides. Usage: node tools/simulate.mjs realm.wasm [seeds] [minutes] [verbose] [first seed] [map: 0 Two Rivers, 1 the Great River]
import fs from 'node:fs';
const [,, file, seeds = 8, mins = 40, verbose, from = 1, map = 0] = process.argv;
const mod = new WebAssembly.Module(fs.readFileSync(file));
for (let s = +from; s < +from + +seeds; s++) {
  const e = new WebAssembly.Instance(mod, {}).exports;
  e.__wasm_call_ctors?.();
  const h = e.game_new(s * 7919, 1, 0, +map), p = e.blood_alloc(400000, 16) >>> 0;
  const t0 = performance.now(); let worst = 0, feud = [0, 0], first = 0, r;
  try {
    for (let t = 0; t < mins * 1200; t += 20) {
      const a = performance.now(); e.game_step(h, 20); worst = Math.max(worst, (performance.now() - a) / 20);
      e.game_events(h, p, 6400); e.game_info(h, p, 25);
      r = [...new Int32Array(e.memory.buffer, p, 25)];
      if (r[6] && !feud[0]) feud[0] = r[0]; if (r[10] && !feud[1]) feud[1] = r[0];
      if (r[11] + r[12] && !first) first = r[0];
      if (verbose && r[0] % 1200 === 0) console.log(`  ${r[0] / 1200}m food ${r[1]} wood ${r[2]} gold ${r[3]} pop ${r[4]}/${r[5]} army ${r[14]} idle ${r[8]} | FR pop ${r[23]} bld ${r[13]} | k${r[11]} l${r[12]}`);
      if (r[7]) break;
    }
  } catch (x) { console.log('seed', s, 'TRAP at tick', r?.[0], x.message, x.stack.split('\n').slice(1, 6).join('\n')); continue; }
  const m = v => (v / 1200).toFixed(1) + 'm';
  console.log(`seed ${s} result ${['none', 'British', 'French'][r[7]]} at ${m(r[0])} feudal ${feud.map(m)} first blood ${m(first)} kills ${r[11]}/${r[12]} razed ${r[16]}/${r[19]} trained ${r[17]}/${r[20]} gathered ${r[18]}/${r[21]} ms/tick ${((performance.now() - t0) / r[0]).toFixed(3)} worst ${worst.toFixed(2)}`);
}
