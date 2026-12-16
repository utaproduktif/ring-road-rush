// RING ROAD RUSH — Menu Utama Sirkuit Ring Road Yogyakarta
const VEHICLES = [
  { id: 'mobil',  icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/></svg>', nom: 'JOGJA GT-R',   tag: 'MOBIL SPORT', plat: 'AB 1234 YK', spd: 92, acc: 84 },
  { id: 'motor',  icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17L10 10h5l3.5 7M12 10l2-4h3"/></svg>', nom: 'NINJA 250RR',  tag: 'MOTOR SPORT', plat: 'AB 4646 RR', spd: 96, acc: 95 },
  { id: 'ojol',   icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2ed573" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="2.8"/><circle cx="18.5" cy="17" r="2.8"/><path d="M5.5 17h8l3-7h2.5M6 12h6v5"/></svg>', nom: 'OJOL TURBO',   tag: 'MOTOR MATIC', plat: 'AB 2026 OJ', spd: 86, acc: 98 },
  { id: 'avanza', icon: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M3 12h18"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/></svg>', nom: 'AVANZA TURBO', tag: 'MPV BALAP',   plat: 'AB 8821 ZZ', spd: 88, acc: 80 },
];

const q = new URLSearchParams(location.search);
let selVeh = (q.get('veh') || localStorage.getItem('rrr-veh') || 'mobil').toLowerCase();
if (!VEHICLES.some(v => v.id === selVeh)) selVeh = 'mobil';
let selMonde = (q.get('monde') || 'jogja').toLowerCase();
if (!['jogja', 'jogja_malam'].includes(selMonde)) selMonde = 'jogja';

const start = document.createElement('main');
start.id = 'title-screen';
start.className = 'rrr-title';
start.innerHTML = `
  <div class="backdrop"></div>
  <div class="rrr-hero">
    <div class="rrr-badge">YOGYAKARTA · 360° RING ROAD CIRCUIT</div>
    <h1 class="rrr-logo">RING ROAD <span>RUSH</span></h1>
    <p class="rrr-sub">Balapan keliling Ring Road Jogja — Bundaran &amp; Flyover Jombor, Underpass Jakal &amp; Jombor, Monjali, Flyover Janti, Giwangan hingga Gunung Merapi.</p>

    <div class="rrr-panel">
      <div class="rrr-section-lbl">PILIH KENDARAAN (MOBIL &amp; MOTOR INDONESIA)</div>
      <div class="rrr-garage" id="rrr-garage"></div>

      <div class="rrr-time-row">
        <button type="button" class="rrr-time-btn" data-m="jogja"><svg style="vertical-align:-2px;margin-right:4px" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2.2"><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3"/></svg> RING ROAD SORE <span>Golden Hour · Gunung Merapi</span></button>
        <button type="button" class="rrr-time-btn" data-m="jogja_malam"><svg style="vertical-align:-2px;margin-right:4px" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#74c0fc" stroke-width="2.2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg> RING ROAD MALAM <span>Aspal Basah · Neon Jogja</span></button>
      </div>

      <nav class="rrr-nav" aria-label="Menu Utama">
        <a class="rrr-cta primary" id="cta-race" href="?mode=race"><svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 21V4m0 0h14l-2.5 5L18 14H4"/></svg> BALAP RING ROAD <span>3 Lap vs 7 Lawan · Enter</span></a>
        <a class="rrr-cta" id="cta-free" href="?demo=0"><svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20L9 4m11 16L15 4m-3 2v3m0 4v3m0 3v1"/></svg> KELILING JOGJA <span>Bebas Jelajah</span></a>
        <a class="rrr-cta" id="cta-crash" href="?mode=carrefour"><svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ff6b6b" stroke-width="2.2"><polygon points="12 2 15 9 22 9 16 14 18 21 12 17 6 21 8 14 2 9 9 9"/></svg> SIMPANG CRASH <span>Mode Tabrakan</span></a>
      </nav>
    </div>

    <div class="rrr-controls">
      <span><b>↑ / W</b> Gas</span>
      <span><b>← → / A D</b> Belok</span>
      <span><b>Spasi</b> Rem / Ngepot</span>
      <span><b>Shift</b> <svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg> Gaspol Nitro</span>
      <span><b>B</b> Ganti Mobil/Motor</span>
      <span><b>Tab</b> Sore/Malam</span>
    </div>
  </div>
`;
document.body.append(start);

const garage = start.querySelector('#rrr-garage');
const timeBtns = Array.from(start.querySelectorAll('.rrr-time-btn'));
const ctaRace = start.querySelector('#cta-race');
const ctaFree = start.querySelector('#cta-free');
const ctaCrash = start.querySelector('#cta-crash');

function syncLinks() {
  try { localStorage.setItem('rrr-veh', selVeh); } catch {}
  ctaRace.href = `?mode=race&monde=${selMonde}&veh=${selVeh}`;
  ctaFree.href = `?demo=0&monde=${selMonde}&veh=${selVeh}`;
  ctaCrash.href = `?mode=carrefour&veh=${selVeh}`;
  timeBtns.forEach(b => b.classList.toggle('active', b.dataset.m === selMonde));
  garage.querySelectorAll('.rrr-vcar').forEach(c => c.classList.toggle('active', c.dataset.v === selVeh));
}

VEHICLES.forEach(v => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'rrr-vcar';
  btn.dataset.v = v.id;
  btn.innerHTML = `
    <div class="rrr-vtop"><span>${v.icon}</span><small>${v.tag}</small></div>
    <strong>${v.nom}</strong>
    <div class="rrr-plat">${v.plat}</div>
    <div class="rrr-bars">
      <div><em>TOP</em><i><b style="width:${v.spd}%"></b></i></div>
      <div><em>GAS</em><i><b style="width:${v.acc}%"></b></i></div>
    </div>
  `;
  btn.addEventListener('click', () => { selVeh = v.id; syncLinks(); });
  garage.append(btn);
});

timeBtns.forEach(b => b.addEventListener('click', () => { selMonde = b.dataset.m; syncLinks(); }));
syncLinks();

addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
    e.preventDefault(); ctaRace.click();
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    const idx = VEHICLES.findIndex(v => v.id === selVeh);
    selVeh = VEHICLES[(idx + 1) % VEHICLES.length].id;
    syncLinks();
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    const idx = VEHICLES.findIndex(v => v.id === selVeh);
    selVeh = VEHICLES[(idx - 1 + VEHICLES.length) % VEHICLES.length].id;
    syncLinks();
  } else if (e.code === 'KeyJ') {
    e.preventDefault(); ctaCrash.click();
  } else if (e.code === 'Tab') {
    e.preventDefault(); selMonde = selMonde === 'jogja' ? 'jogja_malam' : 'jogja'; syncLinks();
  }
});
