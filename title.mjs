// RING ROAD RUSH V2 — 100% English Motorsport Title Screen
const VEHICLES = [
  { id: 'brio',     icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16h16v-4l-2.5-5H7.5L4 12v4z"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/></svg>', nom: 'HONDA BRIO RS',    tag: 'HATCHBACK',    plat: 'AB 1234 YK', spd: 86, grp: 92 },
  { id: 'fortuner', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2"><path d="M3 16h18v-5l-3-5H6l-3 5v5z"/><circle cx="7.5" cy="17" r="2.2"/><circle cx="16.5" cy="17" r="2.2"/></svg>', nom: 'TOYOTA FORTUNER',  tag: 'FAST-LANE SUV', plat: 'AB 1111 YK', spd: 90, grp: 86 },
  { id: 'alphard',  icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" stroke-width="2"><rect x="3" y="6" width="18" height="10" rx="2"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/></svg>', nom: 'TOYOTA ALPHARD',   tag: 'VIP MPV',      plat: 'AB 8888 YK', spd: 84, grp: 85 },
  { id: 'gtr',      icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2"><path d="M3 16h18v-3.5L17 8H8l-5 4.5V16z"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/></svg>', nom: 'JOGJA GT-R',       tag: 'SPORTS COUPE', plat: 'AB 7777 YK', spd: 96, grp: 88 },
  { id: 'vario',    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2ed573" stroke-width="2"><circle cx="5.5" cy="17" r="2.8"/><circle cx="18.5" cy="17" r="2.8"/><path d="M5.5 17h8l3-7h2.5M6 12h6v5"/></svg>', nom: 'HONDA VARIO 150',  tag: 'SCOOTER',      plat: 'AB 2026 OJ', spd: 80, grp: 98 },
  { id: 'ninja',    icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17L10 10h5l3.5 7M12 10l2-4h3"/></svg>', nom: 'KAWASAKI NINJA H2', tag: 'SUPERBIKE',    plat: 'AB 4646 RR', spd: 99, grp: 94 },
];
const ALIAS = { mobil: 'gtr', motor: 'ninja', ojol: 'vario', avanza: 'brio' };

const q = new URLSearchParams(location.search);
let selVeh = (q.get('veh') || localStorage.getItem('rrr-veh') || 'brio').toLowerCase();
selVeh = ALIAS[selVeh] || selVeh;
if (!VEHICLES.some(v => v.id === selVeh)) selVeh = 'brio';
let selMonde = (q.get('monde') || 'jogja').toLowerCase();
if (!['jogja', 'jogja_malam'].includes(selMonde)) selMonde = 'jogja';

const start = document.createElement('main');
start.id = 'title-screen';
start.className = 'rrr-title';
start.innerHTML = `
  <div class="backdrop"></div>
  <div class="rrr-shell">
    <header class="rrr-topbar">
      <div class="rrr-brand">
        <div class="rrr-eyebrow">YOGYAKARTA · 360° STREET CIRCUIT</div>
        <h1 class="rrr-logo">RING ROAD <span>RUSH</span></h1>
      </div>
      <div class="rrr-env-pill" role="group" aria-label="Time of Day">
        <button type="button" class="rrr-time-btn" data-m="jogja">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.2"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>
          <span>GOLDEN HOUR</span>
        </button>
        <button type="button" class="rrr-time-btn" data-m="jogja_malam">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2.2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>
          <span>MIDNIGHT RAIN</span>
        </button>
      </div>
    </header>

    <section class="rrr-dock">
      <div class="rrr-dock-head">
        <span class="rrr-section-lbl">SELECT VEHICLE</span>
        <span class="rrr-route-pill">Jombor Flyover · Kaliurang Underpass · Monjali · Mount Merapi</span>
      </div>
      <div class="rrr-garage" id="rrr-garage"></div>

      <div class="rrr-actions">
        <nav class="rrr-nav" aria-label="Game Modes">
          <a class="rrr-cta primary" id="cta-race" href="?mode=race">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 21V4m0 0h14l-2.5 5L18 14H4"/></svg>
            <div class="cta-txt"><b>START RACE</b><span>3 Laps · 7 Rivals</span></div>
          </a>
          <a class="rrr-cta" id="cta-free" href="?demo=0">
            <div class="cta-txt"><b>FREE ROAM</b><span>Open Ring Road</span></div>
          </a>
          <a class="rrr-cta" id="cta-crash" href="?mode=carrefour&niveau=1">
            <div class="cta-txt"><b>CRASH JUNCTIONS</b><span>Intersection Chaos</span></div>
          </a>
        </nav>
        <div class="rrr-hints">
          <span><b>WASD / ARROWS</b> Steer &amp; Drive</span>
          <span><b>SPACE</b> Nitro</span>
          <span><b>TOUCH</b> Mobile Ready</span>
        </div>
      </div>
    </section>
  </div>
`;
document.body.appendChild(start);

const garageEl = start.querySelector('#rrr-garage');
const ctaRace = start.querySelector('#cta-race');
const ctaFree = start.querySelector('#cta-free');
const ctaCrash = start.querySelector('#cta-crash');
const timeBtns = [...start.querySelectorAll('.rrr-time-btn')];

function buildUrl(extra) {
  const p = new URLSearchParams(extra);
  p.set('monde', selMonde);
  p.set('veh', selVeh);
  return '?' + p.toString();
}

function syncLinks() {
  try { localStorage.setItem('rrr-veh', selVeh); } catch {}
  ctaRace.href = buildUrl({ mode: 'race' });
  ctaFree.href = buildUrl({ demo: '0' });
  ctaCrash.href = buildUrl({ mode: 'carrefour', niveau: '1' });
  timeBtns.forEach(b => b.classList.toggle('active', b.dataset.m === selMonde));
  garageEl.querySelectorAll('.rrr-vcard').forEach(c => c.classList.toggle('active', c.dataset.v === selVeh));
}

VEHICLES.forEach(v => {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'rrr-vcard';
  card.dataset.v = v.id;
  card.innerHTML = `
    <div class="vc-top">
      <span class="vc-ic">${v.icon}</span>
      <span class="vc-tag">${v.tag}</span>
      <span class="vc-plat">${v.plat}</span>
    </div>
    <div class="vc-name">${v.nom}</div>
    <div class="vc-bars">
      <div class="vc-bar"><em>SPD</em><i><b style="width:${v.spd}%"></b></i></div>
      <div class="vc-bar"><em>GRP</em><i><b style="width:${v.grp}%"></b></i></div>
    </div>
  `;
  card.addEventListener('click', () => { selVeh = v.id; syncLinks(); });
  garageEl.appendChild(card);
});

timeBtns.forEach(b => b.addEventListener('click', () => { selMonde = b.dataset.m; syncLinks(); }));
syncLinks();

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); location.href = ctaRace.href; }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    const i = (VEHICLES.findIndex(v => v.id === selVeh) + 1) % VEHICLES.length;
    selVeh = VEHICLES[i].id; syncLinks();
  }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    const i = (VEHICLES.findIndex(v => v.id === selVeh) + VEHICLES.length - 1) % VEHICLES.length;
    selVeh = VEHICLES[i].id; syncLinks();
  }
});
