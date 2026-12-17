// Ring Road Rush V4 — Endless Ring Road Survival Loop + Score + Crash = Game Over + Leaderboard
import { RING_LEN, RING_SIMPANG, RING_MAP_PTS, ringMod, ringSector, ringToMap } from './jogja_ring.js';
import { MONDE, allerMonde } from './monde.js';
import { VEH } from './vehicule.js';
import { getPlayerName, submitScore, fmtSurvivalTime } from './leaderboard.js';

const UNDERPASS_LABELS = [
  { s0: 185,  s1: 285,  label: 'JOMBOR UNDERPASS',    sub: 'NORTH RING ROAD · STAY SHARP' },
  { s0: 655,  s1: 795,  label: 'KALIURANG UNDERPASS', sub: 'JL. KALIURANG · KENTUNGAN' },
  { s0: 5015, s1: 5125, label: 'DEMAK IJO UNDERPASS', sub: 'APPROACHING MOUNT MERAPI' },
];

export class Race {
  constructor(world, crash, sound, query) {
    this.world = world;
    this.crash = crash;
    this.sound = sound;
    this.Q = query;
    this.isJogja = !!MONDE.ring;
    this.mode = this.isJogja; // Always Endless Survival Loop in Ring Road Jogja!
    this.hudHidden = query.get('hud') === '0' || (query.has('cap') && query.get('hud') !== '1');
    this.playerName = getPlayerName() || 'JogjaRacer';

    this.startS = 40;
    this.phase = 'racing'; // racing | wrecked | gameover
    this.raceTime = 0;
    this.score = 0;
    this.lap = 1;
    this.distM = 0;
    this.prevS = 40;
    this.topSpeed = 0;
    this.nearMisses = 0;
    this.integrity = 100;
    this._crashHandled = false;
    this._lastMhId = 0;
    this._lastV = 21;
    this.wreckTimer = 0;
    this.submitted = false;
    this.lastMul = 1.0;

    // Nitro Gaspol gauge (0..100) + Mobile Touch Controls
    this.nitro = 75;
    this.nitroActive = false;
    this.touchNitro = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchGas = false;
    this.touchBrake = false;
    this.touchMode = query.get('touch') === '1' || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
    if (query.get('touch') === '1') document.body.classList.add('rrr-touch-on');

    this._nearSet = new WeakSet();
    this._inTunnel = '';
    this._toastT = 0;
    this._el = null;
    this.rivals = []; // Keep empty so main.js rival hooks stay clean

    if (this.crash && this.isJogja && !query.has('cap')) {
      this.crash.noAutoRespawn = false;
    }
    if (this.isJogja && !this.hudHidden) this._buildHud();
  }

  _buildHud() {
    if (document.getElementById('rrr-hud')) return;
    const d = document.createElement('div');
    d.id = 'rrr-hud';
    d.innerHTML = `
      <div class="rrr-top-left">
        <div class="rrr-score-box">
          <div class="rrr-score-hdr">
            <span>SCORE</span>
            <em id="rrr-mul">x1.0</em>
          </div>
          <div class="rrr-score-val" id="rrr-score">0</div>
          <div class="rrr-meta-row">
            <span>⏱ <b id="rrr-time">0:00</b></span>
            <span>🔄 LAP <b id="rrr-lap">1</b></span>
            <span>🛣 <b id="rrr-dist">0.0</b> km</span>
          </div>
          <div class="rrr-racer-tag">👤 ${this.playerName} · ${VEH.nom}</div>
        </div>
      </div>

      <div class="rrr-top-right">
        <div class="rrr-map-wrap">
          <canvas id="rrr-map" width="136" height="136"></canvas>
          <div class="rrr-sector" id="rrr-sector">NORTH RING ROAD</div>
        </div>
        <div class="rrr-quick-btns">
          <button type="button" id="rrr-btn-time">${MONDE.nuit ? '☀ DAY' : '🌧 NIGHT'}</button>
          <button type="button" id="rrr-btn-menu">🏠 MENU</button>
        </div>
      </div>

      <div class="rrr-toast" id="rrr-toast"></div>
      <div class="rrr-tunnel" id="rrr-tunnel"><b></b><span></span></div>

      <div class="rrr-bot-right">
        <div class="rrr-int-wrap">
          <div class="rrr-int-hdr"><span>🛡️ INTEGRITY</span><b id="rrr-int-val">100%</b></div>
          <div class="rrr-int-bar"><div class="rrr-int-fill" id="rrr-int-fill" style="width:100%"></div></div>
        </div>
        <div class="rrr-spd"><b id="rrr-kmh">0</b><span>KM/H · MAX ${VEH.maxKmh}</span></div>
        <div class="rrr-nitro-wrap">
          <span>NITRO</span>
          <div class="rrr-nitro-bar"><i id="rrr-nitro-fill" style="width:75%"></i></div>
        </div>
      </div>

      <div class="rrr-touch-pad" id="rrr-touch-pad">
        <div class="tp-left">
          <button type="button" class="tp-btn" id="tp-l">◀</button>
          <button type="button" class="tp-btn" id="tp-r">▶</button>
        </div>
        <div class="tp-right">
          <button type="button" class="tp-btn tp-nitro" id="tp-n">🔥 NITRO</button>
          <div class="tp-pedals">
            <button type="button" class="tp-btn tp-brk" id="tp-b">BRAKE</button>
            <button type="button" class="tp-btn tp-gas" id="tp-g">GAS</button>
          </div>
        </div>
      </div>

      <div class="rrr-gameover" id="rrr-gameover" style="display:none">
        <div class="go-card">
          <div class="go-eyebrow">VEHICLE WRECKED · RUN ENDED</div>
          <h2 class="go-title">GAME OVER</h2>
          <div class="go-score-hero">
            <span id="go-rank-badge">RANK #1</span>
            <b id="go-final-score">0</b>
          </div>
          <div class="go-stats">
            <div><em>TIME</em><b id="go-time">0:00</b></div>
            <div><em>LAPS</em><b id="go-laps">1</b></div>
            <div><em>DISTANCE</em><b id="go-dist">0.0 km</b></div>
            <div><em>TOP SPEED</em><b id="go-spd">0 km/h</b></div>
            <div><em>NEAR MISS</em><b id="go-nm">0</b></div>
          </div>
          <div class="go-lb-title">🏆 RING ROAD LEADERBOARD</div>
          <div class="go-lb" id="go-lb"></div>
          <div class="go-btns">
            <button type="button" class="go-btn pri" id="go-retry">PLAY AGAIN</button>
            <button type="button" class="go-btn" id="go-menu">GARAGE &amp; NAME</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(d);
    this._el = {
      root: d,
      score: d.querySelector('#rrr-score'),
      mul: d.querySelector('#rrr-mul'),
      time: d.querySelector('#rrr-time'),
      lap: d.querySelector('#rrr-lap'),
      dist: d.querySelector('#rrr-dist'),
      kmh: d.querySelector('#rrr-kmh'),
      intVal: d.querySelector('#rrr-int-val'),
      intFill: d.querySelector('#rrr-int-fill'),
      nitro: d.querySelector('#rrr-nitro-fill'),
      sector: d.querySelector('#rrr-sector'),
      toast: d.querySelector('#rrr-toast'),
      tunnel: d.querySelector('#rrr-tunnel'),
      map: d.querySelector('#rrr-map'),
      go: d.querySelector('#rrr-gameover'),
      goRank: d.querySelector('#go-rank-badge'),
      goScore: d.querySelector('#go-final-score'),
      goTime: d.querySelector('#go-time'),
      goLaps: d.querySelector('#go-laps'),
      goDist: d.querySelector('#go-dist'),
      goSpd: d.querySelector('#go-spd'),
      goNm: d.querySelector('#go-nm'),
      goLb: d.querySelector('#go-lb'),
    };

    d.querySelector('#rrr-btn-time').addEventListener('click', () => {
      allerMonde(MONDE.nuit ? 'jogja' : 'jogja_malam');
    });
    d.querySelector('#rrr-btn-menu').addEventListener('click', () => {
      location.href = '?veh=' + VEH.id + '&monde=' + MONDE.id;
    });
    d.querySelector('#go-retry').addEventListener('click', () => {
      location.reload();
    });
    d.querySelector('#go-menu').addEventListener('click', () => {
      location.href = '?veh=' + VEH.id + '&monde=' + MONDE.id;
    });

    const bindTouch = (id, key) => {
      const btn = d.querySelector(id);
      if (!btn) return;
      const set = (v) => (e) => { e.preventDefault(); e.stopPropagation(); this[key] = v; btn.classList.toggle('down', v); };
      btn.addEventListener('pointerdown', set(true));
      btn.addEventListener('pointerup', set(false));
      btn.addEventListener('pointercancel', set(false));
      btn.addEventListener('pointerleave', set(false));
    };
    bindTouch('#tp-l', 'touchLeft');
    bindTouch('#tp-r', 'touchRight');
    bindTouch('#tp-g', 'touchGas');
    bindTouch('#tp-b', 'touchBrake');
    bindTouch('#tp-n', 'touchNitro');
  }

  _toast(msg) {
    if (!this._el) return;
    this._el.toast.textContent = msg;
    this._el.toast.classList.add('on');
    this._toastT = 1.6;
  }

  triggerGameOver() {
    if (this.phase === 'gameover') return;
    this.phase = 'gameover';
    if (!this.submitted) {
      this.submitted = true;
      const res = submitScore({
        name: this.playerName,
        score: this.score,
        timeSec: this.raceTime,
        laps: Math.max(0, this.lap - 1),
        distKm: this.distM / 1000,
        topSpeed: this.topSpeed,
        nearMisses: this.nearMisses,
        vehicle: VEH.nom,
      });
      if (this._el) {
        this._el.goRank.textContent = res.isNewBest ? `★ NEW BEST · RANK #${res.rank}` : `RANK #${res.rank}`;
        this._el.goScore.textContent = Math.round(this.score).toLocaleString();
        this._el.goTime.textContent = fmtSurvivalTime(this.raceTime);
        this._el.goLaps.textContent = String(Math.max(0, this.lap - 1));
        this._el.goDist.textContent = (this.distM / 1000).toFixed(2) + ' km';
        this._el.goSpd.textContent = Math.round(this.topSpeed) + ' km/h';
        this._el.goNm.textContent = String(this.nearMisses);
        this._el.goLb.innerHTML = res.entries.slice(0, 8).map((e, i) => {
          const isCur = e.id === res.entry.id;
          return `<div class="go-lb-row${isCur ? ' cur' : ''}">
            <span>#${i + 1}</span>
            <b>${e.name}</b>
            <small>${e.vehicle}</small>
            <em>${e.score.toLocaleString()}</em>
          </div>`;
        }).join('');
        this._el.go.style.display = 'flex';
      }
    }
  }

  step(dt, keys) {
    if (!this.isJogja) return;
    const p = this.world.p;
    const kmh = Math.abs(p.v || 0) * 3.6;

    // Detect fatal crash -> 2.4s dramatic slow-motion crash spectacle -> Game Over!
        // V4.3 Motorbike wipeout handler: car takes only -4% bumper scratch and keeps driving!
    if (this.phase === 'racing' && this.crash && this.crash.lastMotorHit && this.crash.lastMotorHit.id !== this._lastMhId) {
      this._lastMhId = this.crash.lastMotorHit.id;
      this.integrity = Math.max(5, this.integrity - 4);
      this.score += 100;
      this._toast('🏍️ MOTORBIKE WIPED OUT! (-4% BUMPER)');
    }
    // V4.1 Non-Total Crash Recovery + Car Integrity (100% -> 0%)
    if (this.phase === 'racing' && this.crash) {
      if (this.crash.playerDyn && !this._crashHandled) {
        this._crashHandled = true;
        const impactKmh = Math.max(kmh, Math.abs(this._lastV || 0) * 3.6);
        const dmg = impactKmh >= 185 ? 100 : Math.round(Math.min(54, Math.max(28, impactKmh * 0.34)));
        this.integrity = Math.max(0, this.integrity - dmg);
        if (this.integrity <= 0) {
          this.crash.noAutoRespawn = true;
          this.phase = 'wrecked';
          this.wreckTimer = 0;
          this._toast('💥 TOTALED! VEHICLE WRECKED!');
        } else {
          this.crash.noAutoRespawn = false;
          this._toast(`⚠️ DAMAGED -${dmg}% · INTEGRITY ${this.integrity}%`);
        }
      } else if (!this.crash.playerDyn && this._crashHandled) {
        this._crashHandled = false;
        this._toast(`✅ RECOVERED · INTEGRITY ${this.integrity}%`);
      }
    }
    if (this.phase === 'racing' && !(this.crash && this.crash.playerDyn)) {
      this._lastV = p.v || 0;
    }
    if (this.phase === 'wrecked') {
      this.wreckTimer += Math.min(dt, 0.05);
      if (this.wreckTimer >= 2.35) this.triggerGameOver();
    }
    if (this.phase === 'racing') {
      this.raceTime += dt;
      if (kmh > this.topSpeed) this.topSpeed = kmh;

      // Distance & endless 360-degree Ring Road loop lap counter
      const ds = Math.max(0, (p.s - this.prevS));
      if (ds < 120) this.distM += ds;
      this.prevS = p.s;
      const newLap = Math.floor(Math.max(0, p.s - this.startS) / RING_LEN) + 1;
      if (newLap > this.lap) {
        this.lap = newLap;
        this.score += 1500;
        this._toast(`🏁 LAP ${this.lap - 1} COMPLETE! +1,500`);
      }

      // Speed multiplier & continuous survival scoring (requires moving > 35 km/h)
      const mul = kmh >= 195 ? 3.0 : (kmh >= 150 ? 2.0 : (kmh >= 110 ? 1.5 : 1.0));
      this.lastMul = mul;
      if (kmh > 35) {
        this.score += dt * (45 + kmh * 0.65) * mul;
      }

      // Nitro recharge & boost
      const wantNitro = !!(this.touchNitro || this._shiftHeld || (keys && typeof keys.has === 'function' && (keys.has('ShiftLeft') || keys.has('ShiftRight'))));
      this.nitroActive = wantNitro && this.nitro > 4 && kmh > 25;
      if (this.nitroActive) {
        this.nitro = Math.max(0, this.nitro - dt * 28);
        p.v = Math.min(VEH.nitroMax || 56, p.v + dt * 16);
      } else {
        const cap = VEH.vmax || 50;
        if (p.v > cap) p.v = Math.max(cap, p.v - dt * 14);
        this.nitro = Math.min(100, this.nitro + dt * 9.5);
      }

      // Near-miss bonus check against traffic cars
      const cars = this.world.traffic || [];
      for (const c of cars) {
        if (!c || this._nearSet.has(c)) continue;
        const dd = Math.abs((c.d || 0) - p.d);
        const dsC = Math.abs((c.s || 0) - p.s);
        if (dsC < 3.6 && dd > 1.75 && dd < 3.4 && kmh > 95) {
          this._nearSet.add(c);
          this.nearMisses++;
          this.score += 250;
          this.nitro = Math.min(100, this.nitro + 18);
          this._toast('⚡ NEAR MISS! +250');
        }
      }
    }

    if (this._toastT > 0) {
      this._toastT -= dt;
      if (this._toastT <= 0 && this._el) this._el.toast.classList.remove('on');
    }

    // Tunnel banner check
    const sm = ringMod(p.s);
    const tun = UNDERPASS_LABELS.find(u => sm >= u.s0 && sm <= u.s1);
    const tName = tun ? tun.label : '';
    if (tName !== this._inTunnel && this._el) {
      this._inTunnel = tName;
      if (tun) {
        this._el.tunnel.querySelector('b').textContent = tun.label;
        this._el.tunnel.querySelector('span').textContent = tun.sub;
        this._el.tunnel.classList.add('on');
      } else {
        this._el.tunnel.classList.remove('on');
      }
    }

    this._updateHud(kmh, sm);
  }

  _updateHud(kmh, sm) {
    if (!this._el) return;
    this._el.score.textContent = Math.round(this.score).toLocaleString();
    this._el.mul.textContent = `x${this.lastMul.toFixed(1)}`;
    this._el.mul.classList.toggle('hot', this.lastMul >= 2.0);
    this._el.time.textContent = fmtSurvivalTime(this.raceTime);
    this._el.lap.textContent = String(this.lap);
    this._el.dist.textContent = (this.distM / 1000).toFixed(1);
    this._el.kmh.textContent = String(Math.round(kmh));
    if (this._el.intVal && this._el.intFill) {
      this._el.intVal.textContent = this.integrity + '%';
      this._el.intFill.style.width = this.integrity + '%';
      this._el.intFill.style.background = this.integrity > 60 ? '#22c55e' : (this.integrity > 30 ? '#f59e0b' : '#ef4444');
    }
    this._el.nitro.style.width = `${Math.round(this.nitro)}%`;
    const _sec = ringSector(sm); this._el.sector.textContent = (_sec && _sec.cur && _sec.cur.name) || 'RING ROAD YOGYAKARTA';
    this._drawMinimap(sm);
  }

  _drawMinimap(sm) {
    const cv = this._el && this._el.map;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    RING_MAP_PTS.forEach((pt, i) => {
      const x = 14 + pt[0] * (W - 28), y = 14 + pt[1] * (H - 28);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();

    const pos = ringToMap(sm);
    const px = 14 + pos[0] * (W - 28), py = 14 + pos[1] * (H - 28);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  pushRivals() {}
  feedRoad() {}
  touchInput() {
    return {
      left: this.touchLeft,
      right: this.touchRight,
      gas: this.touchGas,
      brake: this.touchBrake,
      nitro: this.touchNitro,
    };
  }

  // Compatibility hooks expected by main.js simulation loop
  pilote(inp, keys) {
    this._shiftHeld = !!(keys && typeof keys.has === 'function' && (keys.has('ShiftLeft') || keys.has('ShiftRight')));
    if (!this.isJogja || !inp) return;
    if (this.phase === 'gameover' || this.phase === 'wrecked') {
      inp.steer = 0; inp.gas = 0; inp.brake = 1;
      return;
    }
    if (this.touchLeft) inp.steer = -1;
    else if (this.touchRight) inp.steer = 1;
    if (this.touchGas) inp.gas = 1;
    if (this.touchBrake) inp.brake = 1;
  }
  frame(dtReel) { if (this._el && this.phase === 'racing') this._updateHud(Math.abs(this.world.p.v || 0) * 3.6, ringMod(this.world.p.s)); }
  update(dt, keys) { this.step(dt, keys); }
  tick(dt, keys) { this.step(dt, keys); }
  drawRivals() {}
  onCrash() {
    if (this.phase === 'racing') {
      this.phase = 'wrecked';
      this.wreckTimer = 0;
      this._toast('💥 VEHICLE WRECKED!');
    }
  }

}
