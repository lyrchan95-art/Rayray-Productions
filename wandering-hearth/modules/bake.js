// Static batching: merge every non-animated interior mesh that shares a material into one
// mesh, in the body frame. Turns several hundred draw calls into a few dozen without
// changing a pixel. Material objects stay shared, so animated materials (embers) still animate.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();        // material -> geometries[]
  const victims = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.dynamic || o.userData.interact) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => !m.visible || m.transparent)) return;
    const m4 = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(m4);
    if (m4.determinant() < 0) flipWinding(g);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const parts = Array.isArray(o.material) && g.groups.length
      ? g.groups.map((gr) => ({ mat: o.material[gr.materialIndex], geo: slice(g, gr.start, gr.count) }))
      : [{ mat: mats[0], geo: g }];
    for (const p of parts) {
      if (!buckets.has(p.mat)) buckets.set(p.mat, { geos: [], cast: false });
      const b = buckets.get(p.mat); b.geos.push(p.geo); b.cast ||= o.castShadow;
    }
    victims.push(o);
  });
  for (const o of victims) o.removeFromParent();
  // drop now-empty groups
  const empties = []; root.traverse((o) => { if (o !== root && o.type === 'Group' && o.children.length === 0 && !o.userData.dynamic) empties.push(o); });
  for (const e of empties) e.removeFromParent();
  for (const [mat, b] of buckets) {
    const merged = mergeGeometries(b.geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = b.cast; mesh.receiveShadow = true;
    root.add(mesh);
  }
  return { merged: victims.length, batches: buckets.size };
}

function slice(g, start, count) {
  const out = new THREE.BufferGeometry();
  for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k];
    out.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize));
  }
  return out;
}

function flipWinding(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i += 3) for (const a of [p, n, uv]) {
    if (!a) continue;
    for (let c = 0; c < a.itemSize; c++) {
      const t = a.array[(i + 1) * a.itemSize + c];
      a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c];
      a.array[(i + 2) * a.itemSize + c] = t;
    }
  }
}
