// A Township Tale save-string encoder/decoder (spawn strings).
// Format as documented by the att-string-transcoder project (MIT, Marc Dingena): a bit stream of
//   prefab hash, position (3 floats), rotation (4 floats), scale (float),
//   components:  [hash, bit length, bits]...  0
//   entities:    [hash, bit length, (alive bit + components...)]...  0
//   children:    [1, parent entity hash, child prefab...]...  0-bit
// padded to 32 bits, written as "hash,bytes,uint,uint,...," plus "|count,componentHash,version,...," .

export const COMPONENT = {
  PhysicalMaterialPart: 272188517,
  NetworkRigidbody: 2290978823,
  DurabilityModule: 1871432223,
};

export const MATERIALS = {
  Aluminium: 20178, Ash: 19966, Birch: 37260, Brass: 11420, Canvas: 61790, CarsiAlloy: 24094, Copper: 20186,
  DaisLeather: 33384, DaisRedLeather: 37850, DarkSteelAlloy: 55232, EvinonSteelAlloy: 31502, Gold: 56394, Iron: 1,
  Mythril: 31174, Oak: 24722, OrchiAlloy: 16222, RedIronAlloy: 31468, Redwood: 10962, RedwoodGoteraCoreMaterial: 29972,
  Rope: 35204, Silver: 28618, Straw: 16882, Tin: 54964, TrainingMetalCold: 16064, TrainingMetalHot: 3288,
  UnknownLeather: 42316, Walnut: 15500, WhiteGoldAlloy: 24028, WyrmFaceLeather: 63538,
};

const f32 = new DataView(new ArrayBuffer(4));
const bin = (n, w) => (n >>> 0).toString(2).padStart(w, '0').slice(-w);

class Writer {
  constructor() { this.parts = []; this.len = 0; }
  bits(s) { this.parts.push(s); this.len += s.length; }
  bool(b) { this.bits(b ? '1' : '0'); }
  uint(n) { this.bits(bin(n, 32)); }
  float(x) { f32.setFloat32(0, x); this.bits(bin(f32.getUint32(0), 32)); }
  done() { return this.parts.join(''); }
}

class Reader {
  constructor(s) { this.s = s; this.i = 0; }
  bits(n) { if (this.i + n > this.s.length) throw new Error('String ends too early'); const r = this.s.substr(this.i, n); this.i += n; return r; }
  bool() { return this.bits(1) === '1'; }
  uint() { return parseInt(this.bits(32), 2) >>> 0; }
  float() { f32.setUint32(0, this.uint()); return f32.getFloat32(0); }
}

// ---- component payloads (version 1)
export function materialComponent(materialHash) {
  const w = new Writer(); w.uint(materialHash);
  return { hash: COMPONENT.PhysicalMaterialPart, version: 1, bits: w.done() };
}
export function rigidbodyComponent({ position = [0, 0, 0], rotation = [0, 0, 0, 1], kinematic = false, sleeping = false, velocity = [0, 0, 0], angular = [0, 0, 0] } = {}) {
  const w = new Writer();
  position.forEach(v => w.float(v)); rotation.forEach(v => w.float(v));
  w.bool(kinematic); w.bool(sleeping);
  velocity.forEach(v => w.float(v)); angular.forEach(v => w.float(v));
  return { hash: COMPONENT.NetworkRigidbody, version: 1, bits: w.done() };
}
export function durabilityComponent(integrity) {
  const w = new Writer(); w.float(integrity);
  return { hash: COMPONENT.DurabilityModule, version: 1, bits: w.done() };
}
export function readMaterial(c) { return new Reader(c.bits).uint(); }
export function readRigidbody(c) {
  const r = new Reader(c.bits);
  const v3 = () => [r.float(), r.float(), r.float()];
  return { position: v3(), rotation: [r.float(), r.float(), r.float(), r.float()], kinematic: r.bool(), sleeping: r.bool(), velocity: v3(), angular: v3() };
}
export function readDurability(c) { return new Reader(c.bits).float(); }

// ---- prefab:  { hash, position:[3], rotation:[4], scale, components:[{hash,version,bits}], entities:[{hash,alive,components}], children:[{parentHash,prefab}] }
function writeComponents(w, comps) {
  for (const c of comps) { w.uint(c.hash); w.uint(c.bits.length); w.bits(c.bits); }
  w.uint(0);
}
function prefabBits(p) {
  const w = new Writer();
  w.uint(p.hash);
  (p.position || [0, 0, 0]).forEach(v => w.float(v));
  (p.rotation || [0, 0, 0, 1]).forEach(v => w.float(v));
  w.float(p.scale ?? 1);
  writeComponents(w, p.components || []);
  for (const e of p.entities || []) {
    const ew = new Writer(); ew.bool(e.alive !== false); writeComponents(ew, e.components || []);
    const eb = ew.done();
    w.uint(e.hash); w.uint(eb.length); w.bits(eb);
  }
  w.uint(0);
  for (const ch of p.children || []) { w.bool(true); w.uint(ch.parentHash); w.bits(prefabBits(ch.prefab)); }
  w.bool(false);
  return w.done();
}

function collectVersions(p, map) {
  const add = c => {
    if (map.has(c.hash) && map.get(c.hash) !== c.version) throw new Error(`Component ${c.hash} appears with versions ${map.get(c.hash)} and ${c.version}`);
    map.set(c.hash, c.version);
  };
  (p.components || []).forEach(add);
  (p.entities || []).forEach(e => (e.components || []).forEach(add));
  (p.children || []).forEach(ch => collectVersions(ch.prefab, map));
  return map;
}

export function encode(p, { versions = true } = {}) {
  let bits = prefabBits(p);
  const pad = bits.length % 32 === 0 ? 0 : 32 - (bits.length % 32);
  bits += '0'.repeat(pad);
  const uints = [];
  for (let i = 0; i < bits.length; i += 32) uints.push(parseInt(bits.substr(i, 32), 2) >>> 0);
  const data = [p.hash, bits.length / 8, ...uints].join(',');
  const vmap = collectVersions(p, new Map());
  const parts = [data];
  if (versions && vmap.size > 0 && ![...vmap.values()].includes(0))
    parts.push(`${vmap.size},${[...vmap.entries()].map(([h, v]) => `${h},${v}`).join(',')}`);
  return parts.join(',|') + ',';
}

function readComponents(r) {
  const out = [];
  for (;;) {
    const hash = r.uint();
    if (hash === 0) return out;
    const len = r.uint();
    out.push({ hash, version: 0, bits: r.bits(len) });
  }
}
function readPrefab(r) {
  const p = { hash: r.uint() };
  p.position = [r.float(), r.float(), r.float()];
  p.rotation = [r.float(), r.float(), r.float(), r.float()];
  p.scale = r.float();
  p.components = readComponents(r);
  p.entities = [];
  for (;;) {
    const hash = r.uint();
    if (hash === 0) break;
    const len = r.uint();
    const er = new Reader(r.bits(len));
    p.entities.push({ hash, alive: er.bool(), components: readComponents(er) });
  }
  p.children = [];
  while (r.bool()) { const parentHash = r.uint(); p.children.push({ parentHash, prefab: readPrefab(r) }); }
  return p;
}
function applyVersions(p, vmap) {
  const set = c => { c.version = vmap.get(c.hash) ?? 0; };
  p.components.forEach(set);
  p.entities.forEach(e => e.components.forEach(set));
  p.children.forEach(ch => applyVersions(ch.prefab, vmap));
}

export function decode(str) {
  const s = String(str).trim().replace(/\s+/g, '');
  if (!/^[0-9,|]+$/.test(s)) throw new Error('A spawn string only has digits, commas and |');
  const [dataPart, verPart] = s.split('|');
  const nums = dataPart.split(',').filter(x => x !== '').map(Number);
  if (nums.length < 3) throw new Error('Too short to be a spawn string');
  const [, bytes, ...uints] = nums;
  const bits = uints.map(u => bin(u, 32)).join('');
  // The game writes its exact byte count (not always a multiple of 4); the numbers that follow are that rounded up to whole 32-bit words.
  if (Math.ceil(bytes / 4) !== uints.length)
    throw new Error(`The string says it holds ${bytes} bytes (${Math.ceil(bytes / 4)} numbers) but ${uints.length} numbers follow - part of it may be missing`);
  const p = readPrefab(new Reader(bits));
  const vmap = new Map();
  if (verPart) {
    const v = verPart.split(',').filter(x => x !== '').map(Number);
    for (let i = 1; i + 1 < v.length; i += 2) vmap.set(v[i], v[i + 1]);
  }
  applyVersions(p, vmap);
  return p;
}
