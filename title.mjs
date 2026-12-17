// Ring Road Rush V4.1 — Ultra-Clean Visual-First Title Screen (100% English)
import { VEHICULES } from './src/vehicule.js';
import { getPlayerName, setPlayerName, loadLeaderboard } from './src/leaderboard.js';

const q = new URLSearchParams(location.search);
let selVeh = q.get('veh') || localStorage.getItem('rrr_veh') || 'jazz';
if (!VEHICULES.some(v => v.id === selVeh)) selVeh = 'jazz';
let selMonde = (q.get('monde') === 'jogja_malam' || localStorage.getItem('rrr_monde') === 'jogja_malam')
  ? 'jogja_malam' : 'jogja';

// Ensure title stylesheet is loaded
if (!document.querySelector('link[href*="title.css"]')) {
  const lk = document.createElement('link');
  lk.rel = 'stylesheet';
  lk.href = './src/title.css?v=6';
  document.head.appendChild(lk);
}

// Clear any leftover splash/loading elements
const oldGrid = document.getElementById('grid-start');
if (oldGrid) oldGrid.remove();
const oldTitle = document.getElementById('rrr-title');
if (oldTitle) oldTitle.remove();

const root = document.createElement('main');
root.id = 'rrr-title';

const topScores = (loadLeaderboard ? loadLeaderboard() : []).slice(0, 5);
const lbHtml = topScores.length
  ? topScores.map((r, i) => `
      <div class="t-lb-row">
        <span class="t-lb-rank">#${i + 1}</span>
        <span class="t-lb-name">${String(r.name || 'Racer').replace(/[<>&]/g, '')}</span>
        <span class="t-lb-score">${Number(r.score || 0).toLocaleString('en-US')}</span>
      </div>`).join('')
  : '<div class="t-lb-row"><span class="t-lb-name" style="opacity:.55">No runs yet — set the first record!</span></div>';

root.innerHTML = `
  <header class="t-top">
    <div class="t-brand">
      <h1 class="t-logo">RING ROAD <span>RUSH</span></h1>
      <span class="t-pill">YOGYAKARTA</span>
    </div>
    <div class="t-controls-bar">
      <input id="t-name" class="t-name-input" type="text" maxlength="16" placeholder="Your Name" value="${(getPlayerName() || '').replace(/"/g, '&quot;')}" autocomplete="off" />
      <div class="t-wx" role="group" aria-label="Weather">
        <button type="button" id="wx-day" class="${selMonde === 'jogja' ? 'on' : ''}">☀ DAY</button>
        <button type="button" id="wx-night" class="${selMonde === 'jogja_malam' ? 'on' : ''}">🌧 NIGHT</button>
      </div>
    </div>
  </header>

  <section class="t-grid" id="t-grid">
    ${VEHICULES.map(v => `
      <button type="button" class="t-card ${v.id === selVeh ? 'on' : ''}" data-veh="${v.id}">
        <img class="t-card-img" src="./${v.thumb}?v=6" alt="${v.nom}" loading="eager" />
        <div class="t-card-foot">
          <span class="t-card-name">${v.nom}</span>
          <span class="t-card-spd">MAX ${v.maxKmh} KM/H</span>
        </div>
      </button>
    `).join('')}
  </section>

  <section class="t-bottom">
    <div class="t-play-wrap">
      <button type="button" id="t-play" class="t-play">PLAY</button>
    </div>
    <aside class="t-lb">
      <div class="t-lb-hdr">🏆 TOP 5 LEADERBOARD</div>
      ${lbHtml}
    </aside>
  </section>
`;

document.body.innerHTML = '';
document.body.appendChild(root);

const nameEl = root.querySelector('#t-name');
nameEl.addEventListener('input', () => setPlayerName(nameEl.value.trim() || 'JogjaRacer'));

root.querySelector('#wx-day').addEventListener('click', () => {
  selMonde = 'jogja';
  localStorage.setItem('rrr_monde', selMonde);
  root.querySelector('#wx-day').classList.add('on');
  root.querySelector('#wx-night').classList.remove('on');
});
root.querySelector('#wx-night').addEventListener('click', () => {
  selMonde = 'jogja_malam';
  localStorage.setItem('rrr_monde', selMonde);
  root.querySelector('#wx-night').classList.add('on');
  root.querySelector('#wx-day').classList.remove('on');
});

root.querySelectorAll('.t-card').forEach(btn => {
  btn.addEventListener('click', () => {
    selVeh = btn.dataset.veh;
    localStorage.setItem('rrr_veh', selVeh);
    root.querySelectorAll('.t-card').forEach(b => b.classList.toggle('on', b.dataset.veh === selVeh));
  });
});

root.querySelector('#t-play').addEventListener('click', () => {
  const nm = nameEl.value.trim() || 'JogjaRacer';
  setPlayerName(nm);
  localStorage.setItem('rrr_veh', selVeh);
  localStorage.setItem('rrr_monde', selMonde);
  const p = new URLSearchParams();
  p.set('play', '1');
  p.set('veh', selVeh);
  p.set('monde', selMonde);
  if (q.has('q')) p.set('q', q.get('q'));
  if (q.has('touch')) p.set('touch', q.get('touch'));
  location.href = '?' + p.toString();
});
