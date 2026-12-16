// Ring Road Rush — Race Mode 3 Lap Sirkuit Ring Road Yogyakarta + Minimap Real-Time + Nitro Gaspol!
import { RING_LEN, RING_SIMPANG, RING_MAP_PTS, ringMod, ringSector, ringToMap, ringElev } from './jogja_ring.js';
import { MONDE, allerMonde } from './monde.js';
import { VEH, VEHICULES, pilihKendaraan } from './vehicule.js';
import { engin } from './engins.js';

const RIVAL_DEFS = [
  { name: 'DIMAS · CIVIC TYPE-R', kind: 'auto',  paint: 3, shape: 0, baseV: 59, lane: 0, color: '#ff4d4f' },
  { name: 'BAGAS · NINJA 250RR',  kind: 'motor', paint: 1, shape: 0, baseV: 61, lane: 1, color: '#52c41a' },
  { name: 'RARA · BRIO TURBO',    kind: 'auto',  paint: 7, shape: 0, baseV: 56, lane: 0, color: '#fadb14' },
  { name: 'MAS JOKO · OJOL PRO',  kind: 'ojol',  paint: 2, shape: 0, baseV: 58, lane: 1, color: '#00c853' },
  { name: 'FADHIL · JDM COUPE',   kind: 'auto',  paint: 4, shape: 1, baseV: 62, lane: 0, color: '#1890ff' },
  { name: 'REZA · R25 JOGJA',     kind: 'motor', paint: 5, shape: 0, baseV: 57, lane: 1, color: '#eb2f96' },
  { name: 'NANDA · INNOVA D4D',   kind: 'auto',  paint: 1, shape: 2, baseV: 54, lane: 0, color: '#d9d9d9' },
];

const UNDERPASS_LABELS = [
  { s0: 185, s1: 285, label: 'TEROWONGAN UNDERPASS JOMBOR', sub: 'RING ROAD UTARA · GO!' },
  { s0: 655, s1: 795, label: 'UNDERPASS JAKAL · KENTUNGAN', sub: 'JL. KALIURANG · RING ROAD UTARA' },
  { s0: 5015, s1: 5125, label: 'DEMAK IJO UNDERPASS', sub: 'MENUJU GUNUNG MERAPI · JOMBOR' },
];

function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return `${String(m).padStart(2, '0')}:${r < 10 ? '0' : ''}${r.toFixed(2)}`;
}

export class Race {
  constructor(world, crash, sound, query) {
    this.world = world;
    this.crash = crash;
    this.sound = sound;
    this.Q = query;
    this.isJogja = !!MONDE.ring;
    this.mode = query.get('mode') === 'race';
    this.hudHidden = query.get('hud') === '0' || (query.has('cap') && query.get('hud') !== '1');
    this.totalLaps = Math.max(1, parseInt(query.get('laps') || '3', 10) || 3);

    this.startS = 40;
    this.phase = this.mode ? 'countdown' : 'free'; // countdown | racing | finished | free
    this.countdown = 3.2;
    this.raceTime = 0;
    this.lap = 1;
    this.lapStartT = 0;
    this.bestLap = Infinity;
    this.topSpeed = 0;
    this.nearMisses = 0;
    this.takedowns = 0;
    this.pos = 1;

    // Nitro Gaspol gauge (0..100) + Multi-touch Mobile Arcade Buttons
    this.nitro = 65;
    this.nitroActive = false;
    this.touchNitro = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchGas = false;
    this.touchBrake = false;
    this.autoGas = false;
    this.touchMode = query.get('touch') === '1' || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
    if (query.get('touch') === '1') document.body.classList.add('rrr-touch-on');
    this._nearSet = new WeakSet();
    this._inTunnel = '';
    this._lastSecIdx = -1;
    this._toastTimer = 0;
    this.rivals = [];
    this._uiBuilt = false;

    if (this.isJogja) {
      document.body.classList.add('rrr-active');
      if (!this.hudHidden) this.buildUI();
      if (this.mode) this.setupRace();
    }
  }

  setupRace() {
    const w = this.world;
    this.startS = 40;
    w.p.s = this.startS;
    w.p.d = 1.95;
    w.p.v = 0;
    w.p.yaw = 0;
    w.p.steer = 0;
    w.p.slip = 0;
    this.phase = 'countdown';
    this.countdown = 3.1;
    this.raceTime = 0;
    this.lap = 1;
    this.lapStartT = 0;
    this.bestLap = Infinity;
    this.topSpeed = 0;
    this.nearMisses = 0;
    this.takedowns = 0;
    this.nitro = 75;
    if (this.crash && !this.crash.on) this.crash.setMode(true);

    // Clear old rivals & spawn 7 Indonesian AI Rival Racers staggered ahead on the Jombor grid!
    w.traffic = w.traffic.filter(c => !c.isRival);
    this.rivals = [];
    RIVAL_DEFS.forEach((def, idx) => {
      const s0 = this.startS + 14 + idx * 13;
      const d0 = (idx % 2 === 0) ? 5.25 : 1.95;
      let c = { s: s0, d: d0, lane: idx % 2, v: 0, cur: 0, dir: 1, paint: def.paint, shape: def.shape, wheel: 0 };
      if (def.kind !== 'auto') c = engin(def.kind, c);
      c = w.vehicle(c);
      c.isRival = true;
      c.rivalDef = def;
      c.rivalIdx = idx;
      c.targetD = d0;
      c.overtakeT = 0;
      c.finishTime = null;
      c._tkCounted = false;
      w.traffic.push(c);
      this.rivals.push(c);
    });
    if (this.elFinish) this.elFinish.classList.remove('on');
    this.showToast('SIAP DI BUNDARAN & FLYOVER JOMBOR!');
  }

  buildUI() {
    if (this._uiBuilt) return;
    this._uiBuilt = true;

    const fx = document.createElement('div');
    fx.id = 'rrr-nitro-fx';
    document.body.appendChild(fx);
    this.elFx = fx;

    const root = document.createElement('div');
    root.id = 'rrr-hud';
    const nextVeh = VEHICULES[(VEHICULES.findIndex(v => v.id === VEH.id) + 1) % VEHICULES.length];
    const nextWorld = MONDE.nuit ? 'jogja' : 'jogja_malam';
    const nextWorldLbl = MONDE.nuit ? '<svg style="vertical-align:-2px;margin-right:4px" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2.2"><circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3"/></svg> Sore' : '<svg style="vertical-align:-2px;margin-right:4px" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#74c0fc" stroke-width="2.2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg> Malam';
    root.innerHTML = `
      <div id="rrr-tl">
        ${this.mode ? `
        <div class="rrr-card">
          <div class="rrr-race-row">
            <div class="rrr-pos-wrap"><span class="rrr-pos-num" id="rrr-pos">8</span><span class="rrr-pos-tot">/8</span></div>
            <div class="rrr-meta">
              <div class="rrr-lap">LAP <span id="rrr-lap">1/${this.totalLaps}</span></div>
              <div class="rrr-time" id="rrr-time">00:00.00</div>
            </div>
          </div>
        </div>` : `
        <div class="rrr-card">
          <div class="rrr-lap"><span>RING ROAD RUSH</span> · KELILING JOGJA</div>
          <div class="rrr-time" id="rrr-time">LAP 1 · 360° RING ROAD</div>
        </div>`}
        <div class="rrr-sector">
          <div class="rrr-sec-name" id="rrr-sec-name">BUNDARAN & FLYOVER JOMBOR</div>
          <div class="rrr-sec-road" id="rrr-sec-road">JL. PADJAJARAN · RING ROAD UTARA</div>
        </div>
      </div>

      <div id="rrr-tr">
        <div id="rrr-map-wrap">
          <canvas id="rrr-map" width="304" height="304"></canvas>
        </div>
        <div class="rrr-pills">
          <button class="rrr-pill accent" id="rrr-btn-veh" title="Switch Vehicle (B)">${VEH.isBike ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17L10 10h5l3.5 7M12 10l2-4h3"/></svg>' : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17h14v-5l-2-5H7l-2 5v5z"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/></svg>'} ${VEH.nom}</button>
          <button class="rrr-pill" id="rrr-btn-time" title="Ganti Sore/Malam (Tab)">${nextWorldLbl}</button>
          <button class="rrr-pill" id="rrr-btn-mode">${this.mode ? '<svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20L9 4m11 16L15 4m-3 2v3m0 4v3m0 3v1"/></svg> Bebas' : '<svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 21V4m0 0h14l-2.5 5L18 14H4"/></svg> Balap'}</button>
          <button class="rrr-pill" id="rrr-btn-touch" title="Touch Controls Mobile"><svg style="vertical-align:-2px;margin-right:3px" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="6" y="2" width="12" height="20" rx="2"/><circle cx="12" cy="18" r="1"/></svg> Touch</button>
          <button class="rrr-pill" id="rrr-btn-home" title="Menu Utama">Menu</button>
        </div>
      </div>

      <div id="rrr-br">
        <div class="rrr-speed-card">
          <div class="rrr-veh-tag">${VEH.nom} · ${VEH.plat}</div>
          <div class="rrr-spd-row">
            <span class="rrr-gear" id="rrr-gear">G1</span>
            <span class="rrr-kmh" id="rrr-kmh">0</span>
            <span class="rrr-unit">KM/H</span>
          </div>
          <div class="rrr-nitro-lbl"><span><svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg> GASPOL NITRO</span><span>SHIFT</span></div>
          <div class="rrr-nitro-track"><div class="rrr-nitro-fill" id="rrr-nitro-fill"></div></div>
        </div>
        <button id="rrr-nitro-btn"><svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg> GASPOL</button>
      </div>

      <div id="rrr-count"></div>
      <div id="rrr-toast"></div>
      <div id="rrr-finish">
        <div class="rrr-pod">
          <div class="rrr-pod-rank" id="rrr-pod-rank">FINISH · RING ROAD YOGYAKARTA</div>
          <div class="rrr-pod-title" id="rrr-pod-title">JUARA 1! RAJA RING ROAD</div>
          <div class="rrr-pod-stats">
            <div class="rrr-stat"><b id="rrr-st-time">00:00</b><small>TOTAL TIME</small></div>
            <div class="rrr-stat"><b id="rrr-st-best">00:00</b><small>Best Lap</small></div>
            <div class="rrr-stat"><b id="rrr-st-spd">0</b><small>Top KM/H</small></div>
          </div>
          <div class="rrr-standings" id="rrr-standings"></div>
          <div class="rrr-actions">
            <button class="rrr-btn primary" id="rrr-act-again"><svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 21V4m0 0h14l-2.5 5L18 14H4"/></svg> Balap Lagi</button>
            <button class="rrr-btn sec" id="rrr-act-veh"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M5.5 17L10 10h5l3.5 7M12 10l2-4h3"/></svg> Ganti ${nextVeh.nom}</button>
            <button class="rrr-btn sec" id="rrr-act-night">${nextWorldLbl}</button>
            <button class="rrr-btn sec" id="rrr-act-free"><svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 20L9 4m11 16L15 4m-3 2v3m0 4v3m0 3v1"/></svg> Keliling Bebas</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(root);

    this.elPos = root.querySelector('#rrr-pos');
    this.elLap = root.querySelector('#rrr-lap');
    this.elTime = root.querySelector('#rrr-time');
    this.elSecName = root.querySelector('#rrr-sec-name');
    this.elSecRoad = root.querySelector('#rrr-sec-road');
    this.elGear = root.querySelector('#rrr-gear');
    this.elKmh = root.querySelector('#rrr-kmh');
    this.elNitro = root.querySelector('#rrr-nitro-fill');
    this.elCount = root.querySelector('#rrr-count');
    this.elToast = root.querySelector('#rrr-toast');
    this.elFinish = root.querySelector('#rrr-finish');
    this.mapCanvas = root.querySelector('#rrr-map');
    this.mapCtx = this.mapCanvas.getContext('2d');

    // Interactive HUD buttons
    root.querySelector('#rrr-btn-veh').addEventListener('click', () => pilihKendaraan(nextVeh.id));
    root.querySelector('#rrr-btn-time').addEventListener('click', () => {
      const p = new URLSearchParams(location.search);
      p.set('monde', nextWorld);
      location.search = p.toString();
    });
    root.querySelector('#rrr-btn-mode').addEventListener('click', () => {
      const p = new URLSearchParams(location.search);
      if (this.mode) { p.delete('mode'); p.set('demo', '0'); } else { p.delete('demo'); p.set('mode', 'race'); }
      location.search = p.toString();
    });
    root.querySelector('#rrr-btn-home').addEventListener('click', () => { location.href = './'; });
    root.querySelector('#rrr-act-again').addEventListener('click', () => this.setupRace());
    root.querySelector('#rrr-act-veh').addEventListener('click', () => pilihKendaraan(nextVeh.id));
    root.querySelector('#rrr-act-night').addEventListener('click', () => {
      const p = new URLSearchParams(location.search);
      p.set('monde', nextWorld);
      location.search = p.toString();
    });
    root.querySelector('#rrr-act-free').addEventListener('click', () => {
      const p = new URLSearchParams(location.search);
      p.delete('mode'); p.set('demo', '0');
      location.search = p.toString();
    });

    const nBtn = root.querySelector('#rrr-nitro-btn');
    nBtn.addEventListener('pointerdown', e => { e.stopPropagation(); this.touchNitro = true; });
    nBtn.addEventListener('pointerup', e => { e.stopPropagation(); this.touchNitro = false; });
    nBtn.addEventListener('pointercancel', () => { this.touchNitro = false; });

    // Multi-touch Mobile Arcade Buttons (◀ ▶ Kiri/Kanan + GAS + BRAKE/NGEPOT + <svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg> GASPOL + AUTO-GAS)
    const touchEl = document.createElement('div');
    touchEl.id = 'rrr-touch';
    touchEl.innerHTML = `
      <div class="rrr-t-left" id="rrr-t-steer">
        <button type="button" class="rrr-tbtn steer" id="rrr-t-l"><span>◀</span><small>KIRI</small></button>
        <button type="button" class="rrr-tbtn steer" id="rrr-t-r"><span>▶</span><small>KANAN</small></button>
      </div>
      <div class="rrr-t-right">
        <div class="rrr-t-toprow">
          <button type="button" class="rrr-tbtn autogas" id="rrr-t-auto">AUTO GAS</button>
          <button type="button" class="rrr-tbtn nitro" id="rrr-t-n"><span><svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg></span><small>GASPOL</small></button>
        </div>
        <div class="rrr-t-pedals">
          <button type="button" class="rrr-tbtn brake" id="rrr-t-b"><span>■</span><small>BRAKE</small></button>
          <button type="button" class="rrr-tbtn gas" id="rrr-t-g"><span>▲</span><small>GAS</small></button>
        </div>
      </div>
    `;
    root.appendChild(touchEl);

    const bindHold = (el, onDown, onUp) => {
      const start = (e) => {
        e.preventDefault(); e.stopPropagation();
        try { el.setPointerCapture(e.pointerId); } catch {}
        el.classList.add('down');
        onDown();
        if (this.sound) this.sound.start();
      };
      const end = (e) => {
        e.preventDefault(); e.stopPropagation();
        el.classList.remove('down');
        onUp();
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);
      el.addEventListener('contextmenu', e => e.preventDefault());
    };

    const btnL = touchEl.querySelector('#rrr-t-l');
    const btnR = touchEl.querySelector('#rrr-t-r');
    const btnG = touchEl.querySelector('#rrr-t-g');
    const btnB = touchEl.querySelector('#rrr-t-b');
    const btnN = touchEl.querySelector('#rrr-t-n');
    const btnAuto = touchEl.querySelector('#rrr-t-auto');

    // Smooth slide-steering on left thumb pad (lets you slide from Left to Right seamlessly!)
    const steerZone = touchEl.querySelector('#rrr-t-steer');
    let steerPid = null;
    const updateSteerAt = (clientX) => {
      const rect = steerZone.getBoundingClientRect();
      const mid = rect.left + rect.width * 0.5;
      const isL = clientX < mid;
      this.touchLeft = isL;
      this.touchRight = !isL;
      btnL.classList.toggle('down', isL);
      btnR.classList.toggle('down', !isL);
    };
    steerZone.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      steerPid = e.pointerId;
      try { steerZone.setPointerCapture(e.pointerId); } catch {}
      updateSteerAt(e.clientX);
      if (this.sound) this.sound.start();
    });
    steerZone.addEventListener('pointermove', e => {
      if (e.pointerId !== steerPid) return;
      e.preventDefault(); e.stopPropagation();
      updateSteerAt(e.clientX);
    });
    const endSteer = e => {
      if (steerPid !== null && e.pointerId !== steerPid) return;
      steerPid = null;
      this.touchLeft = false; this.touchRight = false;
      btnL.classList.remove('down'); btnR.classList.remove('down');
    };
    steerZone.addEventListener('pointerup', endSteer);
    steerZone.addEventListener('pointercancel', endSteer);
    steerZone.addEventListener('lostpointercapture', endSteer);

    bindHold(btnG, () => { this.touchGas = true; }, () => { this.touchGas = false; });
    bindHold(btnB, () => { this.touchBrake = true; }, () => { this.touchBrake = false; });
    bindHold(btnN, () => { this.touchNitro = true; }, () => { this.touchNitro = false; });
    btnAuto.addEventListener('click', e => {
      e.stopPropagation();
      this.autoGas = !this.autoGas;
      btnAuto.classList.toggle('on', this.autoGas);
      this.showToast(this.autoGas ? 'AUTO GAS AKTIF' : 'AUTO GAS NONAKTIF', 1.4);
    });
    root.querySelector('#rrr-btn-touch').addEventListener('click', e => {
      e.stopPropagation();
      const on = document.body.classList.contains('rrr-touch-on') || (!document.body.classList.contains('rrr-touch-off') && matchMedia('(pointer: coarse)').matches);
      if (on) {
        document.body.classList.remove('rrr-touch-on');
        document.body.classList.add('rrr-touch-off');
        this.touchMode = false;
      } else {
        document.body.classList.remove('rrr-touch-off');
        document.body.classList.add('rrr-touch-on');
        this.touchMode = true;
      }
    });
  }

  showToast(text, dur = 2.4) {
    if (!this.elToast) return;
    this.elToast.textContent = text;
    this.elToast.classList.add('on');
    this._toastTimer = dur;
  }

  pilote(input, keys) {
    if (!this.isJogja) return;
    const wantNitro = (keys && (keys.has('Shift') || keys.has('shift'))) || this.touchNitro;
    if (this.phase === 'countdown') {
      input.gas = 0; input.brake = 1; input.steer = 0; input.nitro = 0;
      this.nitroActive = false;
      return;
    }
    if (this.phase === 'finished') {
      input.gas = 0.25; input.brake = 0; input.nitro = 0;
      this.nitroActive = false;
      return;
    }
    // Feed multi-touch mobile arcade buttons cleanly into input!
    if (this.touchLeft) input.steer = -1;
    else if (this.touchRight) input.steer = 1;
    if (this.touchGas || this.autoGas) input.gas = 1;
    if (this.touchBrake) { input.brake = 1; input.gas = 0; }

    if (wantNitro && this.nitro > 4 && !this.crash?.playerDyn) {
      input.nitro = 1;
      if (input.gas < 1) input.gas = 1;
      this.nitroActive = true;
    } else {
      input.nitro = 0;
      this.nitroActive = false;
    }
  }

  step(dt, input) {
    if (!this.isJogja) return;
    const p = this.world.p;

    // Countdown before Green Flag at Bundaran Jombor!
    if (this.phase === 'countdown') {
      p.v = 0;
      this.countdown -= dt;
      if (this.countdown <= 0) {
        this.phase = 'racing';
        this.raceTime = 0;
        this.lapStartT = 0;
        this.showToast('GO! FULL THROTTLE!', 2.6);
      }
      return;
    }

    if (this.phase === 'racing') this.raceTime += dt;

    // Nitro consumption & regeneration (Drift, Lawan Arus, Underpass Rush, Near Miss!)
    if (this.nitroActive) {
      this.nitro = Math.max(0, this.nitro - 26 * dt);
    } else {
      let gain = 2.8;
      if (Math.abs(p.slip) > 0.14 && p.v > 25) gain += 14; // Ngepot / Drift!
      if (p.d < -0.5 && p.v > 32) gain += 11;              // Lawan Arus!
      if (this._inTunnel && p.v > 35) gain += 9;           // Underpass Speed Rush!
      this.nitro = Math.min(100, this.nitro + gain * dt);
    }

    const kmh = p.v * 3.6;
    if (kmh > this.topSpeed) this.topSpeed = kmh;

    // Near-Miss detection (Nyerempet!)
    if (p.v > 26 && !this.crash?.playerDyn) {
      for (const c of this.world.traffic) {
        if (c.body || c.isRival) continue;
        const ds = Math.abs(c.s - p.s), dd = Math.abs(c.d - p.d);
        if (ds < 3.6 && dd > 1.35 && dd < 3.1 && !this._nearSet.has(c)) {
          this._nearSet.add(c);
          this.nearMisses++;
          this.nitro = Math.min(100, this.nitro + 14);
          this.showToast(`NYEBRAKEPET! +14% NITRO`, 1.4);
        }
      }
    }

    // Update 7 Indonesian AI Rival Racers!
    if (this.mode && this.rivals.length) {
      const finishS = this.startS + this.totalLaps * RING_LEN;
      for (const r of this.rivals) {
        if (r.body) {
          // Rival crashed (Takedown!) -> award full Nitro & respawn ahead after recovery
          if (!r._tkCounted) {
            r._tkCounted = true;
            this.takedowns++;
            this.nitro = 100;
            this.showToast(`<svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ff6b6b" stroke-width="2.2"><polygon points="12 2 15 9 22 9 16 14 18 21 12 17 6 21 8 14 2 9 9 9"/></svg> TAKEDOWN ${r.rivalDef.name.split(' · ')[0]}! NITRO PENUH!`, 2.4);
          }
          continue;
        }
        r._tkCounted = false;
        const gap = r.s - p.s;
        // Dynamic rubber-banding so packs stay thrilling across all 3 laps!
        let targetV = r.rivalDef.baseV;
        if (gap > 260) targetV *= 0.84;
        else if (gap > 140) targetV *= 0.92;
        else if (gap < -180) targetV *= 1.15;
        else if (gap < -90) targetV *= 1.07;

        // Simple obstacle avoidance against slower civilian traffic
        r.overtakeT = Math.max(0, (r.overtakeT || 0) - dt);
        for (const c of this.world.traffic) {
          if (c === r || c.isRival || c.dir < 0 || c.body) continue;
          const dAhead = c.s - r.s;
          if (dAhead > 0 && dAhead < 38 && Math.abs(c.d - r.d) < 2.2) {
            r.targetD = r.d > 3.6 ? 1.85 : 5.35;
            r.overtakeT = 1.6;
            break;
          }
        }
        if (r.overtakeT <= 0 && Math.abs(r.d - r.targetD) < 0.2) {
          r.targetD = (r.rivalIdx % 2 === 0) ? 1.95 : 5.25;
        }
        r.d += (r.targetD - r.d) * Math.min(1, dt * 3.2);
        r.cur += (targetV - r.cur) * Math.min(1, dt * 2.2);
        r.v = r.cur;
        r.s += r.cur * dt;
        r.wheel = (r.wheel || 0) + (r.cur / 0.34) * dt;
        if (r.s >= finishS && r.finishTime === null) r.finishTime = this.raceTime;
      }

      // Compute player rank (1..8)
      let ahead = 0;
      for (const r of this.rivals) if ((r.body ? r.body.s : r.s) > p.s) ahead++;
      this.pos = ahead + 1;

      // Lap progression & Finish!
      const lapNow = Math.floor(Math.max(0, p.s - this.startS) / RING_LEN) + 1;
      if (this.phase === 'racing' && lapNow > this.lap) {
        const lapDur = this.raceTime - this.lapStartT;
        if (lapDur > 15 && lapDur < this.bestLap) this.bestLap = lapDur;
        this.lapStartT = this.raceTime;
        this.lap = lapNow;
        if (this.lap > this.totalLaps) {
          this.phase = 'finished';
          this.showFinish();
        } else if (this.lap === this.totalLaps) {
          this.showToast(`<svg style="vertical-align:-2px;margin-right:3px" width="13" height="13" viewBox="0 0 24 24" fill="#ff922b" stroke="#ffd43b" stroke-width="1.5"><path d="M12 2c3 4 6 7 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3-1-3 0-5 1-7z"/></svg> LAP TERAKHIR (${this.lap}/${this.totalLaps})! GASPOL KE JOMBOR!`, 3.2);
        } else {
          this.showToast(`<svg style="vertical-align:-2px;margin-right:4px" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 21V4m0 0h14l-2.5 5L18 14H4"/></svg> LAP ${this.lap} / ${this.totalLaps} · TIME ${fmtTime(lapDur)}`, 2.8);
        }
      }
    }
  }

  showFinish() {
    if (!this.elFinish) return;
    const rankLabels = ['JUARA 1! RAJA RING ROAD', 'JUARA 2! PODIUM PERAK', 'JUARA 3! PODIUM PERUNGGU'];
    this.elFinish.querySelector('#rrr-pod-rank').textContent = `POSISI ${this.pos} / 8 · ${VEH.nom} (${VEH.plat})`;
    this.elFinish.querySelector('#rrr-pod-title').textContent = rankLabels[this.pos - 1] || `FINISH POSISI #${this.pos}!`;
    this.elFinish.querySelector('#rrr-st-time').textContent = fmtTime(this.raceTime);
    this.elFinish.querySelector('#rrr-st-best').textContent = Number.isFinite(this.bestLap) ? fmtTime(this.bestLap) : fmtTime(this.raceTime);
    this.elFinish.querySelector('#rrr-st-spd').textContent = `${Math.round(this.topSpeed)}`;

    const board = [
      { name: `KAMU (${VEH.nom})`, s: this.world.p.s, me: true, time: this.raceTime },
      ...this.rivals.map(r => ({
        name: r.rivalDef.name,
        s: r.body ? r.body.s : r.s,
        me: false,
        time: r.finishTime,
      }))
    ].sort((a, b) => b.s - a.s);

    const listEl = this.elFinish.querySelector('#rrr-standings');
    listEl.innerHTML = board.map((b, i) => `
      <div class="rrr-row ${b.me ? 'me' : ''}">
        <span>#${i + 1} ${b.name}</span>
        <span>${b.time ? fmtTime(b.time) : `+${Math.max(1, Math.round((board[0].s - b.s)))} m`}</span>
      </div>`).join('');
    this.elFinish.classList.add('on');
  }

  frame(dtReel) {
    if (!this.isJogja || this.hudHidden) return;
    const p = this.world.p;

    // Nitro vignette FX
    if (this.elFx) this.elFx.classList.toggle('on', this.nitroActive);

    // Toast fade
    if (this._toastTimer > 0) {
      this._toastTimer -= dtReel;
      if (this._toastTimer <= 0 && this.elToast) this.elToast.classList.remove('on');
    }

    // Countdown overlay
    if (this.elCount) {
      if (this.phase === 'countdown') {
        const n = Math.ceil(this.countdown);
        this.elCount.textContent = n > 0 ? String(n) : 'GO!';
        this.elCount.classList.add('on');
        this.elCount.classList.toggle('go', n <= 0);
      } else if (this.phase === 'racing' && this.raceTime < 0.85) {
        this.elCount.textContent = 'GO!';
        this.elCount.classList.add('on', 'go');
      } else {
        this.elCount.classList.remove('on', 'go');
      }
    }

    // Update telemetry text
    const kmh = Math.round(p.v * 3.6);
    const gear = kmh < 35 ? 1 : kmh < 72 ? 2 : kmh < 115 ? 3 : kmh < 162 ? 4 : kmh < 215 ? 5 : 6;
    if (this.elKmh) this.elKmh.textContent = String(kmh);
    if (this.elGear) this.elGear.textContent = 'G' + gear;
    if (this.elNitro) this.elNitro.style.width = `${Math.round(this.nitro)}%`;
    if (this.elPos) this.elPos.textContent = String(this.pos);
    if (this.elLap) this.elLap.textContent = `${Math.min(this.lap, this.totalLaps)}/${this.totalLaps}`;
    if (this.elTime) {
      this.elTime.textContent = this.mode
        ? fmtTime(this.raceTime)
        : `LAP ${Math.floor(Math.max(0, p.s - this.startS) / RING_LEN) + 1} · ${(p.s / 1000).toFixed(2)} KM`;
    }

    // Detect current Ring Road Simpang / Underpass banner!
    const sm = ringMod(p.s);
    let tun = null;
    for (const u of UNDERPASS_LABELS) if (sm >= u.s0 && sm <= u.s1) { tun = u; break; }
    if (tun) {
      if (this._inTunnel !== tun.label) {
        this._inTunnel = tun.label;
        this.showToast(`${tun.label}`, 1.8);
      }
      if (this.elSecName) this.elSecName.textContent = tun.label;
      if (this.elSecRoad) this.elSecRoad.textContent = tun.sub;
    } else {
      this._inTunnel = '';
      const sec = ringSector(p.s);
      if (sec.idx !== this._lastSecIdx) {
        this._lastSecIdx = sec.idx;
      }
      if (this.elSecName) this.elSecName.textContent = `${sec.cur.name} → ${sec.next.short} (${Math.round(sec.distNext)}m)`;
      if (this.elSecRoad) {
        const elv = ringElev(p.s);
        if (elv.u) { if (this.elSecName) this.elSecName.textContent = elv.u.label; this.elSecRoad.textContent = elv.inTunnel ? 'SUNKEN TUNNEL · -5M BELOW STREET' : 'UNDERPASS RAMP · RING ROAD'; }
        else { this.elSecRoad.textContent = sec.cur.road; }
      }
    }

    // Draw Live Ring Road Yogyakarta Minimap!
    this.drawMinimap();
  }

  drawMinimap() {
    const ctx = this.mapCtx;
    if (!ctx) return;
    const W = 304, H = 304, pad = 34, S = W - pad * 2;
    ctx.clearRect(0, 0, W, H);

    // Subtle Merapi North Indicator at top!
    ctx.fillStyle = 'rgba(255, 212, 59, 0.90)';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲ MERAPI (U)', W * 0.5, 22);

    // Draw outer dark halo & glowing Ring Road Yogyakarta polygon
    ctx.beginPath();
    for (let i = 0; i < RING_MAP_PTS.length; i++) {
      const [nx, ny] = RING_MAP_PTS[i];
      const x = pad + nx * S, y = pad + ny * S;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 7;
    ctx.stroke();

    // Subtle city center label "JOGJA"
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText('JOGJA', W * 0.5, H * 0.52);

    // Key landmark dots & short labels (JOMBOR, JAKAL, JANTI, GIWANGAN, GAMPING)
    const keyJ = [0, 2, 4, 6, 10];
    for (const j of keyJ) {
      const sp = RING_SIMPANG[j];
      const x = pad + sp.mx * S, y = pad + sp.my * S;
      ctx.beginPath();
      ctx.arc(x, y, j === 0 ? 7 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = j === 0 ? '#ff4d2e' : '#2ed573';
      ctx.fill();
    }

    // Rival racer dots
    const tmp = {};
    for (const r of this.rivals) {
      const rs = r.body ? r.body.s : r.s;
      this.world.road.at(rs, tmp);
      const [nx, ny] = ringToMap(tmp.x, tmp.z);
      ctx.beginPath();
      ctx.arc(pad + nx * S, pad + ny * S, 6, 0, Math.PI * 2);
      ctx.fillStyle = r.rivalDef.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#000';
      ctx.stroke();
    }

    // Player pulsing arrow on the Ring Road!
    this.world.road.at(this.world.p.s, tmp);
    const [px, py] = ringToMap(tmp.x, tmp.z);
    const ux = pad + px * S, uy = pad + py * S;
    ctx.save();
    ctx.translate(ux, uy);
    ctx.rotate(tmp.th);
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fillStyle = '#ffd43b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#090a0d';
    ctx.stroke();
    ctx.restore();
  }
}
