// Saved battles, kept in this browser. A save is the whole memory of the simulation, packed, and what the page needs besides.
'use strict';
const Saves = (() => {
  const SLOTS = [1, 2, 3], pipe = (data, by) => new Response(new Blob([data]).stream().pipeThrough(by)).arrayBuffer();
  // A save only fits the rules it was made with.
  const rules = (() => { let h = 2166136261; const s = window.REALM_WASM; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; })();
  let open = null;
  const db = () => open ||= new Promise((ok, no) => { const r = indexedDB.open('longbows', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => ok(r.result); r.onerror = () => { open = null; no(r.error); }; });
  const run = async (mode, f) => { const t = (await db()).transaction('saves', mode), r = f(t.objectStore('saves')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    SLOTS,
    // What is in each slot, without unpacking any of it.
    async list() { const all = await Promise.all(SLOTS.map(n => run('readonly', s => s.get(n)))); return all.map((v, i) => ({ slot: SLOTS[i], line: v && v.line, when: v && v.when, stale: !!v && v.rules !== rules })); },
    async put(slot, game) { const mem = await pipe(game.mem, new CompressionStream('gzip')); await run('readwrite', s => s.put({ ...game, mem, rules, when: Date.now() }, slot)); },
    async get(slot) { const v = await run('readonly', s => s.get(slot)); if (!v || v.rules !== rules) throw new Error('This save cannot be opened'); v.mem = await pipe(v.mem, new DecompressionStream('gzip')); return v; },
  };
})();
