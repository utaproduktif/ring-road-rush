// Real Textured 3D Indonesian Traffic Mesh Manager (reuses heroMesh.prog with zero extra shader compiles!)
import { CarMesh } from './carmesh.js';

const MAP = {
  polisi:   'car/trf_polisi.glb',
  alphard:  'car/alphard.glb',
  fortuner: 'car/trf_avanza.glb',
  calya:    'car/trf_avanza.glb',
  bus:      'car/trf_bus.glb',
  mobilbox: 'car/trf_box.glb',
};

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
}
