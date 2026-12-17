import { detachedUniforms } from './bodywork.js';
// Ring Road Rush V4 — Plug-and-Play Multi-Material & Multi-Texture GLB CarMesh Engine
import { Program } from './glx.js';
import { CARMESH_VS, CARMESH_FS, CARMESH_DEPTH_FS } from './sh_carmesh.js';

const MATS = ['paint', 'chrome', 'glass', 'rubber', 'black', 'lens_red', 'lens_clear', 'lens_amber', 'reflector', 'leather',
  'interior_dark', 'wheel_metal', 'brake', 'under', 'wood', 'dial'];
const TRANSP = new Set(['glass', 'lens_clear']);
const GROUPES = [['deck_lip', 6], ['hood_scoop', 5], ['front_bumper', 1], ['rear_bumper', 2], ['ext_mirror_L', 3], ['ext_mirror_R', 4], ['ext_handle_L', 7], ['ext_handle_R', 8]];
const NG = 9;
const NCOMP = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

function classifyGltfMat(mObj) {
  if (!mObj) return { slot: 'paint', col: [1, 1, 1], isGlass: false, imgIdx: -1, tintable: true };
  const rawName = (mObj.name || '').trim();
  const baseName = rawName.replace(/\.\d+$/, '');
  const pbr = mObj.pbrMetallicRoughness || {};
  const bc = pbr.baseColorFactor || [1, 1, 1, 1];
  const met = pbr.metallicFactor !== undefined ? pbr.metallicFactor : 0;
  const rgh = pbr.roughnessFactor !== undefined ? pbr.roughnessFactor : 0.5;
  const alphaMode = mObj.alphaMode || 'OPAQUE';
  const imgIdx = (pbr.baseColorTexture && mObj._imgIdx !== undefined) ? mObj._imgIdx : -1;

  if (MATS.includes(baseName)) {
    return { slot: baseName, col: [bc[0], bc[1], bc[2]], isGlass: TRANSP.has(baseName), imgIdx, tintable: baseName === 'paint' && imgIdx < 0 };
  }
  const n = rawName.toLowerCase();
  if (/tyre|tire|rubber|tread|sidewall|ban|lambert9|lambert10/.test(n)) return { slot: 'rubber', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/red_glass|tail|brake_light|stop|rear_light|lampu_belakang|firebrick/.test(n)) return { slot: 'lens_red', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/\borange\b|\bamber\b|turn_sig|blinker|sein/.test(n)) return { slot: 'lens_amber', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/glass|window|windshield|kaca|vitre/.test(n) && !/frame|trim|rubber|seal|pillar|body|door|cabin|interior|dash|seat|mirror|light|lamp|red|amber|orange|emblem|chrome/.test(n)) return { slot: 'glass', col: [bc[0], bc[1], bc[2]], isGlass: true, imgIdx, tintable: false };
  if (/rim|wheel|velg|alloy/.test(n)) return { slot: 'wheel_metal', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/brake|caliper|disc|rotor/.test(n)) return { slot: 'brake', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/mirror|chrome|exhaust|metal|emblem|logo|badge|silver/.test(n)) return { slot: 'chrome', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/light|lamp|head|led|hl_/.test(n)) return { slot: 'reflector', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (/cabin|interior|dash|leather|seat|plastic|grid|grille|engine|trim|black|dark|chassis|under|frame|vent/.test(n)) return { slot: 'black', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  if (alphaMode === 'BLEND' && bc[3] < 0.35 && imgIdx < 0 && !/cabin|interior|body|door|seat|trim|frame|wheel|tire/.test(n)) return { slot: 'glass', col: [bc[0], bc[1], bc[2]], isGlass: true, imgIdx, tintable: false };
  // Very dark non-textured material -> black trim
  const lum = bc[0] * 0.3 + bc[1] * 0.59 + bc[2] * 0.11;
  if (imgIdx < 0 && lum < 0.08 && met < 0.5 && rgh > 0.45) return { slot: 'black', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: false };
  return { slot: 'paint', col: [bc[0], bc[1], bc[2]], isGlass: false, imgIdx, tintable: imgIdx < 0 };
}

function lireGlb(buf) {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB');
  const jl = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  const bin0 = 20 + jl + 8;
  const acc = (i, color = false) => {
    const a = json.accessors[i], bv = json.bufferViews[a.bufferView], nc = NCOMP[a.type];
    const off = bin0 + (bv.byteOffset || 0) + (a.byteOffset || 0);
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array, 5122: Int16Array, 5120: Int8Array }[a.componentType];
    const stride = bv.byteStride || T.BYTES_PER_ELEMENT * nc;
    if (color && a.normalized && a.componentType === 5121 && stride === nc)
      return { data: new Uint8Array(buf, off, a.count * nc), nc, count: a.count, bytes: true };
    if (!a.normalized && stride === T.BYTES_PER_ELEMENT * nc && off % T.BYTES_PER_ELEMENT === 0)
      return { data: new T(buf, off, a.count * nc), nc, count: a.count };
    const out = new Float32Array(a.count * nc);
    const lire = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8', 5122: 'getInt16', 5120: 'getInt8' }[a.componentType];
    const norm = a.normalized ? { 5123: 1 / 65535, 5121: 1 / 255, 5122: 1 / 32767, 5120: 1 / 127 }[a.componentType] || 1 : 1;
    for (let k = 0; k < a.count; k++) for (let c = 0; c < nc; c++) out[k * nc + c] = dv[lire](off + k * stride + c * T.BYTES_PER_ELEMENT, true) * norm;
    return { data: out, nc, count: a.count };
  };
  const local = (n) => {
    if (n.matrix) return n.matrix.slice();
    const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
    const [x, y, z, w] = q;
    return [
      (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
      2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
      2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
      t[0], t[1], t[2], 1];
  };
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = v; } return o; };
  const parent = {};
  (json.nodes || []).forEach((n, i) => (n.children || []).forEach(c => { parent[c] = i; }));
  const monde = (i) => (i in parent ? mul(monde(parent[i]), local(json.nodes[i])) : local(json.nodes[i]));

  const embeddedImgs = (json.images || []).map(im => {
    if (im.bufferView === undefined) return null;
    const bv = json.bufferViews[im.bufferView];
    const off = bin0 + (bv.byteOffset || 0);
    return { bytes: new Uint8Array(buf, off, bv.byteLength), mime: im.mimeType || 'image/jpeg' };
  });
  const matInfos = (json.materials || []).map(m => {
    const pbr = m.pbrMetallicRoughness || {};
    const bct = pbr.baseColorTexture;
    let imgIdx = -1;
    if (bct && json.textures && json.textures[bct.index] && json.textures[bct.index].source !== undefined) {
      imgIdx = json.textures[bct.index].source;
    }
    return classifyGltfMat(Object.assign({}, m, { _imgIdx: imgIdx }));
  });

  const pieces = [];
  (json.nodes || []).forEach((n, i) => {
    if (n.mesh === undefined) return;
    const M = monde(i), prims = [];
    for (const pr of json.meshes[n.mesh].primitives) {
      if (pr.mode !== undefined && pr.mode !== 4) continue;
      const pos = acc(pr.attributes.POSITION), nrm = pr.attributes.NORMAL !== undefined ? acc(pr.attributes.NORMAL) : null;
      const uv = pr.attributes.TEXCOORD_0 !== undefined ? acc(pr.attributes.TEXCOORD_0) : null;
      const col = pr.attributes.COLOR_0 !== undefined ? acc(pr.attributes.COLOR_0, true) : null;
      const idx = pr.indices !== undefined ? acc(pr.indices).data : Float32Array.from({ length: pos.count }, (_, k) => k);
      const matIdx = pr.material !== undefined ? pr.material : -1;
      const minfo = matIdx >= 0 ? matInfos[matIdx] : { slot: 'paint', col: [1, 1, 1], isGlass: false, imgIdx: -1, tintable: true };
      prims.push({ pos, nrm, col, uv, idx, mat: minfo.slot, matIdx, minfo });
    }
    pieces.push({ name: n.name || '', M, prims });
  });
  pieces.embeddedImgs = embeddedImgs;
  pieces.matInfos = matInfos;
  return pieces;
}

let _whiteTex = null;
function getWhiteTex(gl) {
  if (_whiteTex) return _whiteTex;
  _whiteTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, _whiteTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  return _whiteTex;
}

export class CarMesh {
  constructor(gl, shadowSize = 1024, sharedProg = null) {
    this.gl = gl;
    this.ready = false;
    this.prog = sharedProg || new Program(gl, CARMESH_VS, CARMESH_FS, 'voiture-maillage');
    this.wheels = [];
    this.tris = 0;
    this.tex = getWhiteTex(gl);
    this.hasTex = 0;
    this.textures = [];
    this.matBatches = [];
    this.glassBatches = [];
    this.progOmbre = sharedProg ? null : new Program(gl, CARMESH_VS, CARMESH_DEPTH_FS, 'voiture-ombre');
    this.shN = shadowSize;
    this.shOk = false;
    this.shMat = new Float32Array(16);
    if (!sharedProg) {
      this.shTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.shTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT16, shadowSize, shadowSize, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.shFb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shTex, 0);
      gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      this.shOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
  }
  checkShadow() {
    if (!this.shOk || !this.shFb) return;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb);
    this.shOk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  renderShadow(c, sun, carRot, poseDamage, dm) {
    if (!this.ready || !this.shOk || !this.progOmbre) return;
    const gl = this.gl, N = this.shN, R = carRot;
    let lx = R[0]*sun[0] + R[1]*sun[1] + R[2]*sun[2];
    let ly = R[3]*sun[0] + R[4]*sun[1] + R[5]*sun[2];
    let lz = R[6]*sun[0] + R[7]*sun[1] + R[8]*sun[2];
    if (ly < 0.08) { ly = 0.08; const n = Math.hypot(lx, ly, lz); lx /= n; ly /= n; lz /= n; }
    let ax = -lz, ay = 0, az = lx, an = Math.hypot(ax, az);
    if (an < 1e-4) { ax = 1; az = 0; } else { ax /= an; az /= an; }
    const bx = ly*az - lz*ay, by = lz*ax - lx*az, bz = lx*ay - ly*ax;
    const cx = 0, cy = 0.72, cz = 0, S = 2.85, D = 3.2;
    const M = this.shMat;
    M[0] = ax/S; M[4] = ay/S; M[8] = az/S; M[12] = -(ax*cx + ay*cy + az*cz)/S;
    M[1] = bx/S; M[5] = by/S; M[9] = bz/S; M[13] = -(bx*cx + by*cy + bz*cz)/S;
    M[2] = -lx/D; M[6] = -ly/D; M[10] = -lz/D; M[14] = (lx*cx + ly*cy + lz*cz)/D;
    M[3] = 0; M[7] = 0; M[11] = 0; M[15] = 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shFb);
    gl.viewport(0, 0, N, N);
    gl.colorMask(false, false, false, false);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    const pr = this.progOmbre;
    pr.use();
    pr.set('uViewProj', M); pr.set('uCarPos', 0, 0, 0);
    pr.set('uCarRot', new Float32Array([1,0,0, 0,1,0, 0,0,1]));
    poseDamage(pr);
    pr.set('uCarPos', 0, 0, 0); pr.set('uCarRot', new Float32Array([1,0,0, 0,1,0, 0,0,1]));
    pr.set('uRoue', 0, 0, 0, 0); pr.set('uSpin', 0, 0);
    gl.bindVertexArray(this.va);
    const P = this.partis(dm), W = this._roues;
    for (const b of this.matBatches) if (!P[b.g] && b.count) gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, b.start * 4);
    for (const w of this.wheels) {
      if (W[w.rang]) continue;
      pr.set('uRoue', w.piv[0], w.piv[1], w.piv[2], 1);
      pr.set('uSpin', c.wheel % (Math.PI * 2), w.front ? c.steer * 0.32 : 0);
      gl.drawElements(gl.TRIANGLES, w.count, gl.UNSIGNED_INT, w.start * 4);
    }
    gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  async load(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('Vehicle GLB not found: ' + r.status);
    const pieces = lireGlb(await r.arrayBuffer());
    this.build(pieces);
    const gl = this.gl;
    const neededImgs = new Set();
    for (const m of (pieces.matInfos || [])) if (m.imgIdx >= 0) neededImgs.add(m.imgIdx);
    this.textures = new Array((pieces.embeddedImgs || []).length).fill(null);
    await Promise.all([...neededImgs].map(async (idx) => {
      const im = pieces.embeddedImgs[idx];
      if (!im) return;
      try {
        const bmp = await createImageBitmap(new Blob([im.bytes], { type: im.mime }));
        const tx = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
        bmp.close();
        this.textures[idx] = tx;
      } catch (e) { console.warn('GLB tex decode failed:', idx, e); }
    }));
    if (this.textures[0]) { this.tex = this.textures[0]; this.hasTex = 1; }
    this.ready = true;
    return this;
  }

  build(pieces) {
    const gl = this.gl;
    let nV = 0, nI = 0;
    for (const pc of pieces) for (const pr of pc.prims) {
      nV += pr.pos.count;
      nI += pr.idx.length - pr.idx.length % 3;
    }
    const bytes = new Uint8Array(nV * 28);
    const V = new Float32Array(bytes.buffer), H = new Int16Array(bytes.buffer);
    const opMap = new Map(), glMap = new Map();
    const roues = [];
    let nv = 0;
    for (const pc of pieces) {
      const roue = /^wheel_/.test(pc.name), M = pc.M;
      const grp = (GROUPES.find(g => pc.name.startsWith(g[0])) || [0, 0])[1];
      const piv = roue ? [-M[12], M[13], M[14]] : null;
      const wIdx = [];
      for (const pr of pc.prims) {
        if (pc.name === 'rear_bumper_tag' && pr.mat !== 'dial' && pr.mat !== 'chrome') continue;
        let mi = MATS.indexOf(pr.mat);
        if (mi < 0) mi = 4;
        const base = nv, P = pr.pos.data, N = pr.nrm ? pr.nrm.data : null, C = pr.col;
        for (let k = 0; k < pr.pos.count; k++) {
          const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
          let px = M[0] * x + M[4] * y + M[8] * z, py = M[1] * x + M[5] * y + M[9] * z, pz = M[2] * x + M[6] * y + M[10] * z;
          if (!roue) { px += M[12]; py += M[13]; pz += M[14]; }
          let nx = 0, ny = 1, nz = 0;
          if (N) {
            const a = N[k * 3], b = N[k * 3 + 1], c = N[k * 3 + 2];
            nx = M[0] * a + M[4] * b + M[8] * c; ny = M[1] * a + M[5] * b + M[9] * c; nz = M[2] * a + M[6] * b + M[10] * c;
            const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
          }
          const o = nv * 7, h = nv * 14 + 6, b = nv * 28 + 18;
          V[o] = -px; V[o + 1] = py; V[o + 2] = pz;
          H[h] = Math.round(-nx * 32767); H[h + 1] = Math.round(ny * 32767); H[h + 2] = Math.round(nz * 32767);
          bytes[b] = mi | (grp << 4);
          bytes[b + 1] = C ? (C.bytes ? C.data[k * C.nc] : Math.round(C.data[k * C.nc] * 255)) : 255;
          V[o + 5] = pr.uv ? pr.uv.data[k * 2] : -1.0;
          V[o + 6] = pr.uv ? pr.uv.data[k * 2 + 1] : -1.0;
          nv++;
        }
        const verre = pr.minfo.isGlass;
        const key = grp + ':' + pr.matIdx;
        const targetMap = verre ? glMap : opMap;
        if (!roue && !targetMap.has(key)) targetMap.set(key, { g: grp, minfo: pr.minfo, idx: [] });
        const dst = roue ? wIdx : targetMap.get(key).idx;
        for (let k = 0; k + 2 < pr.idx.length; k += 3) {
          dst.push(base + pr.idx[k], base + pr.idx[k + 2], base + pr.idx[k + 1]);
        }
      }
      if (roue) roues.push({ name: pc.name, piv, idx: wIdx, front: piv[2] > 0 });
    }
    const I = new Uint32Array(nI);
    let cursor = 0;
    const append = l => { const start = cursor; I.set(l, start); cursor += l.length; return start; };
    this.matBatches = [...opMap.values()].map(b => ({ g: b.g, minfo: b.minfo, start: append(b.idx), count: b.idx.length }));
    this.wheels = roues.map(w => ({ name: w.name, piv: w.piv, front: w.front, rang: (w.front ? 0 : 2) + (w.piv[0] > 0 ? 1 : 0), start: append(w.idx), count: w.idx.length }));
    this.glassBatches = [...glMap.values()].map(b => ({ g: b.g, minfo: b.minfo, start: append(b.idx), count: b.idx.length }));
    this.tris = I.length / 3;
    this.va = gl.createVertexArray();
    gl.bindVertexArray(this.va);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.SHORT, true, 28, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, false, 28, 18);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 28, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  partis(dm) {
    const P = this._partis || (this._partis = new Uint8Array(NG)), W = this._roues || (this._roues = new Uint8Array(4));
    P.fill(0); W.fill(0);
    if (!dm) return P;
    const p = dm.parts;
    if (dm.bumpF >= 2) P[1] = 1;
    if (dm.bumpR >= 2) P[2] = 1;
    if (p) { P[3] = p.mirrors[0]; P[4] = p.mirrors[1]; P[5] = p.hood; P[6] = p.trunk; P[7] = p.doors[0]; P[8] = p.doors[1]; for (let i = 0; i < 4; i++) W[i] = p.wheels[i]; }
    return P;
  }

  drawOpaque(c, dm, overridePaint = null) {
    const gl = this.gl, pr = this.prog, P = this.partis(dm), W = this._roues;
    gl.bindVertexArray(this.va);
    gl.activeTexture(gl.TEXTURE6);
    pr.set('uTex', 6); pr.set('uPass', 0); pr.set('uRoue', 0, 0, 0, 0); pr.set('uSpin', 0, 0);
    for (const b of this.matBatches) {
      if (P[b.g] || !b.count) continue;
      const tx = (b.minfo.imgIdx >= 0 && this.textures[b.minfo.imgIdx]) ? this.textures[b.minfo.imgIdx] : getWhiteTex(gl);
      const hasT = (b.minfo.imgIdx >= 0 && this.textures[b.minfo.imgIdx]) ? 1 : 0;
      gl.bindTexture(gl.TEXTURE_2D, tx);
      pr.set('uHasTex', hasT);
      if (b.minfo.slot === 'paint') {
        const col = (overridePaint && b.minfo.tintable) ? overridePaint : b.minfo.col;
        pr.set('uPaint', col[0], col[1], col[2]);
        pr.set('uPaint2', col[0], col[1], col[2]);
      }
      gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, b.start * 4);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex); pr.set('uHasTex', this.hasTex);
    for (const w of this.wheels) {
      if (W[w.rang]) continue;
      pr.set('uRoue', w.piv[0], w.piv[1], w.piv[2], 1);
      pr.set('uSpin', c.wheel % (Math.PI * 2), w.front ? c.steer * 0.32 : 0);
      gl.drawElements(gl.TRIANGLES, w.count, gl.UNSIGNED_INT, w.start * 4);
    }
  }

  drawGlass(dm) {
    const gl = this.gl, pr = this.prog, P = this.partis(dm);
    gl.bindVertexArray(this.va);
    gl.activeTexture(gl.TEXTURE6);
    pr.set('uTex', 6); pr.set('uPass', 1); pr.set('uRoue', 0, 0, 0, 0); pr.set('uSpin', 0, 0);
    for (const b of this.glassBatches) {
      if (P[b.g] || !b.count) continue;
      const tx = (b.minfo.imgIdx >= 0 && this.textures[b.minfo.imgIdx]) ? this.textures[b.minfo.imgIdx] : getWhiteTex(gl);
      gl.bindTexture(gl.TEXTURE_2D, tx);
      pr.set('uHasTex', (b.minfo.imgIdx >= 0 && this.textures[b.minfo.imgIdx]) ? 1 : 0);
      gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, b.start * 4);
    }
  }

  drawPiece(e) { return; }
}
