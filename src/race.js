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
          <button type="button" id="rrr-btn-cam" onclick="window.cycleCam&&window.cycleCam()">📷 CAM</button>
          <button type="button" id="rrr-btn-menu">☰ MENU</button>
        </div>
      </div>

      <div class="rrr-toast" id="rrr-toast"></div>
      <div class="rrr-signal" id="rrr-signal"></div>
      <div class="rrr-challenge" id="rrr-challenge" style="display:none"></div>
      <div class="rrr-lap-banner" id="rrr-lap-banner"></div>
      <div class="rrr-tunnel" id="rrr-tunnel"><b></b><span></span></div>

      <div class="rrr-bot-right">
        <div class="rrr-int-wrap">
          <div class="rrr-int-hdr"><span>BODY</span><b id="rrr-int-val">100%</b></div>
          <div class="rrr-int-bar"><div class="rrr-int-fill" id="rrr-int-fill" style="width:100%"></div></div>
        </div>
        <div class="rrr-spd"><b id="rrr-kmh">0</b><span>KM/H</span></div>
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
          <div class="go-snap-wrap" id="go-snap-wrap" style="display:none">
            <img id="go-snap-img" alt="Crash Snapshot" />
            <div class="go-stamp" id="go-stamp">WRECKED</div>
          </div>
          <div class="go-share-row">
            <button type="button" class="go-btn share" id="go-share-card">📸 SHARE STORY CARD</button>
            <button type="button" class="go-btn chal" id="go-challenge">🔥 CHALLENGE A FRIEND</button>
          </div>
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
      signal: d.querySelector('#rrr-signal'),
      chal: d.querySelector('#rrr-challenge'),
      lapBanner: d.querySelector('#rrr-lap-banner'),
      goSnapWrap: d.querySelector('#go-snap-wrap'),
      goSnapImg: d.querySelector('#go-snap-img'),
      goStamp: d.querySelector('#go-stamp'),
    };
    // V61_SHARE_AND_SIGNALS: Incoming Friend Challenge (?beat=14820&by=Hanif)
    this.beatScore = parseInt(this.Q.get('beat') || '0', 10) || 0;
    this.beatBy = (this.Q.get('by') || '').slice(0, 18);
    this.beatDone = false;
    if (this.beatScore > 0 && this.beatBy && this._el.chal) {
      this._el.chal.style.display = 'flex';
      this._el.chal.innerHTML = `<span>🎯 BEAT <b>${this.beatBy.toUpperCase()}</b>'S ${this.beatScore.toLocaleString()} PTS</span>`;
    }
    d.querySelector('#go-share-card')?.addEventListener('click', () => this.shareStoryCard());
    d.querySelector('#go-challenge')?.addEventListener('click', () => this.copyChallenge());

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
        this._el.goLb.innerHTML = res.entries.slice(0, 4).map((e, i) => {
          const isCur = e.id === res.entry.id;
          return `<div class="go-lb-row${isCur ? ' cur' : ''}">
            <span>#${i + 1}</span>
            <b>${e.name}</b>
            <small>${e.vehicle}</small>
            <em>${e.score.toLocaleString()}</em>
          </div>`;
        }).join('');
        if (this._el.goSnapWrap && this._crashSnap) {
          this._el.goSnapImg.src = this._crashSnap;
          const sec = ringSector(this.world.p.s);
          const causeMap = { polisi: 'BUSTED BY PATWAL', alphard: 'VIP CONVOY CRASH', bus: 'CLIPPED TRANS JOGJA', ojol: 'SCOOTER CHAOS', motor: 'BIKE TANGLE' };
          this._el.goStamp.textContent = causeMap[this._wreckCause] || (`WRECKED · ${(sec.name || 'RING ROAD').split(' ')[0]}`);
          this._el.goSnapWrap.style.display = 'block';
        }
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
    // V6.1 Light Side-Graze Handler: NEVER Game Over! Sparks + small scratch + keep driving!
    if (this.phase === 'racing' && this.crash && this.crash.lastGraze && this.crash.lastGraze.id !== this._lastGrzId) {
      this._lastGrzId = this.crash.lastGraze.id;
      const gd = this.crash.lastGraze.dmg || 6;
      this.integrity = Math.max(5, this.integrity - gd);
      const gs = this.crash.lastGraze.sev || 0; this._toast(gs < 5.0 ? `🛡️ BUMPER TAP -${gd}%` : gs < 10.0 ? `⚡ LIGHT BUMP -${gd}% · KEEP GOING!` : `⚡ SIDE GRAZE -${gd}% · KEEP GOING!`);
    }
    // V6.1 Motorbike Hit Handler: realistic low-side clip (-2%) vs direct hit (-4%)
    if (this.phase === 'racing' && this.crash && this.crash.lastMotorHit && this.crash.lastMotorHit.id !== this._lastMhId) {
      this._lastMhId = this.crash.lastMotorHit.id;
      const isLight = !!this.crash.lastMotorHit.light;
      this.integrity = Math.max(5, this.integrity - (isLight ? 2 : 4));
      this.score += 100;
      this._toast(isLight ? '🏍️ SCOOTER CLIPPED! (-2% SCRATCH)' : '🏍️ MOTORBIKE DOWN! (-4% BUMPER)');
    }
    // V6.1 Severity-Based Crash Damage (uses real collision closing speed `lastImpactSev`, NEVER raw forward speed!)
    if (this.phase === 'racing' && this.crash) {
      if (this.crash.playerDyn && !this._crashHandled) {
        this._crashHandled = true;
        const sev = this.crash.lastImpactSev || Math.max(8, Math.abs(this._lastV || 0) * 0.45);
        const dmg = sev >= 34 ? 100 : sev >= 22 ? Math.round(36 + (sev - 22) * 3.8) : Math.round(Math.min(32, Math.max(14, sev * 1.45)));
        this.integrity = Math.max(0, this.integrity - dmg);
        if (this.integrity <= 0) {
          this.crash.noAutoRespawn = true;
          this.phase = 'wrecked';
          this.wreckTimer = 0;
          this._crashSnap = window.game?.getCanvasSnap ? window.game.getCanvasSnap() : null;
          this._wreckCause = this.crash.lastHitKind || 'traffic';
          this._toast('💥 VEHICLE TOTALED!');
        } else {
          this.crash.noAutoRespawn = false;
          this._toast(`⚠️ HARD IMPACT -${dmg}% · INTEGRITY ${this.integrity}%`);
        }
      } else if (!this.crash.playerDyn && this._crashHandled) {
        this._crashHandled = false;
        this._toast(`✅ BACK ON TRACK · INTEGRITY ${this.integrity}%`);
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
        this.score += 2500;
        this.integrity = Math.min(100, this.integrity + 25);
        this._toast(`🏁 FULL RING ROAD LAP ${this.lap - 1} COMPLETE! +2,500 PTS · +25% REPAIR`);
        if (this._el && this._el.lapBanner) {
          this._el.lapBanner.innerHTML = `<div class="lap-sub">FULL 360° YOGYAKARTA RING ROAD</div><div class="lap-big">🏁 LAP ${this.lap - 1} COMPLETE!</div><div class="lap-bonus">+2,500 PTS · +25% INTEGRITY REPAIR</div>`;
          this._el.lapBanner.classList.add('on');
          clearTimeout(this._lapBanT);
          this._lapBanT = setTimeout(() => this._el?.lapBanner?.classList.remove('on'), 3800);
        }
      }
      // Friend Challenge Check (?beat=...)
      if (this.beatScore > 0 && !this.beatDone && this.score >= this.beatScore) {
        this.beatDone = true;
        this._toast(`🏆 YOU BEAT ${this.beatBy.toUpperCase()}'S RECORD!`);
        if (this._el && this._el.chal) {
          this._el.chal.classList.add('beaten');
          this._el.chal.innerHTML = `<span>🏆 RECORD BEATEN! YOU PASSED ${this.beatBy.toUpperCase()}!</span>`;
        }
      }
      // Fast Intersection Red-Light HUD & Clean Stop-and-Go Bonus!
      if (this._el && this._el.signal && typeof this.world.feu === 'function') {
        const JCT_S = 480;
        const jNext = Math.ceil((p.s + 4) / JCT_S);
        const distJ = jNext * JCT_S - p.s;
        if (distJ > 4 && distJ < 95) {
          const st = this.world.feu(jNext);
          if (st.bd === 0) {
            const remS = Math.ceil(st.rem || 2);
            this._el.signal.className = 'rrr-signal on red';
            this._el.signal.textContent = `🔴 RED LIGHT AHEAD · ${remS}s`;
            if (distJ < 36 && kmh < 18) this._stoppedForJ = jNext;
          } else if (st.bd === 1) {
            this._el.signal.className = 'rrr-signal on amber';
            this._el.signal.textContent = '🟡 YELLOW LIGHT · CAUTION';
          } else {
            if (this._stoppedForJ === jNext) {
              this._stoppedForJ = -1;
              this.score += 500;
              this.nitro = Math.min(100, this.nitro + 40);
              this._toast('🟢 CLEAN GREEN LAUNCH! +500 PTS · +40% NITRO');
            }
            this._el.signal.className = 'rrr-signal on green';
            this._el.signal.textContent = '🟢 GREEN LIGHT · GO!';
          }
        } else {
          this._el.signal.className = 'rrr-signal';
        }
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


  _rankTitle() {
    if (this.score >= 25000) return 'RING ROAD LEGEND';
    if (this.score >= 14000) return 'PATWAL OUTLAW';
    if (this.topSpeed >= 220) return 'SPEED DEMON';
    if (this.nearMisses >= 6) return 'LANE SPLITTER';
    return MONDE.nuit ? 'JOGJA NIGHT RUNNER' : 'STREET RACER';
  }

  copyChallenge() {
    const sc = Math.round(this.score);
    const nm = encodeURIComponent(this.playerName || 'Racer');
    const url = `https://utaproduktif.github.io/ring-road-rush/?beat=${sc}&by=${nm}&veh=${VEH.id}`;
    const txt = `🏎️ RING ROAD RACE · YOGYAKARTA\n🏆 ${sc.toLocaleString()} PTS | ⚡ ${Math.round(this.topSpeed)} KM/H | 🏁 ${Math.max(0, this.lap - 1)} LAPS\n🎖️ Title: ${this._rankTitle()} (${VEH.nom})\nCan you beat my run? 👉 ${url}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => this._toast('🔥 CHALLENGE LINK COPIED! PASTE TO SHARE')).catch(() => {});
    }
    if (navigator.share) {
      navigator.share({ title: 'Ring Road Race — Yogyakarta', text: txt, url }).catch(() => {});
    }
  }

  async shareStoryCard() {
    // Generate 1080x1920 (9:16) Forza-style Race Report Card PNG for IG Story / WhatsApp / X!
    const W = 1080, H = 1920;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#090d18'); bg.addColorStop(0.55, '#11182c'); bg.addColorStop(1, '#070a12');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    // Header
    g.fillStyle = '#facc15'; g.font = '900 34px Inter, system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('YOGYAKARTA · 360° CIRCUIT', W / 2, 110);
    g.fillStyle = '#ffffff'; g.font = 'italic 900 84px Inter, system-ui, sans-serif';
    g.fillText('RING ROAD RACE', W / 2, 200);

    // Crash Freeze-Frame Snapshot
    const drawCardRest = () => {
      const rank = this._rankTitle();
      g.fillStyle = 'rgba(250,204,21,0.16)'; g.fillRect(140, 920, W - 280, 74);
      g.strokeStyle = '#facc15'; g.lineWidth = 3; g.strokeRect(140, 920, W - 280, 74);
      g.fillStyle = '#fde68a'; g.font = '900 38px Inter, system-ui, sans-serif';
      g.fillText(`🎖️ ${rank}`, W / 2, 970);

      g.fillStyle = '#94a3b8'; g.font = '700 30px Inter, system-ui, sans-serif';
      g.fillText(`${(this.playerName || 'RACER').toUpperCase()} · ${VEH.nom.toUpperCase()}`, W / 2, 1065);
      g.fillStyle = '#ffffff'; g.font = '900 128px Inter, system-ui, sans-serif';
      g.fillText(Math.round(this.score).toLocaleString(), W / 2, 1205);
      g.fillStyle = '#facc15'; g.font = '800 32px Inter, system-ui, sans-serif';
      g.fillText('TOTAL SCORE', W / 2, 1255);

      const stats = [
        ['TOP SPEED', `${Math.round(this.topSpeed)} KM/H`],
        ['DISTANCE', `${(this.distM / 1000).toFixed(2)} KM`],
        ['LAPS', `${Math.max(0, this.lap - 1)}`],
        ['NEAR MISS', `${this.nearMisses}`],
      ];
      stats.forEach(([k, v], idx) => {
        const col = idx % 2, row = Math.floor(idx / 2);
        const bx = 90 + col * 470, by = 1320 + row * 165;
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(bx, by, 430, 138);
        g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 2; g.strokeRect(bx, by, 430, 138);
        g.fillStyle = '#94a3b8'; g.font = '700 26px Inter, system-ui, sans-serif'; g.fillText(k, bx + 215, by + 48);
        g.fillStyle = '#ffffff'; g.font = '900 48px Inter, system-ui, sans-serif'; g.fillText(v, bx + 215, by + 108);
      });

      g.fillStyle = '#facc15'; g.font = '800 32px Inter, system-ui, sans-serif';
      g.fillText('CAN YOU BEAT MY RUN?', W / 2, 1745);
      g.fillStyle = '#e2e8f0'; g.font = '700 30px Inter, system-ui, sans-serif';
      g.fillText('utaproduktif.github.io/ring-road-rush', W / 2, 1800);

      cv.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'ring-road-race-card.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: 'Ring Road Race — Yogyakarta' }); return; } catch (e) {}
        }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'ring-road-race-card.png'; a.click();
        this._toast('📸 9:16 STORY CARD SAVED!');
      }, 'image/png');
    };

    if (this._crashSnap) {
      const img = new Image();
      img.onload = () => {
        g.save();
        g.beginPath(); g.roundRect(70, 260, W - 140, 610, 28); g.clip();
        g.drawImage(img, 70, 260, W - 140, 610);
        g.restore();
        g.strokeStyle = 'rgba(250,204,21,0.65)'; g.lineWidth = 4;
        g.beginPath(); g.roundRect(70, 260, W - 140, 610, 28); g.stroke();
        // Bold tilted stamp
        g.save(); g.translate(W / 2, 565); g.rotate(-0.08);
        g.fillStyle = 'rgba(220,38,38,0.88)'; g.fillRect(-360, -48, 720, 96);
        g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(-360, -48, 720, 96);
        g.fillStyle = '#ffffff'; g.font = '900 44px Inter, system-ui, sans-serif';
        g.fillText(this._el?.goStamp?.textContent || 'WRECKED ON RING ROAD', 0, 16);
        g.restore();
        drawCardRest();
      };
      img.onerror = drawCardRest;
      img.src = this._crashSnap;
    } else {
      drawCardRest();
    }
  }
}
