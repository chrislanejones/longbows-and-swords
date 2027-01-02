// Age of Empires II-style score list over the battlefield. The trophy button beside the map, or F4.
// Loaded after game.js; reads its state through window.scoreState().
const Scores = (() => {
  const $ = id => document.getElementById(id);
  const box = document.createElement('div');
  box.id = 'scorebox'; box.hidden = true;
  box.style.cssText = 'position:fixed;right:12px;z-index:2;pointer-events:none;text-align:right;font-weight:800;font-size:19px;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 1px 3px #000,0 0 6px #000';
  document.body.append(box);

  const score = (gathered, kills, razed, trained, age) =>
    Math.floor(gathered / 10) + kills * 10 + razed * 50 + trained * 5 + age * 100;

  function paint() {
    const { info, playing, me } = window.scoreState();
    box.hidden = !on || !playing;
    if (box.hidden) return;
    // Sit just above the bottom bar (and the small-screen map), whatever their height.
    const map = $('map'), top = Math.min($('bar').getBoundingClientRect().top, map.getBoundingClientRect().top);
    box.style.bottom = `${innerHeight - top + 8}px`;
    // name, country, age, diplomacy to you, score, team
    const players = [
      ['You', me ? 'French' : 'British', info[6], 'Self', score(info[18], info[11], info[16], info[17], info[6]), '', '#fff6df'],
      ['Computer', me ? 'British' : 'French', info[10], ['Enemy', 'Neutral', 'Friendly'][info[29]], score(info[21], info[12], info[19], info[20], info[10]), '', '#ff6b52'],
    ].sort((a, b) => b[4] - a[4]);
    box.replaceChildren(...players.map(([name, country, second, diplomacy, points, team, color]) => {
      const row = document.createElement('div');
      row.style.color = color;
      row.textContent = [name, country, ['I', 'II', 'III', 'IV'][second], diplomacy, points, team].filter(v => v !== '').join(' - ');
      return row;
    }));
  }

  let on = false;
  setInterval(paint, 500);
  return {
    show(v) { on = v; paint(); },
    // Both sides for the menu: the player first.
    both() { const { info } = window.scoreState(), age = v => ['First', 'Second', 'Third', 'Fourth'][v]; return [{ score: score(info[18], info[11], info[16], info[17], info[6]), age: age(info[6]) }, { score: score(info[21], info[12], info[19], info[20], info[10]), age: age(info[10]) }]; },
  };
})();
