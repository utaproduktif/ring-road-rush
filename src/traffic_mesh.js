// Ring Road Rush V4.1 — 100% Real Hand-Modeled 3D Indonesian Traffic Manager (Zero Boxy Cars!)
import { CarMesh } from './carmesh.js';

const MAP = {
  polisi:    'car/trf_polisi.glb?v=5',
  alphard:   'car/alphard.glb',
  fortuner:  'car/fortuner.glb',
  calya:     'car/trf_avanza.glb',
  bus:       'car/trf_bus.glb?v=5',
  mobilbox:  'car/trf_box.glb',
  pertamina: 'car/trf_pertamina.glb',
  tahubulat: 'car/trf_tahubulat.glb',
  wuling:    'car/trf_wuling.glb',
  yaris:     'car/yaris.glb',
  avanza:    'car/trf_avanza.glb',
  civic:     'car/civic.glb',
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
    const ps = [];
    for (const [k, url] of Object.entries(MAP)) {
      const m = new CarMesh(gl, 64, sharedProg);
      this.meshes[k] = m;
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
