// Playable vehicles for Ring Road Rush V2 (6 real Sketchfab 3D Indonesian vehicles, Honda Brio RS default)
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const VEHICULES = [
  {
    id: 'brio', nom: 'HONDA BRIO RS', tag: 'HATCHBACK', plat: 'AB 1234 YK',
    glb: 'car/brio.glb', isBike: false, stripes: 0,
    paint: [0.92, 0.68, 0.02], paint2: [0.92, 0.68, 0.02],
    vmax: 71, nitroMax: 85, acc: 18.5, latMul: 1.15, spdPct: 86, grpPct: 92,
    desc: 'Agile city hatchback — sharp cornering through Jombor & Jakal'
  },
  {
    id: 'fortuner', nom: 'TOYOTA FORTUNER', tag: 'SUV AROGAN', plat: 'AB 1111 YK',
    glb: 'car/fortuner.glb', isBike: false, stripes: 0,
    paint: [0.03, 0.032, 0.038], paint2: [0.10, 0.11, 0.12],
    vmax: 73, nitroMax: 88, acc: 18.0, latMul: 1.04, spdPct: 90, grpPct: 86,
    desc: 'Heavy black ladder-frame SUV — king of the fast lane'
  },
  {
    id: 'alphard', nom: 'TOYOTA ALPHARD', tag: 'VIP MPV', plat: 'AB 8888 YK',
    glb: 'car/alphard.glb', isBike: false, stripes: 0,
    paint: [0.02, 0.022, 0.028], paint2: [0.85, 0.86, 0.88],
    vmax: 70, nitroMax: 84, acc: 17.2, latMul: 1.00, spdPct: 84, grpPct: 85,
    desc: 'Obsidian Black executive VIP MPV — unstoppable weight'
  },
  {
    id: 'gtr', nom: 'JOGJA GT-R', tag: 'SPORTS COUPE', plat: 'AB 7777 YK',
    glb: 'car/coupe.glb', isBike: false, stripes: 1,
    paint: [0.58, 0.035, 0.030], paint2: [0.92, 0.88, 0.78],
    vmax: 75, nitroMax: 89, acc: 19.0, latMul: 1.08, spdPct: 96, grpPct: 88,
    desc: 'High top speed & drift stability along Ring Road North'
  },
  {
    id: 'vario', nom: 'HONDA VARIO 150', tag: 'SCOOTER', plat: 'AB 2026 OJ',
    glb: 'car/vario.glb', isBike: true, stripes: 0,
    paint: [0.015, 0.42, 0.06], paint2: [0.04, 0.04, 0.045],
    vmax: 68, nitroMax: 83, acc: 23.0, latMul: 1.45, spdPct: 80, grpPct: 98,
    desc: 'Instant urban torque — slips effortlessly between traffic'
  },
  {
    id: 'ninja', nom: 'KAWASAKI NINJA H2', tag: 'SUPERBIKE', plat: 'AB 4646 RR',
    glb: 'car/ninja.glb', isBike: true, stripes: 0,
    paint: [0.04, 0.48, 0.06], paint2: [0.04, 0.04, 0.05],
    vmax: 77, nitroMax: 93, acc: 22.8, latMul: 1.38, spdPct: 99, grpPct: 94,
    desc: 'Deep lean angle & blistering acceleration on the straights'
  },
];
const ALIAS = { mobil: 'gtr', motor: 'ninja', ojol: 'vario', avanza: 'brio' };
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
  if (!p.has('demo') && !p.has('mode')) p.set('mode', 'race');
  location.search = p.toString();
}
