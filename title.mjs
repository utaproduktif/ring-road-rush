// RING ROAD RUSH V4 — Single-Mode Endless Survival Title Screen + Racer Name + Leaderboard
import { getPlayerName, setPlayerName, loadLeaderboard, fmtSurvivalTime } from './src/leaderboard.js';

const VEHICLES = [
  { id: 'jazz',     icon: '🚗', nom: 'HONDA JAZZ RS',    tag: 'HATCHBACK',   plat: 'AB 1234 YK', spd: 87, grp: 94 },
  { id: 'civic',    icon: '🏎️', nom: 'CIVIC TYPE R FL5', tag: 'TURBO HATCH', plat: 'AB 2026 RR', spd: 97, grp: 93 },
  { id: 'fortuner', icon: '🚙', nom: 'TOYOTA FORTUNER',  tag: 'STROBO SUV',  plat: 'AB 1111 YK', spd: 90, grp: 86 },
  { id: 'alphard',  icon: '🚐', nom: 'TOYOTA ALPHARD',   tag: 'VIP MPV',     plat: 'AB 8888 YK', spd: 84, grp: 85 },
  { id: 'yaris',    icon: '🏁', nom: 'TOYOTA GR YARIS',  tag: 'RALLY HATCH', plat: 'AB 7777 YK', spd: 93, grp: 96 },
  { id: 'ninja',    icon: '🏍️', nom: 'KAWASAKI NINJA H2',tag: 'SUPERBIKE',   plat: 'AB 4646 RR', spd: 99, grp: 94 },
];
const ALIAS = { brio: 'jazz', mobil: 'civic', motor: 'ninja', ojol: 'yaris', avanza: 'jazz', gtr: 'civic', vario: 'ninja' };

const q = new URLSearchParams(location.search);
let selVeh = (q.get('veh') || localStorage.getItem('rrr-veh') || 'jazz').toLowerCase();
selVeh = ALIAS[selVeh] || selVeh;
if (!VEHICLES.some(v => v.id === selVeh)) selVeh = 'jazz';
let selMonde = (q.get('monde') || localStorage.getItem('rrr-monde') || 'jogja').toLowerCase();
if (!['jogja', 'jogja_malam'].includes(selMonde)) selMonde = 'jogja';

const savedName = getPlayerName();
const board = loadLeaderboard().slice(0, 8);

const start = document.createElement('main');
start.id = 'title-screen';
start.className = 'rrr-title';
start.innerHTML = `
  <div class="backdrop"></div>
  <div class="rrr-shell">
    <header class="rrr-topbar">
      <div class="rrr-brand">
        <div class="rrr-eyebrow">YOGYAKARTA · 360° ENDLESS RING ROAD SURVIVAL</div>
        <h1 class="rrr-logo">RING ROAD <span>RUSH</span></h1>
      </div>
      <div class="rrr-env-pill" role="group" aria-label="Time of Day">
        <button type="button" class="rrr-time-btn" data-m="jogja"><span>☀ GOLDEN HOUR</span></button>
        <button type="button" class="rrr-time-btn" data-m="jogja_malam"><span>🌧 MIDNIGHT RAIN</span></button>
      </div>
    </header>

    <div class="rrr-grid-main">
      <section class="rrr-dock">
        <div class="rrr-player-row">
          <label class="rrr-name-wrap" for="rrr-player-name">
            <span class="rrr-section-lbl">RACER NAME</span>
            <input id="rrr-player-name" type="text" maxlength="18" autocomplete="nickname"
              placeholder="Enter your name to compete..." value="${savedName.replace(/"/g, '&quot;')}">
          </label>
          <div class="rrr-rule-chip">
            <b>ENDLESS LOOP</b>
            <span>Survive traffic · Score ramps with speed · Crash = Game Over</span>
          </div>
        </div>

        <div class="rrr-dock-head">
          <span class="rrr-section-lbl">SELECT VEHICLE (ALL 3D HAND-MODELED)</span>
          <span class="rrr-route-pill">Jombor Flyover · Jakal Underpass · Pakuwon Mall · RS JIH · Merapi</span>
        </div>
        <div class="rrr-garage" id="rrr-garage"></div>

        <div class="rrr-actions">
          <button type="button" class="rrr-cta primary rrr-play-one" id="cta-play">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
            <div class="cta-txt"><b>PLAY RING ROAD RUSH</b><span>Endless Survival Loop · Beat the Leaderboard</span></div>
          </button>
          <div class="rrr-hints">
            <span><b>WASD / ARROWS</b> Drive</span>
            <span><b>SPACE</b> Drift</span>
            <span><b>SHIFT</b> Nitro</span>
            <span><b>TOUCH</b> Mobile Controls</span>
          </div>
        </div>
      </section>

      <aside class="rrr-lb-card" aria-label="Leaderboard">
        <div class="rrr-lb-head">
          <span>🏆 RING ROAD LEADERBOARD</span>
          <em>TOP SURVIVORS</em>
        </div>
        <div class="rrr-lb-list" id="rrr-lb-list"></div>
      </aside>
    </div>
  </div>
`;
document.body.appendChild(start);

const garageEl = start.querySelector('#rrr-garage');
const nameInput = start.querySelector('#rrr-player-name');
const ctaPlay = start.querySelector('#cta-play');
const timeBtns = [...start.querySelectorAll('.rrr-time-btn')];
const lbList = start.querySelector('#rrr-lb-list');

function renderBoard() {
  const curName = (nameInput.value || '').trim().toLowerCase();
  lbList.innerHTML = board.map((e, i) => {
    const isMe = !e.seed && curName && e.name.toLowerCase() === curName;
    return `<div class="lb-row${isMe ? ' me' : ''}${i < 3 ? ' top' : ''}">
      <span class="lb-rk">#${i + 1}</span>
      <span class="lb-nm"><b>${e.name}</b><small>${e.vehicle} · ${e.laps}L · ${fmtSurvivalTime(e.timeSec)}</small></span>
      <span class="lb-sc">${e.score.toLocaleString()}</span>
    </div>`;
  }).join('');
}

function syncUi() {
  try { localStorage.setItem('rrr-veh', selVeh); localStorage.setItem('rrr-monde', selMonde); } catch {}
  timeBtns.forEach(b => b.classList.toggle('active', b.dataset.m === selMonde));
  garageEl.querySelectorAll('.rrr-vcard').forEach(c => c.classList.toggle('active', c.dataset.v === selVeh));
  renderBoard();
}

function launchPlay() {
  let nm = (nameInput.value || '').trim();
  if (!nm) {
    nameInput.classList.add('shake');
    nameInput.focus();
    setTimeout(() => nameInput.classList.remove('shake'), 450);
    return;
  }
  setPlayerName(nm);
  const p = new URLSearchParams();
  p.set('mode', 'survival');
  p.set('veh', selVeh);
  p.set('monde', selMonde);
  location.href = '?' + p.toString();
}

VEHICLES.forEach(v => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'rrr-vcard';
  card.dataset.v = v.id;
  card.innerHTML = `
    <div class="vc-top">
      <span class="vc-tag">${v.tag}</span>
      <span class="vc-plat">${v.plat}</span>
    </div>
    <div class="vc-name">${v.nom}</div>
    <div class="vc-bars">
      <div class="vc-bar"><em>SPD</em><i><b style="width:${v.spd}%"></b></i></div>
      <div class="vc-bar"><em>GRP</em><i><b style="width:${v.grp}%"></b></i></div>
    </div>
  `;
  card.addEventListener('click', () => { selVeh = v.id; syncUi(); });
  garageEl.appendChild(card);
});

timeBtns.forEach(b => b.addEventListener('click', () => { selMonde = b.dataset.m; syncUi(); }));
nameInput.addEventListener('input', () => { setPlayerName(nameInput.value); renderBoard(); });
ctaPlay.addEventListener('click', launchPlay);
syncUi();

window.addEventListener('keydown', (e) => {
  if (document.activeElement === nameInput) {
    if (e.code === 'Enter') { e.preventDefault(); launchPlay(); }
    return;
  }
  if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); launchPlay(); }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    selVeh = VEHICLES[(VEHICLES.findIndex(v => v.id === selVeh) + 1) % VEHICLES.length].id; syncUi();
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    selVeh = VEHICLES[(VEHICLES.findIndex(v => v.id === selVeh) + VEHICLES.length - 1) % VEHICLES.length].id; syncUi();
  }
});
