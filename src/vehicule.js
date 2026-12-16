// Pilihan kendaraan pemain khas Indonesia untuk Ring Road Rush.
const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');
export const VEHICULES = [
  {
    id: 'mobil',
    nom: 'JOGJA GT-R',
    tag: 'MOBIL SPORT',
    plat: 'AB 1234 YK',
    glb: 'car/coupe.glb',
    isBike: false,
    paint: [0.58, 0.035, 0.030],   // Merah Nusantara Sport!
    paint2: [0.92, 0.88, 0.78],    // Strip Putih-Emas
    vmax: 72, nitroMax: 86, acc: 18.0, latMul: 1.05,
    desc: 'Kencang, stabil di tikungan Maguwoharjo'
  },
  {
    id: 'motor',
    nom: 'NINJA 250RR',
    tag: 'MOTOR SPORT',
    plat: 'AB 4646 RR',
    glb: 'car/motor.glb',
    isBike: true,
    paint: [0.04, 0.44, 0.06],     // Hijau Racing Sportbike!
    paint2: [0.05, 0.05, 0.06],
    vmax: 75, nitroMax: 90, acc: 22.0, latMul: 1.38,
    desc: 'Miring rebah, lincah selap-selip Ring Road'
  },
  {
    id: 'ojol',
    nom: 'OJOL TURBO',
    tag: 'MOTOR MATIC',
    plat: 'AB 2026 OJ',
    glb: 'car/ojol.glb',
    isBike: true,
    paint: [0.012, 0.38, 0.045],   // Hijau Ojol Ikonik!
    paint2: [0.03, 0.03, 0.035],
    vmax: 68, nitroMax: 83, acc: 23.0, latMul: 1.45,
    desc: 'Tarikan galak, raja selap-selip jalur lambat'
  },
  {
    id: 'avanza',
    nom: 'AVANZA TURBO',
    tag: 'MPV BALAP',
    plat: 'AB 8821 ZZ',
    glb: 'car/mpv_indo.glb',
    isBike: false,
    paint: [0.22, 0.24, 0.27],     // Abu-Abu Metalik Elegan Innova/Veloz!
    paint2: [0.68, 0.05, 0.04],    // Strip Merah Racing
    vmax: 70, nitroMax: 84, acc: 17.0, latMul: 1.0,
    desc: 'Mobil sejuta umat, kuat tabrak lawan di simpang'
  },
];

let vid = (q.get('veh') || '').toLowerCase();
if (!vid && typeof localStorage !== 'undefined') {
  try { vid = (localStorage.getItem('rrr-veh') || '').toLowerCase(); } catch {}
}
export const VEH = VEHICULES.find(v => v.id === vid) || VEHICULES[0];

export function pilihKendaraan(id) {
  try { localStorage.setItem('rrr-veh', id); } catch {}
  const p = new URLSearchParams(location.search);
  p.set('veh', id);
  if (!p.has('demo') && !p.has('mode')) p.set('mode', 'race');
  location.search = p.toString();
}
