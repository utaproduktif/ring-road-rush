// Ring Road Rush V4.1 — 6 Real Hand-Modeled Indonesian Vehicles with Realistic Top-Speed Caps
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const VEHICULES = [
  {
    id: 'jazz', nom: 'HONDA JAZZ RS', tag: 'HATCHBACK', plat: 'AB 1234 YK',
    glb: 'car/jazz.glb', thumb: 'titre/car_jazz.jpg', isBike: false, stripes: 0,
    paint: [0.98, 0.78, 0.04], paint2: [0.98, 0.78, 0.04],
    maxKmh: 175, nitroKmh: 195, vmax: 48.6, nitroMax: 54.2, acc: 16.5, latMul: 1.18,
  },
  {
    id: 'alphard', nom: 'TOYOTA ALPHARD', tag: 'VIP MPV', plat: 'AB 8888 YK',
    glb: 'car/alphard.glb', thumb: 'titre/car_alphard.jpg', isBike: false, stripes: 0,
    paint: [0.02, 0.022, 0.028], paint2: [0.85, 0.86, 0.88],
    maxKmh: 180, nitroKmh: 200, vmax: 50.0, nitroMax: 55.6, acc: 15.8, latMul: 1.02,
  },
  {
    id: 'fortuner', nom: 'TOYOTA FORTUNER', tag: 'STROBO SUV', plat: 'AB 1111 YK',
    glb: 'car/fortuner.glb', thumb: 'titre/car_fortuner.jpg', isBike: false, stripes: 0,
    paint: [0.04, 0.045, 0.055], paint2: [0.04, 0.045, 0.055],
    maxKmh: 185, nitroKmh: 205, vmax: 51.4, nitroMax: 56.9, acc: 16.8, latMul: 1.05,
  },
  {
    id: 'yaris', nom: 'TOYOTA GR YARIS', tag: 'RALLY HATCH', plat: 'AB 7777 YK',
    glb: 'car/yaris.glb', thumb: 'titre/car_yaris.jpg', isBike: false, stripes: 0,
    paint: [0.88, 0.89, 0.91], paint2: [0.88, 0.89, 0.91],
    maxKmh: 225, nitroKmh: 245, vmax: 62.5, nitroMax: 68.1, acc: 19.6, latMul: 1.24,
  },
  {
    id: 'civic', nom: 'CIVIC TYPE R FL5', tag: 'TURBO HATCH', plat: 'AB 2026 RR',
    glb: 'car/civic.glb', thumb: 'titre/car_civic.jpg', isBike: false, stripes: 0,
    paint: [0.82, 0.05, 0.05], paint2: [0.82, 0.05, 0.05],
    maxKmh: 265, nitroKmh: 285, vmax: 73.6, nitroMax: 79.2, acc: 21.4, latMul: 1.16,
  },
  {
    id: 'ninja', nom: 'KAWASAKI NINJA H2', tag: 'SUPERBIKE', plat: 'AB 4646 RR',
    glb: 'car/ninja.glb', thumb: 'titre/car_ninja.jpg', isBike: true, stripes: 0,
    paint: [0.04, 0.48, 0.06], paint2: [0.04, 0.04, 0.05],
    maxKmh: 299, nitroKmh: 320, vmax: 83.1, nitroMax: 88.9, acc: 25.0, latMul: 1.38,
  },
];
const ALIAS = { brio: 'jazz', motor: 'ninja', h2: 'ninja', type_r: 'civic', gr_yaris: 'yaris' };
const rawId = q.get('veh') || 'jazz';
const id = ALIAS[rawId] || rawId;
export const VEH = VEHICULES.find(v => v.id === id) || VEHICULES[0];

export function pilihKendaraan(vId) { const u = new URL(location.href); u.searchParams.set("veh", vId); location.href = u.toString(); }
