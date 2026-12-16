// Ring Road Rush V4 — Player Profile & Persistent Leaderboard
const KEY_NAME = 'rrr-player-name';
const KEY_BOARD = 'rrr-v4-leaderboard';

const SEED_ENTRIES = [
  { name: 'JomborKing',   score: 26400, timeSec: 184, laps: 3, distKm: 17.8, topSpeed: 248, nearMisses: 19, vehicle: 'CIVIC TYPE R FL5', seed: true },
  { name: 'JakalDrift',   score: 21250, timeSec: 151, laps: 2, distKm: 14.2, topSpeed: 235, nearMisses: 15, vehicle: 'HONDA JAZZ RS',    seed: true },
  { name: 'Patwal_DIY',   score: 17800, timeSec: 128, laps: 2, distKm: 11.9, topSpeed: 229, nearMisses: 12, vehicle: 'TOYOTA FORTUNER',  seed: true },
  { name: 'MerapiRun',    score: 14600, timeSec: 109, laps: 2, distKm: 10.1, topSpeed: 241, nearMisses: 10, vehicle: 'KAWASAKI NINJA H2',seed: true },
  { name: 'TuguMidnight', score: 11900, timeSec: 92,  laps: 1, distKm: 8.4,  topSpeed: 224, nearMisses: 8,  vehicle: 'TOYOTA GR YARIS',  seed: true },
  { name: 'MonjaliGT',    score: 9450,  timeSec: 76,  laps: 1, distKm: 6.8,  topSpeed: 216, nearMisses: 7,  vehicle: 'TOYOTA ALPHARD',   seed: true },
  { name: 'JantiBoost',   score: 7300,  timeSec: 61,  laps: 1, distKm: 5.4,  topSpeed: 208, nearMisses: 5,  vehicle: 'HONDA JAZZ RS',    seed: true },
  { name: 'CondongRacer', score: 5400,  timeSec: 47,  laps: 1, distKm: 4.1,  topSpeed: 196, nearMisses: 4,  vehicle: 'CIVIC TYPE R FL5', seed: true },
  { name: 'BantulFast',   score: 3850,  timeSec: 34,  laps: 0, distKm: 2.9,  topSpeed: 185, nearMisses: 2,  vehicle: 'TOYOTA GR YARIS',  seed: true },
  { name: 'MalioboroX',   score: 2200,  timeSec: 21,  laps: 0, distKm: 1.7,  topSpeed: 172, nearMisses: 1,  vehicle: 'HONDA JAZZ RS',    seed: true },
];

export function getPlayerName() {
  try { return (localStorage.getItem(KEY_NAME) || '').trim(); } catch { return ''; }
}

export function setPlayerName(name) {
  const clean = String(name || '').trim().slice(0, 18);
  try { localStorage.setItem(KEY_NAME, clean); } catch {}
  return clean;
}

export function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(KEY_BOARD);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return SEED_ENTRIES.map(e => ({ ...e }));
}

export function saveLeaderboard(entries) {
  try { localStorage.setItem(KEY_BOARD, JSON.stringify(entries.slice(0, 25))); } catch {}
}

export function submitScore({ name, score, timeSec, laps, distKm, topSpeed, nearMisses, vehicle }) {
  const cleanName = (name || getPlayerName() || 'JogjaRacer').trim().slice(0, 18);
  const s = Math.max(0, Math.round(score || 0));
  const list = loadLeaderboard();
  const prevBest = list
    .filter(e => !e.seed && e.name.toLowerCase() === cleanName.toLowerCase())
    .reduce((m, e) => Math.max(m, e.score), 0);
  const entry = {
    id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name: cleanName,
    score: s,
    timeSec: Math.round(timeSec || 0),
    laps: laps || 0,
    distKm: +(distKm || 0).toFixed(2),
    topSpeed: Math.round(topSpeed || 0),
    nearMisses: nearMisses || 0,
    vehicle: vehicle || 'HONDA JAZZ RS',
    seed: false,
    ts: Date.now(),
  };
  list.push(entry);
  list.sort((a, b) => b.score - a.score || b.timeSec - a.timeSec);
  const trimmed = list.slice(0, 25);
  saveLeaderboard(trimmed);
  const rank = trimmed.findIndex(e => e.id === entry.id) + 1;
  return { rank: rank || trimmed.length, isNewBest: s > prevBest && s > 0, entry, entries: trimmed.slice(0, 10) };
}

export function fmtSurvivalTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}
