// RING ROAD RACE — Yogyakarta (V5.1 AAA 2-Step Home Screen -> Vehicle Garage UI)
import { VEHICULES } from './src/vehicule.js';
import { getPlayerName, setPlayerName, loadLeaderboard } from './src/leaderboard.js';

const q = new URLSearchParams(location.search);
let selVeh = q.get('veh') || localStorage.getItem('rrr_veh') || 'jazz';
if (!VEHICULES.some(v => v.id === selVeh)) selVeh = 'jazz';
let selMonde = (q.get('monde') === 'jogja_malam' || localStorage.getItem('rrr_monde') === 'jogja_malam')
  ? 'jogja_malam' : 'jogja';

// Ensure latest title stylesheet is loaded
document.querySelectorAll('link[href*="title.css"]').forEach(el => el.remove());
const lk = document.createElement('link');
lk.rel = 'stylesheet';
lk.href = './src/title.css?v=10';
document.head.appendChild(lk);

const CLASSES = {
  jazz: 'HATCHBACK',
  yaris: 'HOT HATCH',
  civic: 'TYPE R',
  fortuner: 'SUV',
  alphard: 'VIP MPV',
  ninja: 'SUPERBIKE',
};

const topScores = (loadLeaderboard ? loadLeaderboard() : []).slice(0, 5);
const lbHtml = topScores.length
  ? topScores.map((r, i) => `
      <div class="lb-row">
        <span class="lb-rank">#${i + 1}</span>
        <span class="lb-name">${String(r.name || 'Racer').replace(/[<>&]/g, '')}</span>
        <span class="lb-score">${Number(r.score || 0).toLocaleString('en-US')}</span>
      </div>`).join('')
  : '<div class="lb-empty">No runs yet — be the first on Ring Road!</div>';

const root = document.createElement('div');
root.id = 'rrr-app';
root.innerHTML = `
  <div class="bg-stage" aria-hidden="true">
    <div class="bg-img"></div>
    <div class="bg-vignette"></div>
  </div>

  <!-- SCREEN 1: HERO HOME SCREEN -->
  <section id="view-home" class="view view-home active">
    <div class="home-top">
      <div class="home-badge"><span class="dot"></span>LIVE 360° CIRCUIT</div>
      <button type="button" class="btn-glass lb-trigger" id="home-lb-btn">🏆 LEADERBOARD</button>
    </div>

    <div class="home-center">
      <h1 class="home-title">
        <span class="t-main">RING ROAD</span>
        <span class="t-accent">RACE</span>
      </h1>
      <div class="home-sub">
        <span class="sub-line"></span>
        <span class="sub-txt">YOGYAKARTA</span>
        <span class="sub-line"></span>
      </div>
      <button type="button" id="btn-start" class="btn-start">
        <span>START</span>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
      </button>
      <button type="button" id="btn-watch-demo" class="btn-demo">▶ WATCH DEMO</button>
    </div>

    <div class="home-foot">
      <span>WASD / ARROWS · MOBILE TOUCH READY</span>
    </div>
  </section>

  <!-- SCREEN 2: VEHICLE SELECT GARAGE -->
  <section id="view-garage" class="view view-garage">
    <header class="g-top">
      <div class="g-left">
        <button type="button" id="btn-back" class="btn-glass">← BACK</button>
        <div class="g-heading">
          <div class="g-kicker">YOGYAKARTA GARAGE</div>
          <h2 class="g-title">CHOOSE YOUR RIDE</h2>
        </div>
      </div>
      <div class="g-controls">
        <input id="t-name" class="g-input" type="text" maxlength="16" placeholder="Your Name" value="${(getPlayerName() || '').replace(/"/g, '&quot;')}" autocomplete="off" />
        <div class="g-wx" role="group" aria-label="Time of day">
          <button type="button" id="wx-day" class="${selMonde === 'jogja' ? 'on' : ''}">☀ DAY</button>
          <button type="button" id="wx-night" class="${selMonde === 'jogja_malam' ? 'on' : ''}">🌧 NIGHT</button>
        </div>
      </div>
    </header>

    <div class="g-grid" id="t-grid">
      ${VEHICULES.map(v => {
        const pct = Math.min(100, Math.round((v.maxKmh / 310) * 100));
        return `
        <button type="button" class="v-card ${v.id === selVeh ? 'on' : ''}" data-veh="${v.id}">
          <div class="v-media">
            <img class="v-img" src="./${v.thumb}?v=9" alt="${v.nom}" loading="eager" />
            <span class="v-tag">${CLASSES[v.id] || 'STREET'}</span>
            <span class="v-check" aria-hidden="true">✓</span>
          </div>
          <div class="v-body">
            <div class="v-row">
              <span class="v-name">${v.nom}</span>
              <span class="v-spd">${v.maxKmh} <small>KM/H</small></span>
            </div>
            <div class="v-bar"><i style="width:${pct}%"></i></div>
          </div>
        </button>`;
      }).join('')}
    </div>

    <footer class="g-foot">
      <div class="g-summary" id="g-summary"></div>
      <div class="g-actions">
        <button type="button" class="btn-glass lb-trigger">🏆 TOP 5</button>
        <button type="button" id="t-play" class="btn-race">
          <span>RACE NOW</span>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
        </button>
      </div>
    </footer>
  </section>

  <!-- LEADERBOARD MODAL -->
  <div id="lb-modal" class="lb-modal" hidden>
    <div class="lb-card">
      <div class="lb-hdr">
        <span>🏆 TOP 5 RING ROAD RACERS</span>
        <button type="button" id="lb-close" class="lb-close" aria-label="Close">✕</button>
      </div>
      <div class="lb-list">${lbHtml}</div>
    </div>
  </div>
`;

document.body.innerHTML = '';
document.body.appendChild(root);

const viewHome = root.querySelector('#view-home');
const viewGarage = root.querySelector('#view-garage');
const nameEl = root.querySelector('#t-name');
const summaryEl = root.querySelector('#g-summary');
const lbModal = root.querySelector('#lb-modal');

function updateSummary() {
  const v = VEHICULES.find(x => x.id === selVeh) || VEHICULES[0];
  const wx = selMonde === 'jogja_malam' ? '🌧 Night Rain' : '☀ Golden Day';
  summaryEl.innerHTML = `<strong>${v.nom}</strong><span>${v.maxKmh} KM/H · ${wx}</span>`;
}
updateSummary();

function showGarage() {
  viewHome.classList.remove('active');
  viewGarage.classList.add('active');
}
function showHome() {
  viewGarage.classList.remove('active');
  viewHome.classList.add('active');
}

root.querySelector('#btn-start').addEventListener('click', showGarage);
const _qp = new URLSearchParams(location.search);
const _beat = parseInt(_qp.get('beat') || '0', 10);
const _by = (_qp.get('by') || '').slice(0, 18);
if (_beat > 0 && _by) {
  const pill = document.createElement('div');
  pill.id = 'v61-home-chal';
  pill.style.cssText = 'margin-bottom:14px;padding:8px 18px;border-radius:999px;background:rgba(250,204,21,0.18);border:1.5px solid #facc15;color:#fde68a;font:800 13px/1 Inter,sans-serif;letter-spacing:0.08em;';
  pill.textContent = `🎯 CHALLENGE: BEAT ${_by.toUpperCase()}'S ${_beat.toLocaleString()} PTS`;
  root.querySelector('#btn-start')?.parentElement?.insertBefore(pill, root.querySelector('#btn-start'));
}
root.querySelector('#btn-watch-demo').addEventListener('click', () => {
  const u = new URL(location.href);
  u.searchParams.set('demo', '1');
  u.searchParams.set('monde', 'jogja');
  u.searchParams.set('veh', 'brio');
  location.href = u.toString();
});
// V6 Zero-Stutter Background Preload (GAME.md L311): warm HTTP cache while player views Home/Garage!
setTimeout(() => {
  const preloadUrls = [
    'car/brio.glb', 'car/trf_ojol.glb?v=51', 'car/trf_motor.glb?v=51',
    'car/trf_polisi.glb?v=5', 'car/trf_bus.glb?v=5', 'car/trf_wuling.glb?v=51',
    'car/jazz.glb', 'titre/jogja_atlas.jpg?v=10'
  ];
  preloadUrls.forEach(u => fetch(u, { priority: 'low' }).catch(() => {}));
}, 400);

root.querySelector('#btn-back').addEventListener('click', showHome);

root.querySelectorAll('.lb-trigger').forEach(b => b.addEventListener('click', () => { lbModal.hidden = false; }));
root.querySelector('#lb-close').addEventListener('click', () => { lbModal.hidden = true; });
lbModal.addEventListener('click', (e) => { if (e.target === lbModal) lbModal.hidden = true; });

nameEl.addEventListener('input', () => setPlayerName(nameEl.value.trim() || 'JogjaRacer'));

root.querySelector('#wx-day').addEventListener('click', () => {
  selMonde = 'jogja';
  localStorage.setItem('rrr_monde', selMonde);
  root.querySelector('#wx-day').classList.add('on');
  root.querySelector('#wx-night').classList.remove('on');
  updateSummary();
});
root.querySelector('#wx-night').addEventListener('click', () => {
  selMonde = 'jogja_malam';
  localStorage.setItem('rrr_monde', selMonde);
  root.querySelector('#wx-night').classList.add('on');
  root.querySelector('#wx-day').classList.remove('on');
  updateSummary();
});

root.querySelectorAll('.v-card').forEach(btn => {
  btn.addEventListener('click', () => {
    selVeh = btn.dataset.veh;
    localStorage.setItem('rrr_veh', selVeh);
    root.querySelectorAll('.v-card').forEach(b => b.classList.toggle('on', b.dataset.veh === selVeh));
    updateSummary();
  });
});

function launchRace() {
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
}
root.querySelector('#t-play').addEventListener('click', launchRace);

window.addEventListener('keydown', (e) => {
  if (document.activeElement === nameEl) return;
  if (!lbModal.hidden && e.key === 'Escape') { lbModal.hidden = true; return; }
  if (viewHome.classList.contains('active') && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault(); showGarage();
  }
});
