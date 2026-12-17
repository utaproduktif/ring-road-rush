// >>> ENGINS camions, bus, utilitaires et engins de chantier, mêlés à la circulation.
// Un véhicule de world.traffic ou world.cross peut porter un champ type (chaîne). Absent ou 'auto' : la voiture du jeu, inchangée.
//   world.traffic.push(engin('semi', { s, d, dir, v, lane }))     le long du boulevard
//   world.cross.push(engin('bus', { j, s, d, dir, v, yaw }))       en travers, au carrefour j
// Repère d'un engin : x à droite, y en haut, z vers l'avant ; origine au sol sous le centre de l'unité.
// Le semi-remorque est fait de deux unités : le tracteur (type 'semi') et sa remorque (type interne 'remorque'), reliées à la sellette.
// Le porte-voitures porte quatre voitures du jeu, qui se détachent au gros choc.

import { CAR_PAINTS } from './world.js';
import { MONDE } from './monde.js';

const lin = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(c => Math.pow(c, 2.2)); };

// Formes de choc : boîtes arrondies [cx, cy, cz, hx, hy, hz] et cylindres/gélules [ax, ay, az, bx, by, bz, r].
// Elles servent à la collision (crash_phys.js) ; le dessin, lui, est dans sh_engin.js, plus détaillé, sur les mêmes cotes.
// wheels : quatre appuis au sol [x, z] (les essieux extrêmes) ; rw : rayon de roue ; hc : hauteur du centre de gravité.
// extF / extR : ce qui dépasse devant / derrière une voiture (demi-longueur 2,3 m), pour les distances de la circulation.
// points : multiplicateur du score quand on le percute ou le détruit. vk : vitesse de croisière relative.
export const ENGINS = {
  auto: { L: 4.88, W: 1.93, H: 1.38, masse: 1400, points: 1 },
  pickup: {
    nom: 'Pickup', L: 5.6, W: 2.0, H: 1.86, masse: 2300, points: 1.4, vk: 0.95, hc: 0.78, rw: 0.42,
    boxes: [[0, 0.76, 0, 0.98, 0.32, 2.78], [0, 1.45, 0.42, 0.9, 0.41, 0.98], [0, 1.16, -1.62, 0.98, 0.10, 1.14]],
    wheels: [[-0.86, 1.78], [0.86, 1.78], [-0.86, -1.82], [0.86, -1.82]],
    peintures: ['#b2412f', '#2a4f6e', '#e8e2d2', '#3d5a3a', '#d6a338', '#222326'], peinture2: ['#1b1c1e'],
  },
  fourgon: {
    nom: 'Van', L: 5.9, W: 2.05, H: 2.62, masse: 2900, points: 1.6, vk: 0.9, hc: 1.0, rw: 0.38,
    boxes: [[0, 1.50, -0.52, 1.02, 1.10, 2.43], [0, 0.86, 2.36, 1.0, 0.46, 0.60]],
    wheels: [[-0.88, 2.0], [0.88, 2.0], [-0.88, -1.92], [0.88, -1.92]],
    peintures: ['#eeeae2', '#eeeae2', '#c7cbcf', '#2d6f8f', '#d9b23d', '#9a2f2a'], peinture2: ['#d9532c', '#2a6fb0', '#2f8f6a', '#1b1c1e'],
  },
  bus: {
    nom: 'Bus Trans Jogja', L: 12.0, W: 2.55, H: 3.2, masse: 12500, points: 3.5, vk: 0.82, hc: 1.25, rw: 0.50,
    boxes: [[0, 1.78, 0, 1.27, 1.42, 5.98]],
    wheels: [[-1.04, 3.95], [1.04, 3.95], [-1.04, -3.35], [1.04, -3.35]],
    peintures: ['#e8b824', '#e8b824', '#1d6fa8', '#1e7e46', '#e8b824'], peinture2: ['#18753e', '#eeeae2', '#18753e'],
  },
  semi: {
    nom: 'Semi truck', L: 6.4, W: 2.5, H: 3.92, masse: 8200, points: 3, vk: 0.8, hc: 1.15, rw: 0.52,
    boxes: [[0, 2.35, 2.05, 1.25, 1.35, 1.12], [0, 0.86, -0.6, 0.56, 0.26, 2.6], [0, 1.16, -1.9, 1.22, 0.12, 1.22]],
    wheels: [[-1.0, 2.2], [1.0, 2.2], [-1.0, -2.25], [1.0, -2.25]],
    sellette: [0, 1.28, -1.62],         // pivot de la remorque, repère du tracteur
    remorque: 'remorque',
    peintures: ['#b8322a', '#1f3d6b', '#e8e2d2', '#2f6b4a', '#d38a1f', '#1b1c1e', '#7d8a94'], peinture2: ['#c9ced2'],
  },
  remorque: {
    nom: 'Trailer', L: 13.6, W: 2.55, H: 4.05, masse: 13500, points: 3, hc: 1.9, rw: 0.52,
    boxes: [[0, 2.66, 0, 1.27, 1.39, 6.8], [0, 1.1, -0.6, 0.52, 0.16, 6.0]],
    wheels: [[-1.0, 4.55], [1.0, 4.55], [-1.0, -5.0], [1.0, -5.0]],      // à l'avant : les béquilles (la sellette porte la remorque tant qu'elle tient)
    pivot: [0, 1.28, 5.6],             // pivot côté remorque
    peintures: ['#eeeae2', '#eeeae2', '#d9dcdf', '#e8e2d2'], peinture2: ['#c9452f', '#2a6fb0', '#2f8f6a', '#d9a33a', '#1b1c1e'],
  },
  citerne: {
    nom: 'Tangki Pertamina', L: 10.5, W: 2.5, H: 3.4, masse: 17500, points: 5, vk: 0.78, hc: 1.35, rw: 0.52,
    boxes: [[0, 2.0, 4.12, 1.24, 1.1, 1.0], [0, 0.86, -0.6, 0.56, 0.26, 4.5]],
    caps: [[0, 2.08, 2.9, 0, 2.08, -4.05, 1.16]],
    wheels: [[-1.0, 4.0], [1.0, 4.0], [-1.0, -3.75], [1.0, -3.75]],
    explose: true,
    peintures: ['#c81e1a', '#c81e1a', '#eeeae2'], peinture2: ['#eeeae2', '#c81e1a'],
  },
  porte: {
    nom: 'Car carrier', L: 12.0, W: 2.55, H: 4.1, masse: 14500, points: 4, vk: 0.8, hc: 1.3, rw: 0.50,
    boxes: [[0, 2.0, 4.92, 1.24, 1.1, 1.0], [0, 1.08, -1.15, 1.25, 0.12, 4.85], [0, 2.63, -1.15, 1.25, 0.08, 4.85], [-1.2, 1.88, -1.15, 0.06, 0.7, 4.85], [1.2, 1.88, -1.15, 0.06, 0.7, 4.85]],
    wheels: [[-1.04, 4.65], [1.04, 4.65], [-1.04, -4.3], [1.04, -4.3]],
    cargo: [[1.20, 1.21], [1.20, -3.68], [2.72, 1.20], [2.72, -3.68]],     // [y, z] de chaque voiture portée
    peintures: ['#1f3d6b', '#b8322a', '#e8e2d2', '#1b1c1e'], peinture2: ['#8c949a'],
  },
  pompiers: {
    nom: 'Fire truck', L: 9.5, W: 2.5, H: 3.36, masse: 15500, points: 4, vk: 0.85, hc: 1.25, rw: 0.52,
    boxes: [[0, 1.95, 3.62, 1.24, 1.05, 1.12], [0, 1.92, -1.12, 1.24, 1.02, 3.62], [0, 3.16, -0.4, 0.46, 0.2, 4.3]],
    wheels: [[-1.0, 3.42], [1.0, 3.42], [-1.0, -3.2], [1.0, -3.2]],
    peintures: ['#b51f1c', '#b51f1c', '#c42a1d'], peinture2: ['#eeeae2'],
  },
  chargeuse: {
    nom: 'Loader', L: 8.2, W: 2.7, H: 3.6, masse: 17000, points: 3.5, vk: 0.55, hc: 1.35, rw: 0.85,
    boxes: [[0, 1.62, -2.2, 1.1, 0.78, 1.85], [0, 2.92, -0.75, 0.76, 0.72, 0.78], [0, 1.72, 1.55, 0.9, 0.28, 1.45], [0, 0.78, 3.46, 1.35, 0.6, 0.56]],
    wheels: [[-1.05, 1.42], [1.05, 1.42], [-1.05, -2.38], [1.05, -2.38]],
    peintures: ['#e0a21e', '#e0a21e', '#d98d1c'], peinture2: ['#1b1c1e'],
  },
  betonniere: {
    nom: 'Truk Molen', L: 9.0, W: 2.5, H: 3.85, masse: 21000, points: 4.5, vk: 0.75, hc: 1.45, rw: 0.52,
    boxes: [[0, 1.95, 3.72, 1.24, 1.05, 0.78], [0, 0.96, -0.4, 0.56, 0.3, 4.0]],
    caps: [[0, 2.25, 2.35, 0, 2.85, -3.35, 1.16]],
    wheels: [[-1.0, 3.6], [1.0, 3.6], [-1.0, -3.1], [1.0, -3.1]],
    peintures: ['#e8e2d2', '#d9a33a', '#2f6b4a', '#2a4f6e'], peinture2: ['#d9532c', '#2a6fb0', '#e8e2d2'],
  },
  polisi: {
    nom: 'Polisi Patwal', L: 4.6, W: 1.88, H: 1.68, masse: 1750, points: 3, vk: 1.38, hc: 0.68, rw: 0.35,
    boxes: [[0, 0.72, 0.0, 0.94, 0.42, 2.30], [0, 1.24, -0.15, 0.82, 0.30, 1.15]],
    wheels: [[-0.84, 1.38], [0.84, 1.38], [-0.84, -1.36], [0.84, -1.36]],
    peintures: ['#f2f4f8'], peinture2: ['#0d2458'],
  },
  alphard: {
    nom: 'Toyota Alphard VIP', L: 4.96, W: 1.92, H: 1.94, masse: 2250, points: 3, vk: 1.32, hc: 0.82, rw: 0.37,
    boxes: [[0, 0.88, 0.0, 0.96, 0.56, 2.48], [0, 1.54, -0.22, 0.90, 0.38, 1.82]],
    wheels: [[-0.86, 1.50], [0.86, 1.50], [-0.86, -1.48], [0.86, -1.48]],
    peintures: ['#0b0c10', '#0e1015', '#f0f0ec'], peinture2: ['#c8ccd0'],
  },
  fortuner: {
    nom: 'Fortuner / Pajero', L: 4.84, W: 1.96, H: 1.88, masse: 2180, points: 3, vk: 1.42, hc: 0.84, rw: 0.41,
    boxes: [[0, 0.88, 0.0, 0.98, 0.46, 2.42], [0, 1.46, -0.24, 0.86, 0.36, 1.48]],
    wheels: [[-0.88, 1.44], [0.88, 1.44], [-0.88, -1.42], [0.88, -1.42]],
    peintures: ['#0c0d10', '#ecece8', '#22262c', '#101216'], peinture2: ['#1b1d20'],
  },
  calya: {
    nom: 'Calya / Sigra', L: 4.12, W: 1.72, H: 1.62, masse: 1220, points: 1, vk: 0.98, hc: 0.64, rw: 0.32,
    boxes: [[0, 0.68, 0.0, 0.86, 0.38, 2.06], [0, 1.24, -0.24, 0.78, 0.34, 1.36]],
    wheels: [[-0.78, 1.26], [0.78, 1.26], [-0.78, -1.24], [0.78, -1.24]],
    peintures: ['#c8ccd0', '#f0f0ec', '#4a4e54', '#16181c', '#8c5634'], peinture2: ['#1c1e22'],
  },
  mobilbox: {
    nom: 'Mobil Box Cargo', L: 5.30, W: 2.04, H: 2.62, masse: 3600, points: 2, vk: 0.86, hc: 1.05, rw: 0.40,
    boxes: [[0, 1.08, 1.92, 0.94, 0.72, 0.62], [0, 1.46, -0.74, 1.02, 1.14, 2.00]],
    wheels: [[-0.88, 1.68], [0.88, 1.68], [-0.88, -1.42], [0.88, -1.42]],
    peintures: ['#f0f0ec', '#e8b620', '#1d5aa6'], peinture2: ['#e6e8ec', '#d8dce0'],
  },
  pertamina: {
    nom: 'Tangki Pertamina', L: 8.20, W: 2.35, H: 3.20, masse: 9500, points: 3, vk: 0.78, hc: 1.35, rw: 0.48,
    boxes: [[0, 1.25, 2.6, 1.05, 0.95, 1.2], [0, 1.55, -1.1, 1.12, 1.18, 2.8]],
    wheels: [[-0.98, 2.5], [0.98, 2.5], [-0.98, -2.1], [0.98, -2.1]],
    peintures: ['#cc1616'], peinture2: ['#f2f4f8'],
  },
  tahubulat: {
    nom: 'Mobil Tahu Bulat', L: 3.65, W: 1.62, H: 2.10, masse: 1350, points: 2, vk: 0.84, hc: 0.78, rw: 0.30,
    boxes: [[0, 0.86, 0.0, 0.80, 0.74, 1.82]],
    wheels: [[-0.72, 1.12], [0.72, 1.12], [-0.72, -1.10], [0.72, -1.10]],
    peintures: ['#1a4ea8', '#f2f2ee'], peinture2: ['#ffd100'],
  },
  wuling: {
    nom: 'Wuling Air EV', L: 3.05, W: 1.56, H: 1.63, masse: 860, points: 1, vk: 0.96, hc: 0.62, rw: 0.28,
    boxes: [[0, 0.76, 0.0, 0.76, 0.64, 1.52]],
    wheels: [[-0.68, 0.98], [0.68, 0.98], [-0.68, -0.96], [0.68, -0.96]],
    peintures: ['#d4ecff', '#f7f8fa', '#f6e8b1', '#b7e4c7'], peinture2: ['#1c1e22'],
  },
  motor: {
    nom: 'Motor', L: 2.1, W: 0.78, H: 1.56, masse: 240, points: 1.3, vk: 1.08, hc: 0.65, rw: 0.31,
    boxes: [[0, 0.72, 0.0, 0.34, 0.45, 0.96], [0, 1.28, -0.04, 0.24, 0.28, 0.30]],
    wheels: [[0.0, 0.68], [0.0, 0.68], [0.0, -0.68], [0.0, -0.68]],
    peintures: ['#c42020', '#1d4f8f', '#222428', '#e8e4da', '#d98a18', '#1f7a3e'], peinture2: ['#1c1e22', '#30343a', '#8c2222'],
  },
  ojol: {
    nom: 'Ojol', L: 2.05, W: 0.78, H: 1.62, masse: 220, points: 1.5, vk: 1.02, hc: 0.68, rw: 0.27,
    boxes: [[0, 0.70, 0.0, 0.34, 0.44, 0.92], [0, 1.30, -0.06, 0.24, 0.30, 0.28]],
    wheels: [[0.0, 0.62], [0.0, 0.62], [0.0, -0.60], [0.0, -0.60]],
    peintures: ['#089c2e', '#0aa832', '#068a28'], peinture2: ['#141618', '#089c2e'],
  },
};
// >>> PHYSIQUE-EN-LIGNE les gros engins restent plus lourds qu'une voiture, mais beaucoup moins qu'en vrai : ils partent eux aussi dans le décor
export const ALLEGE = 0.42;
for (const k in ENGINS) if (ENGINS[k].masse > 5000) ENGINS[k].masse = Math.round(ENGINS[k].masse * ALLEGE);
// TAILLES des voitures de la circulation : un quart de petites, un cinquième de grosses, le reste autour de la taille normale.
// Tirée une fois par véhicule ; les engins gardent leur gabarit.
export function echelle(o, variant = 0.5) {
  if (o.ech === undefined) {
    if (o.type && o.type !== 'auto') o.ech = 1;
    // >>> DEMAIN-VOITURES la taille suit le gabarit (o.gab, lu par main.js pour la silhouette) : citadines et compactes petites,
    // paquebots et grandes berlines grandes ; une petite part de hasard autour. Sans forme connue, l'ancien tirage.
    // Un seul tirage (comme avant) : il choisit le gabarit, puis la taille dans sa fourchette.
    else if (o.shape >= 0 && o.shape <= 3) {
      const h = variant, P = GAB_PART[o.shape | 0];
      let lo = 0, k = 0; while (k < P.length - 1 && h >= lo + P[k][1]) { lo += P[k][1]; k++; }
      const g = P[k][0], u = Math.min(1, (h - lo) / P[k][1]);
      o.gab = g; o.ech = GAB_ECH[g][0] + u * (GAB_ECH[g][1] - GAB_ECH[g][0]);
    }
    // <<< DEMAIN-VOITURES
    else { const h = variant; o.ech = h < 0.25 ? 0.86 + h * 0.24 : h > 0.8 ? 1.07 + (h - 0.8) * 0.35 : 0.97 + (h - 0.25) * 0.11; }
  }
  return o.ech;
}
// >>> DEMAIN-VOITURES gabarits des voitures de la circulation, tirés une fois par voiture à partir de sa forme (0 fastback, 1 berline,
// 2 break, 3 grande berline) : 0 coupé fastback, 1 berline, 2 break, 3 grande berline, 4 citadine (hayon), 5 paquebot (longue berline
// américaine), 6 coupé hardtop deux portes, 7 compacte quatre portes. GAB_ECH : la fourchette de taille de chacun.
// FUSION : citadine un peu moins courte (0,86 → 0,94 de long, taille 0,90–0,94) : sa forme de contact physique reste celle d'une voiture normale, l'écart visible passe de ~0,5 m à ~0,3 m
export const GAB_ECH = [[0.96, 1.04], [0.96, 1.03], [0.99, 1.07], [1.02, 1.07], [0.90, 0.94], [1.07, 1.12], [0.97, 1.03], [0.88, 0.93]];
// GAB_PART : pour chaque forme, les gabarits possibles et leur part.
const GAB_PART = [[[4, 0.45], [0, 0.55]], [[6, 0.30], [7, 0.30], [1, 0.40]], [[2, 1]], [[5, 0.55], [3, 0.45]]];
export function gabarit(o) { if (o.gab === undefined) echelle(o); return o.gab === undefined ? -1 : o.gab; }
// <<< DEMAIN-VOITURES
// <<< PHYSIQUE-EN-LIGNE
export const TYPES_ENGINS = ['motor', 'ojol', 'polisi', 'alphard', 'fortuner', 'calya', 'mobilbox', 'pertamina', 'tahubulat', 'wuling', 'pickup', 'fourgon', 'bus', 'semi', 'citerne', 'porte', 'pompiers', 'chargeuse', 'betonniere'];
// numéro de chaque type pour le nuanceur (uType)
export const NUM = { pickup: 1, fourgon: 2, bus: 3, semi: 4, remorque: 5, citerne: 6, porte: 7, pompiers: 8, chargeuse: 9, betonniere: 10, motor: 11, ojol: 12, polisi: 13, alphard: 14, fortuner: 15, calya: 16, mobilbox: 17, pertamina: 18, tahubulat: 19, wuling: 20 };

// --- cotes dérivées, calculées une fois ---
for (const [k, E] of Object.entries(ENGINS)) {
  if (k === 'auto') { E.extF = 0; E.extR = 0; continue; }
  E.boxes = E.boxes || []; E.caps = E.caps || [];
  E.p1 = (E.peintures || ['#cccccc']).map(lin); E.p2 = (E.peinture2 || ['#1b1c1e']).map(lin);
  let z0 = 1e9, z1 = -1e9, x1 = 0, y1 = 0;
  for (const b of E.boxes) { z0 = Math.min(z0, b[2] - b[5]); z1 = Math.max(z1, b[2] + b[5]); x1 = Math.max(x1, Math.abs(b[0]) + b[3]); y1 = Math.max(y1, b[1] + b[4]); }
  for (const c of E.caps) { z0 = Math.min(z0, Math.min(c[2], c[5]) - c[6]); z1 = Math.max(z1, Math.max(c[2], c[5]) + c[6]); x1 = Math.max(x1, c[6]); y1 = Math.max(y1, Math.max(c[1], c[4]) + c[6]); }
  E.z0 = z0; E.z1 = z1; E.hx = x1; E.hy = y1;
  E.fl = Math.max(-z0, z1); E.fw = x1;
  E.boxy = y1 * 0.5 + 0.2; E.boxh = y1 * 0.5 - 0.1;
  E.rayon = Math.hypot(E.fl, E.hy * 0.6, E.fw);           // rayon englobant (centre à mi-hauteur), pour les tests de proximité
  E.extF = Math.max(0, z1 - 2.44); E.extR = Math.max(0, -z0 - 2.44);
  // points d'appui de la tôle contre le sol : coins bas, ceinture, toit
  const zs = [z0 + 0.1, z1 - 0.1];
  E.hull = [];
  for (const z of zs) for (const x of [-E.fw + 0.05, E.fw - 0.05]) E.hull.push([x, 0.35, z]);
  for (const z of zs) for (const x of [-E.fw, E.fw]) E.hull.push([x, y1 * 0.55, z]);
  for (const z of [z0 * 0.6, z1 * 0.6]) for (const x of [-E.fw * 0.8, E.fw * 0.8]) E.hull.push([x, y1 - 0.05, z]);
  // points de surface pour les contacts (le pendant de PTS dans crash_phys.js) : une grille sur chaque boîte, tous les ~0,65 m
  const P = [];
  const grille = (cx, cy, cz, hx, hy, hz) => {
    const n = (h) => Math.max(1, Math.round(2 * h / 0.65));
    const nx = n(hx), ny = n(hy), nz = n(hz);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) for (let l = 0; l <= nz; l++) {
      if (i > 0 && i < nx && j > 0 && j < ny && l > 0 && l < nz) continue;      // la peau seulement
      P.push(cx - hx + 2 * hx * i / nx, cy - hy + 2 * hy * j / ny, cz - hz + 2 * hz * l / nz);
    }
  };
  for (const b of E.boxes) grille(b[0], b[1], b[2], b[3] - 0.02, b[4] - 0.02, b[5] - 0.02);
  for (const c of E.caps) {
    const L = Math.hypot(c[3] - c[0], c[4] - c[1], c[5] - c[2]), nz = Math.max(2, Math.round(L / 0.65));
    for (let l = 0; l <= nz; l++) for (let a = 0; a < 10; a++) {
      const t = l / nz, an = a / 10 * 6.2832;
      P.push(c[0] + (c[3] - c[0]) * t + Math.cos(an) * c[6] * 0.98, c[1] + (c[4] - c[1]) * t + Math.sin(an) * c[6] * 0.98, c[2] + (c[5] - c[2]) * t);
    }
  }
  E.pts = new Float64Array(P);
}

const sdBox = (x, y, z, b) => {
  const r = 0.08, qx = Math.abs(x - b[0]) - b[3] + r, qy = Math.abs(y - b[1]) - b[4] + r, qz = Math.abs(z - b[2]) - b[5] + r;
  const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
  return Math.sqrt(mx * mx + my * my + mz * mz) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
const sdCap = (x, y, z, c) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2], bx = c[3] - c[0], by = c[4] - c[1], bz = c[5] - c[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - c[6];
};
// Distance signée à la forme d'un engin (repère de l'engin), sans les enfoncements (crash_phys.js les ajoute).
export function enginSdf(E, x, y, z) {
  let d = 1e9;
  for (let i = 0; i < E.boxes.length; i++) { const v = sdBox(x, y, z, E.boxes[i]); if (v < d) d = v; }
  for (let i = 0; i < E.caps.length; i++) { const v = sdCap(x, y, z, E.caps[i]); if (v < d) d = v; }
  return d;
}

// Complète un objet de circulation pour en faire un engin. base : { s, d, dir, v, cur, lane, j, yaw, ... } comme aujourd'hui.
let tirage = 0;
export function engin(type, base = {}) {
  const E = ENGINS[type];
  if (!E || type === 'auto') return Object.assign({ paint: 0, shape: 0, wheel: 0 }, base, { type: 'auto' });
  const k = (tirage = (tirage + 1) % 1e6) * 0.6180339 % 1;
  const o = Object.assign({ paint: 0, shape: 0, wheel: 0 }, base);
  o.type = type;
  o.v = (base.v ?? 14) * (E.vk || 1); o.cur = base.cur !== undefined ? Math.min(base.cur, o.v) : o.v;
  o.extF = E.extF; o.extR = E.extR;
  o.c1 = E.p1[Math.floor(k * E.p1.length) % E.p1.length];
  o.c2 = E.p2[Math.floor(((k * 7.13) % 1) * E.p2.length) % E.p2.length];
  o._tir = k + 0.001;
  if (E.remorque) {
    // la remorque suit le tracteur : sa longueur s'ajoute à l'arrière
    const R = ENGINS[E.remorque], recul = -E.sellette[2] + R.pivot[2];      // du centre du tracteur au centre de la remorque
    o.recul = recul;
    o.extR = Math.max(0, recul + (-R.z0) - 2.44);
    o.c3 = R.p1[Math.floor(((k * 3.7) % 1) * R.p1.length) % R.p1.length];
    o.c4 = R.p2[Math.floor(((k * 5.3) % 1) * R.p2.length) % R.p2.length];
  }
  if (E.cargo) o.cargo = E.cargo.map((_, i) => ({ paint: Math.floor(((k * (11 + i * 3.1)) % 1) * CAR_PAINTS.length), shape: (Math.floor(k * 97) + i) % 4 }));
  return o;
}

// ?engins=1 : quelques engins mêlés à la circulation normale (essai). Sans le paramètre, rien ne change.
export const ENGINS_ON = MONDE.ring || new URLSearchParams(location.search).get('engins') === '1';
let rmix = 987654321;
const rnd = () => { rmix = (rmix * 1664525 + 1013904223) >>> 0; return rmix / 4294967296; };
const PART_ESSAI = +new URLSearchParams(location.search).get('engpart') || (MONDE.ring ? 0.84 : 0.2);
// Authentic Yogyakarta Ring Road traffic mix: Motor, Ojol, Calya/Sigra, Fortuner/Pajero (strobo+ngedim), Alphard, Polisi Patwal, Mobil Box, Trans Jogja & AKAP Buses!
const JOGJA_POOL = [
  'motor', 'motor', 'motor', 'motor',
  'ojol', 'ojol', 'ojol',
  'calya', 'calya', 'wuling', 'wuling', 'wuling',
  'fortuner', 'fortuner', 'tahubulat', 'tahubulat', 'tahubulat',
  'mobilbox', 'mobilbox', 'pertamina', 'pertamina', 'pertamina',
  'bus', 'bus', 'bus', 'bus',
  'alphard', 'alphard',
  'polisi', 'polisi',
  'pickup', 'fourgon', 'semi', 'citerne'
];
export function melange(c, part = PART_ESSAI) {
  if (!ENGINS_ON || c.type || rnd() > part) return c;
  const types = MONDE.ring ? JOGJA_POOL : (c.cross ? ['pickup', 'fourgon', 'bus', 'semi', 'citerne', 'porte', 'pompiers', 'betonniere', 'chargeuse'] : TYPES_ENGINS);
  const t = types[Math.floor(rnd() * types.length)];
  const o = engin(t, c);
  Object.assign(c, o);
  // Motor & Ojol di Ring Road sering melaju agak ke pinggir luar lajur (khas jalur lambat / selap-selip!)
  if (MONDE.ring && (t === 'motor' || t === 'ojol') && !c.cross) {
    if (c.lane === 1) c.d = 5.8 + (rnd() - 0.5) * 1.1;
    else if (c.lane === 0 && rnd() < 0.5) c.d = 3.1 + (rnd() - 0.5) * 0.8;
  }
  return c;
}
// ce qui dépasse devant / derrière une voiture, pour un véhicule de la circulation (0 pour une voiture)
export const extF = (c) => c.extF || 0, extR = (c) => c.extR || 0;
// <<< ENGINS
