// Age of Empires II-style score list over the battlefield. Scores button or F4.
// Loaded after game.js; reads its state through window.scoreState().
(() => {
  const $ = id => document.getElementById(id);
  const btn = document.createElement('button');
  btn.id = 'scores'; btn.className = 'bevel'; btn.textContent = 'Scores';
  btn.title = 'Show scores (F4)'; btn.setAttribute('aria-pressed', 'false');
  $('menu').prepend(btn);

  const box = document.createElement('div');
  box.id = 'scorebox'; box.hidden = true;
  box.style.cssText = 'position:fixed;right:12px;z-index:2;pointer-events:none;text-align:right;font-weight:800;font-size:19px;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 1px 3px #000,0 0 6px #000';
  document.body.append(box);

  const score = (gathered, kills, razed, trained, second) =>
    Math.floor(gathered / 10) + kills * 10 + razed * 50 + trained * 5 + (second ? 100 : 0);

  function paint() {
    const { info, playing, me } = window.scoreState();
    box.hidden = !on || !playing;
    if (box.hidden) return;
    // Sit just above the bottom bar (and the small-screen map), whatever their height.
    const map = $('map'), top = Math.min($('bar').getBoundingClientRect().top, map.getBoundingClientRect().top);
    box.style.bottom = `${innerHeight - top + 8}px`;
    // name, country, second age?, diplomacy to you, score, team
    const players = [
      ['You', me ? 'French' : 'British', info[6], 'Self', score(info[18], info[11], info[16], info[17], info[6]), '', '#fff6df'],
      ['Computer', me ? 'British' : 'French', info[10], 'Enemy', score(info[21], info[12], info[19], info[20], info[10]), '', '#ff6b52'],
    ].sort((a, b) => b[4] - a[4]);
    box.replaceChildren(...players.map(([name, country, second, diplomacy, points, team, color]) => {
      const row = document.createElement('div');
      row.style.color = color;
      row.textContent = [name, country, second ? 'II' : 'I', diplomacy, points, team].filter(v => v !== '').join(' - ');
      return row;
    }));
  }

  let on = false;
  const toggle = () => { on = !on; btn.setAttribute('aria-pressed', String(on)); paint(); };
  btn.addEventListener('click', toggle);
  addEventListener('keydown', e => { if (e.key === 'F4' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); toggle(); } });
  setInterval(paint, 500);
})();
