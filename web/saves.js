// Saved battles, kept in this browser. A save is the whole memory of the simulation, packed, and what the page needs besides.
'use strict';
// Slots 1 to 3 are the player's. The other three are the game's own, for the last three battles: menu.js fills the one that
// belongs to the battle under way every so often. Saves only take up room on disk, and none of the others is touched meanwhile.
const Saves = (() => {
  const SLOTS = [1, 2, 3, 0, 4, 5], isAuto = n => !n || n > 3, pipe = (data, by) => new Response(new Blob([data]).stream().pipeThrough(by)).arrayBuffer();
  // A save only fits the rules it was made with.
  const rules = (() => { let h = 2166136261; const s = window.REALM_WASM; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; })();
  let open = null;
  const db = () => open ||= new Promise((ok, no) => { const r = indexedDB.open('longbows', 1); r.onupgradeneeded = () => r.result.createObjectStore('saves'); r.onsuccess = () => ok(r.result); r.onerror = () => { open = null; no(r.error); }; });
  const run = async (mode, f) => { const t = (await db()).transaction('saves', mode), r = f(t.objectStore('saves')); return new Promise((ok, no) => { t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  return {
    SLOTS,
    // What is in each slot, without unpacking any of it.
    async list() { const all = await Promise.all(SLOTS.map(n => run('readonly', s => s.get(n)))); return all.map((v, i) => ({ slot: SLOTS[i], auto: isAuto(SLOTS[i]), line: v && v.line, when: v && v.when, stale: !!v && v.rules !== rules })); },
    // quick: without packing it, for when the page may be gone in a moment.
    async put(slot, game, quick) { const mem = quick ? game.mem : await pipe(game.mem, new CompressionStream('gzip')); await run('readwrite', s => s.put({ ...game, mem, quick: !!quick, rules, when: Date.now() }, slot)); },
    async drop(slot) { await run('readwrite', s => s.delete(slot)); },
    async get(slot) { const v = await run('readonly', s => s.get(slot)); if (!v || v.rules !== rules) throw new Error('This save cannot be opened'); if (!v.quick) v.mem = await pipe(v.mem, new DecompressionStream('gzip')); return v; },
  };
})();
