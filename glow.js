// The glow of an enchanted weapon (TalesUntold), drawn as the mod does it in the game: every part gets a second skin a few millimetres bigger,
// brightest along its edges, with a pattern sliding over it, and each enchantment has sparks of its own. All numbers come from modded.json ("glow").
const lin = c => c.map(v => Math.pow(v, 2.2));
const VERT = `uniform float ext; uniform float prog; varying float vF; varying vec2 vU;
void main() {
  vec3 n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); w.xyz += n * ext;
  vF = 0.125 * pow(max(0.0, 1.0 + dot(normalize(cameraPosition - w.xyz), n)), 3.75 - prog) - 0.02;
  vU = vec2(uv.x, uv.y) * 4.0; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = `uniform sampler2D map; uniform vec3 col; uniform float prog; uniform float inten; uniform float t; varying float vF; varying vec2 vU;
void main() {
  float p = clamp(pow(texture2D(map, vU).r, 2.2) * pow(texture2D(map, vU + vec2(0.0, 0.1 * t)).g, 2.2), 0.0, 1.0) * 3.0 * prog;
  vec3 c = col * prog * inten * (1.0 - clamp(vF, 0.0, 1.0)) * 1.25 + p * 0.55 * mix(vec3(1.0), col, 0.5);
  gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)) * 0.62, 1.0);
}`;
const PV = `attribute float size; attribute vec3 tint; attribute float star; varying vec3 vC; varying float vS; uniform float px;
void main() { vC = tint; vS = star; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_PointSize = max(1.0, size * px / -m.z * (star > 0.5 ? 3.0 : 1.0)); gl_Position = projectionMatrix * m; }`;
const PF = `varying vec3 vC; varying float vS;
float soft(vec2 q) { float r = min(1.0, length(q)); return (1.0 - r) * (1.0 - r) + max(0.0, 1.0 - r * 2.6); }
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; float s = vS > 0.5 ? soft(q * 3.0) + 0.9 * soft(vec2(q.x, q.y * 18.0)) + 0.9 * soft(vec2(q.x * 18.0, q.y)) : soft(q);
  gl_FragColor = vec4(pow(vC * s, vec3(1.0 / 2.2)) * 0.8, 1.0);
}`;
const HV = `attribute vec3 tint; varying vec2 vU; varying vec3 vC; void main() { vU = uv; vC = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HF = `varying vec2 vU; varying vec3 vC; void main() { float y = 2.0 * vU.y - 1.0, a = 1.0 - y * y; gl_FragColor = vec4(pow(vC * a * a * min(1.0, min(vU.x, 1.0 - vU.x) * 6.0), vec3(1.0 / 2.2)), 1.0); }`;
const MOST = 90, HALOS = 16;
export class Glow {
  constructor(THREE, G, image) {
    this.T = THREE; this.G = G; this.image = image; this.group = new THREE.Group(); this.shells = []; this.kinds = []; this.dots = []; this.owe = []; this.maps = {}; this.time = 0;
    const g = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(MOST * 3); this.tint = new Float32Array(MOST * 3); this.size = new Float32Array(MOST); this.star = new Float32Array(MOST);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('tint', new THREE.BufferAttribute(this.tint, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('star', new THREE.BufferAttribute(this.star, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { px: { value: 800 } }, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const h = this.halo = new THREE.BufferGeometry(), uv = new Float32Array(HALOS * 8), ix = []; this.hpos = new Float32Array(HALOS * 12); this.htint = new Float32Array(HALOS * 12);
    for (let i = 0; i < HALOS; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    h.setAttribute('position', new THREE.BufferAttribute(this.hpos, 3)); h.setAttribute('tint', new THREE.BufferAttribute(this.htint, 3)); h.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); h.setIndex(ix); h.setDrawRange(0, 0);
    const hm = new THREE.Mesh(h, new THREE.ShaderMaterial({ vertexShader: HV, fragmentShader: HF, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); hm.frustumCulled = false; hm.renderOrder = 4; this.group.add(hm);
    this.points.frustumCulled = false; this.points.renderOrder = 6; this.group.add(this.points); g.setDrawRange(0, 0);
  }
  map(name) {
    if (this.maps[name]) return this.maps[name];
    const im = this.image(name); if (!im) return null;
    const t = new this.T.Texture(im); t.wrapS = t.wrapT = this.T.RepeatWrapping; t.needsUpdate = true; return (this.maps[name] = t);
  }
  // parts: [{geometry, matrix}] in the weapon's space; kinds: [[which, level], ...]
  set(parts, kinds) {
    for (const s of this.shells) { this.group.remove(s.mesh); s.mesh.material.dispose(); }
    this.shells = []; const same = JSON.stringify(kinds) === JSON.stringify(this.kinds); this.kinds = kinds;
    if (!same) { this.dots = []; this.owe = kinds.map(() => 0); }
    if (!kinds.length) { this.dots = []; this.geo.setDrawRange(0, 0); this.halo.setDrawRange(0, 0); return; }
    const T = this.T, all = new T.Box3();
    for (const p of parts) {
      if (!p.geometry.boundingBox) p.geometry.computeBoundingBox();
      const box = p.geometry.boundingBox.clone().applyMatrix4(p.matrix); all.union(box);
      const mesh = new T.Mesh(p.geometry, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { map: { value: null }, col: { value: new T.Vector3() }, prog: { value: 0.4 }, inten: { value: 0 }, t: { value: 0 }, ext: { value: 0.0032 } }, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
      mesh.matrixAutoUpdate = false; mesh.matrix.copy(p.matrix); mesh.renderOrder = 5; this.group.add(mesh); this.shells.push({ mesh, box, geometry: p.geometry, matrix: p.matrix });
    }
    const d = all.getSize(new T.Vector3()), ax = d.x > d.y && d.x > d.z ? 'x' : d.y > d.z ? 'y' : 'z'; this.ax = ax; this.all = all;
    for (const s of this.shells) { const c = s.box.getCenter(new T.Vector3()), z = s.box.getSize(new T.Vector3()); s.along = (c[ax] - all.min[ax]) / Math.max(0.01, d[ax]); s.weight = z.length();
      // along its middle (a little past both ends), and how wide: for the halo
      const g = s.geometry.boundingBox, h = g.getSize(new T.Vector3()).multiplyScalar(0.5), m = g.getCenter(new T.Vector3()).applyMatrix4(s.matrix), a = ['x', 'y', 'z'].map(k => { const v = new T.Vector3(); v[k] = h[k]; return v.transformDirection ? v.applyMatrix4(new T.Matrix4().extractRotation(s.matrix)) : v; }).sort((p, q) => q.length() - p.length());
      s.mid = m; s.way = a[0].clone().normalize(); s.half = a[0].length() + 0.035; s.wide = a[1].length() + 0.055; s.half = Math.max(s.half, s.wide); }
    this.paint();
  }
  // whose colour it is here and now: one enchantment breathes, several follow each other along the weapon
  at(along) {
    const t = this.time, S = this.G.styles, n = this.kinds.length;
    if (n === 1) { const [k, l] = this.kinds[0]; return { c: S[k].c, k, l, p: 0.84 + 0.16 * Math.sin(2.1 * t - along * 4) }; }
    let x = (t * 0.45 - along * 0.9) % n; if (x < 0) x += n;
    const i = Math.min(n - 1, Math.floor(x)); let f = x - i; f = f < 0.55 ? 0 : (f - 0.55) / 0.45; f = f * f * (3 - 2 * f);
    const a = this.kinds[i], b = this.kinds[(i + 1) % n], m = f < 0.5 ? a : b;
    return { c: S[a[0]].c.map((v, j) => v + (S[b[0]].c[j] - v) * f), k: m[0], l: m[1], p: 0.92 + 0.08 * Math.sin(2.1 * t - along * 4) };
  }
  paint() {
    for (const s of this.shells) { const q = this.at(s.along), u = s.mesh.material.uniforms; u.col.value.set(...lin(q.c)); u.map.value = this.map(this.G.styles[q.k].p); u.prog.value = this.G.progress[q.l]; u.inten.value = this.G.bright[q.l] * q.p; u.t.value = this.time; }
  }
  spot() {
    let u = Math.random() * this.shells.reduce((a, s) => a + s.weight, 0), s = this.shells[0];
    for (const q of this.shells) { s = q; if ((u -= q.weight) <= 0) break; }
    const p = s.geometry.attributes.position; return new this.T.Vector3().fromBufferAttribute(p, Math.floor(Math.random() * p.count)).applyMatrix4(s.matrix);
  }
  spark(k, l) {
    const st = this.G.styles[k], R = Math.random, bell = () => (R() + R() + R() - 1.5) * 1.6, T = this.T, life = st.l * (0.7 + 0.6 * R()), size = st.z * (0.7 + 0.6 * R()) * (1 + 0.12 * (l - 1)), q = { h: st.h, t: 0, life, size, c: lin(st.c), e: lin(st.e), ph: R() * 6.28, v: new T.Vector3() };
    if (st.h === 'arc') {
      const a = this.spot(); let b = this.spot(); for (let i = 0; i < 6 && a.distanceTo(b) > 0.3; i++) b = this.spot();
      let was = a; for (let i = 1; i <= 5; i++) { const to = a.clone().lerp(b, i / 5); if (i < 5) to.add(new T.Vector3(bell(), bell(), bell()).multiplyScalar(0.013)); for (let j = 0; j < 4; j++) this.dots.push({ ...q, p: was.clone().lerp(to, j / 4), size: st.z * 1.5 }); was = to; }
      return;
    }
    if (st.h === 'ring') {
      const c = this.all.getCenter(new T.Vector3()), d = this.all.getSize(new T.Vector3()); c[this.ax] = this.all.max[this.ax] - d[this.ax] * 0.2; const [u, v] = 'xyz'.replace(this.ax, '');
      for (let i = 0; i < 12; i++) { const w = new T.Vector3(); w[u] = Math.cos(6.283 * i / 12); w[v] = Math.sin(6.283 * i / 12); this.dots.push({ ...q, p: c.clone().addScaledVector(w, 0.03), v: w.multiplyScalar(0.42), size: st.z }); } return;
    }
    q.p = this.spot();
    if (st.h === 'ember') q.v.set(bell() * 0.05, 0.16 + 0.24 * R(), bell() * 0.05);
    else if (st.h === 'drip') q.v.set(0, -0.02, 0);
    else if (st.h === 'drop') q.v.set(bell() * 0.03, 0, bell() * 0.03);
    else if (st.h === 'snow') q.v.set(bell() * 0.035, -0.05 - 0.05 * R(), bell() * 0.035);
    else if (st.h === 'float') q.v.set(bell() * 0.03, 0.05 * R(), bell() * 0.03);
    else if (st.h === 'inward') { const d = new T.Vector3(bell(), bell(), bell()).normalize(); q.p.addScaledVector(d, 0.13); q.v.copy(d).multiplyScalar(-0.13 / life); }
    else if (st.h === 'orbit' || st.h === 'spiral') { q.o = q.p.clone(); q.r = 0.035 + 0.03 * R(); }
    this.dots.push(q);
  }
  halos(eye) {
    const T = this.T, n = Math.min(HALOS, this.shells.length), N = new T.Vector3(), P = new T.Vector3();
    for (let i = 0; i < n; i++) {
      const s = this.shells[i], q = this.at(s.along), a = this.G.halo[q.l] * q.p; N.copy(eye).sub(s.mid).cross(s.way); if (N.lengthSq() < 1e-9) N.set(1, 0, 0); N.normalize().multiplyScalar(s.wide);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], j) => { P.copy(s.mid).addScaledVector(s.way, u * s.half).addScaledVector(N, v); this.hpos.set([P.x, P.y, P.z], i * 12 + j * 3); this.htint.set(lin(q.c).map(x => x * a), i * 12 + j * 3); });
    }
    this.halo.attributes.position.needsUpdate = this.halo.attributes.tint.needsUpdate = true; this.halo.setDrawRange(0, n * 6);
  }
  // eye: where the camera is, in the weapon's space
  step(dt, sparks, px, eye) {
    if (!this.kinds.length || !this.shells.length) return; dt = Math.min(0.05, dt); this.time += dt; this.paint(); if (eye) this.halos(eye);
    if (!sparks) { this.geo.setDrawRange(0, 0); return; }
    const share = 1 / Math.sqrt(this.kinds.length);
    this.kinds.forEach(([k, l], i) => { this.owe[i] = Math.min(4, (this.owe[i] || 0) + dt * this.G.styles[k].r * this.G.many[l] * share * (0.5 + Math.random())); while (this.owe[i] >= 1) { this.owe[i]--; this.spark(k, l); } });
    for (const q of this.dots) {
      q.t += dt; const h = q.h;
      if (h === 'drop' || h === 'drip' && q.t > 0.12) q.v.y -= (h === 'drip' ? 1.1 : 1.9) * dt;
      if (h === 'ember') { q.v.x += Math.sin(q.t * 9 + q.ph) * 0.5 * dt; q.v.z += Math.cos(q.t * 8 + q.ph) * 0.5 * dt; }
      if (h === 'ring') q.v.multiplyScalar(1 - 2.2 * dt);
      if (q.o) { const a = q.ph + q.t * (h === 'orbit' ? 4.2 : 5.5), r = q.r * (h === 'orbit' ? 1 : 1 + 0.5 * q.t); q.p.set(q.o.x + Math.cos(a) * r, q.o.y + (h === 'spiral' ? 0.1 * q.t : 0.03 * Math.sin(q.t * 2 + q.ph)), q.o.z + Math.sin(a) * r); } else q.p.addScaledVector(q.v, dt);
    }
    this.dots = this.dots.filter(q => q.t < q.life).slice(-MOST);
    this.dots.forEach((q, i) => {
      const k = q.t / q.life, glint = q.h === 'glint', a = (glint ? 1 : Math.min(1, k * 6)) * (1 - k * k) * 0.8;
      this.pos.set([q.p.x, q.p.y, q.p.z], i * 3); this.tint.set(q.c.map((v, j) => (v + (q.e[j] - v) * k) * a), i * 3); this.size[i] = 2 * q.size * (glint ? Math.sin(Math.PI * k) * 1.5 : 1 - 0.35 * k); this.star[i] = glint ? 1 : 0;
    });
    for (const n of ['position', 'tint', 'size', 'star']) this.geo.attributes[n].needsUpdate = true;
    this.geo.setDrawRange(0, this.dots.length); this.points.material.uniforms.px.value = px;
  }
}
