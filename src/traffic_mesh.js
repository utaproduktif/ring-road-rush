// Ring Road Race V5.1 — 100% Real 3D Indonesian Traffic Manager (ZERO SDF Slop, ZERO Clay Cars!)
import { CarMesh } from './carmesh.js';

const MAP = {
  polisi:    'car/trf_polisi.glb?v=5',
  alphard:   'car/alphard.glb',
  fortuner:  'car/fortuner.glb',
  calya:     'car/jazz.glb',
  bus:       'car/trf_bus.glb?v=5',
  mobilbox:  'car/trf_box.glb',
  pertamina: 'car/trf_pertamina.glb',
  tahubulat: 'car/trf_tahubulat.glb',
  wuling:    'car/trf_wuling.glb?v=5',
  yaris:     'car/yaris.glb',
  avanza:    'car/jazz.glb',
  civic:     'car/civic.glb',
  ojol:      'car/trf_ojol.glb?v=5',
  motor:     'car/trf_motor.glb?v=5',
  pickup:    'car/trf_tahubulat.glb',
  fourgon:   'car/trf_box.glb',
  semi:      'car/trf_box.glb',
  citerne:   'car/trf_pertamina.glb',
};
const REGULAR_KEYS = ['yaris', 'avanza', 'wuling', 'civic', 'fortuner', 'alphard', 'tahubulat'];

export const INDO_PAINTS = [
  [0.86, 0.87, 0.89],
  [0.58, 0.60, 0.64],
  [0.04, 0.045, 0.055],
  [0.22, 0.24, 0.28],
  [0.62, 0.05, 0.05],
  [0.06, 0.14, 0.34],
  [0.72, 0.68, 0.60],
];

export class TrafficMeshes {
  constructor(gl, sharedProg) {
    this.gl = gl;
    this.prog = sharedProg;
    this.meshes = {};
    const byUrl = new Map();
    const ps = [];
    for (const [k, url] of Object.entries(MAP)) {
      if (byUrl.has(url)) {
        this.meshes[k] = byUrl.get(url);
        continue;
      }
      const m = new CarMesh(gl, 64, sharedProg);
      this.meshes[k] = m;
      byUrl.set(url, m);
      ps.push(m.load(url).catch(e => console.warn('Traffic GLB load failed:', k, e)));
    }
    this.ready = Promise.all(ps);
  }
  get(type) {
    const m = this.meshes[type];
    return (m && m.ready) ? m : null;
  }
  getRegular(seedIdx) {
    const k = REGULAR_KEYS[Math.abs(seedIdx | 0) % REGULAR_KEYS.length];
    const m = this.meshes[k];
    if (m && m.ready) return m;
    for (const alt of REGULAR_KEYS) {
      if (this.meshes[alt] && this.meshes[alt].ready) return this.meshes[alt];
    }
    return null;
  }
}
