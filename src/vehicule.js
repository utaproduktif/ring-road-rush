// Ring Road Rush V4 — 6 Real Hand-Modeled Indonesian Vehicles (Zero AI 3D)
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const VEHICULES = [
  {
    id: 'jazz', nom: 'HONDA JAZZ RS', tag: 'HATCHBACK', plat: 'AB 1234 YK',
    glb: 'car/jazz.glb', isBike: false, stripes: 0,
    paint: [0.98, 0.78, 0.04], paint2: [0.98, 0.78, 0.04],
    vmax: 72, nitroMax: 86, acc: 19.0, latMul: 1.18, spdPct: 87, grpPct: 94,
    desc: 'Agile Jogja street hatchback — razor-sharp handling through Jombor & Jakal'
  },
  {
    id: 'civic', nom: 'CIVIC TYPE R FL5', tag: 'TURBO HATCH', plat: 'AB 2026 RR',
    glb: 'car/civic.glb', isBike: false, stripes: 0,
    paint: [0.82, 0.05, 0.05], paint2: [0.82, 0.05, 0.05],
    vmax: 77, nitroMax: 92, acc: 20.5, latMul: 1.15, spdPct: 97, grpPct: 93,
    desc: 'Championship turbo street weapon — blistering Ring Road North top speed'
  },
  {
    id: 'fortuner', nom: 'TOYOTA FORTUNER', tag: 'STROBO SUV', plat: 'AB 1111 YK',
    glb: 'car/fortuner.glb', isBike: false, stripes: 0,
    paint: [0.04, 0.045, 0.055], paint2: [0.04, 0.045, 0.055],
    vmax: 74, nitroMax: 88, acc: 18.2, latMul: 1.04, spdPct: 90, grpPct: 86,
    desc: 'Heavy ladder-frame Legender SUV — king of the Ring Road fast lane'
  },
  {
    id: 'alphard', nom: 'TOYOTA ALPHARD', tag: 'VIP MPV', plat: 'AB 8888 YK',
    glb: 'car/alphard.glb', isBike: false, stripes: 0,
    paint: [0.02, 0.022, 0.028], paint2: [0.85, 0.86, 0.88],
    vmax: 71, nitroMax: 85, acc: 17.4, latMul: 1.00, spdPct: 84, grpPct: 85,
    desc: 'Obsidian Black executive VIP Vellfire — unstoppable highway presence'
  },
  {
    id: 'yaris', nom: 'TOYOTA GR YARIS', tag: 'RALLY HATCH', plat: 'AB 7777 YK',
    glb: 'car/yaris.glb', isBike: false, stripes: 0,
    paint: [0.88, 0.89, 0.91], paint2: [0.88, 0.89, 0.91],
    vmax: 75, nitroMax: 90, acc: 20.0, latMul: 1.22, spdPct: 93, grpPct: 96,
    desc: 'AWD rally pocket rocket — insane cornering grip in Midnight Rain'
  },
  {
    id: 'ninja', nom: 'KAWASAKI NINJA H2', tag: 'SUPERBIKE', plat: 'AB 4646 RR',
    glb: 'car/ninja.glb', isBike: true, stripes: 0,
    paint: [0.04, 0.48, 0.06], paint2: [0.04, 0.04, 0.05],
    vmax: 79, nitroMax: 94, acc: 23.0, latMul: 1.38, spdPct: 99, grpPct: 94,
    desc: 'Supercharged street missile — splits traffic at 250+ km/h'
  },
];
const ALIAS = { brio: 'jazz', mobil: 'civic', motor: 'ninja', ojol: 'yaris', avanza: 'jazz', gtr: 'civic', vario: 'ninja' };
let vid = (q.get('veh') || '').toLowerCase();
if (!vid && typeof localStorage !== 'undefined') {
  try { vid = (localStorage.getItem('rrr-veh') || '').toLowerCase(); } catch {}
}
vid = ALIAS[vid] || vid;
export const VEH = VEHICULES.find(v => v.id === vid) || VEHICULES[0];
export function pilihKendaraan(id) {
  const clean = ALIAS[id] || id;
  try { localStorage.setItem('rrr-veh', clean); } catch {}
  const p = new URLSearchParams(location.search);
  p.set('veh', clean);
  if (!p.has('demo') && !p.has('mode')) p.set('mode', 'survival');
  location.search = p.toString();
}
