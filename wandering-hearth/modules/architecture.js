// Geometry helpers for the interior shell: boxes with metre-scaled UVs and walls with
// rectangular, arched and round openings (Shape + ExtrudeGeometry).
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

/** BoxGeometry whose UVs are in metres, so tiling textures keep a constant scale. */
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // face order px, nx, py, ny, pz, nz; 4 verts each
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
  }
  return g;
}

export function box(parent, mat, w, h, d, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (opts.ry) mesh.rotation.y = opts.ry;
  if (opts.rx) mesh.rotation.x = opts.rx;
  if (opts.rz) mesh.rotation.z = opts.rz;
  mesh.castShadow = opts.cast ?? true;
  mesh.receiveShadow = opts.receive ?? true;
  parent.add(mesh);
  return mesh;
}

/**
 * A wall slab defined by its inner surface.
 *   c      : [x, z] point on the inner surface at the middle of the wall (floor level y0)
 *   n      : [nx, nz] unit normal pointing INTO the room
 *   length, height, y0, thickness
 *   holes  : [{ type: 'rect'|'arch'|'circle', p: [x, z], w, h, y }] (y = bottom of hole above y0)
 *   inner  : material facing the room, outer: material on the far side (hull)
 * Returns a Group positioned in the parent (body) frame.
 */
export function wall(parent, { c, n, length, height, y0 = 0, thickness = 0.3, holes = [], inner, outer, frame }) {
  const normal = new THREE.Vector3(n[0], 0, n[1]).normalize();
  const uDir = new THREE.Vector3().crossVectors(UP, normal);           // u x up = n  (right-handed)
  const origin = new THREE.Vector3(c[0], y0, c[1]);

  const shape = new THREE.Shape();
  shape.moveTo(-length / 2, 0); shape.lineTo(length / 2, 0); shape.lineTo(length / 2, height); shape.lineTo(-length / 2, height); shape.closePath();
  const holeInfo = [];
  for (const h of holes) {
    const u = new THREE.Vector3(h.p[0], y0, h.p[1]).sub(origin).dot(uDir);
    const path = new THREE.Path();
    const x0 = u - h.w / 2, x1 = u + h.w / 2, yb = h.y, yt = h.y + h.h;
    if (h.type === 'circle') {
      path.absarc(u, yb + h.h / 2, h.w / 2, 0, Math.PI * 2, true);
    } else if (h.type === 'arch') {
      const r = h.w / 2; const ys = yt - r;
      path.moveTo(x0, yb); path.lineTo(x0, ys); path.absarc(u, ys, r, Math.PI, 0, true); path.lineTo(x1, yb); path.lineTo(x0, yb);
    } else {
      path.moveTo(x0, yb); path.lineTo(x0, yt); path.lineTo(x1, yt); path.lineTo(x1, yb); path.lineTo(x0, yb);
    }
    shape.holes.push(path);
    holeInfo.push({ ...h, u });
  }

  const group = new THREE.Group();
  const basis = new THREE.Matrix4().makeBasis(uDir, UP, normal);
  group.quaternion.setFromRotationMatrix(basis);
  group.position.copy(origin);
  parent.add(group);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 24 });
  geo.translate(0, 0, -thickness);       // inner face sits at local z = 0
  const slab = new THREE.Mesh(geo, [inner, inner]);
  slab.castShadow = true; slab.receiveShadow = true;
  group.add(slab);

  if (outer) {
    const skin = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), outer);
    skin.position.z = -thickness - 0.01;
    skin.scale.z = -1;                    // flip to face outward
    skin.receiveShadow = true;
    group.add(skin);
  }

  // Wooden frames and mullions around every opening.
  if (frame) for (const h of holeInfo) addFrame(group, h, frame, thickness);
  return group;
}

function addFrame(group, h, mat, t) {
  const fw = 0.12, depth = t + 0.12;
  const piece = (w, hh, x, y, dd = depth) => {
    const m = new THREE.Mesh(boxGeo(w, hh, dd), mat);
    m.position.set(x, y, -t / 2); m.castShadow = true; m.receiveShadow = true; group.add(m);
  };
  if (h.type === 'circle') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(h.w / 2 + fw * 0.3, fw * 0.7, 10, 40), mat);
    ring.position.set(h.u, h.y + h.h / 2, 0.02); ring.castShadow = true; group.add(ring);
    const ring2 = ring.clone(); ring2.position.z = -t - 0.02; group.add(ring2);
    piece(h.w, 0.04, h.u, h.y + h.h / 2, 0.06);
    piece(0.04, h.h, h.u, h.y + h.h / 2, 0.06);
    return;
  }
  const x0 = h.u - h.w / 2, x1 = h.u + h.w / 2;
  const straight = h.type === 'arch' ? h.h - h.w / 2 : h.h;
  piece(fw, straight, x0 - fw / 2 + 0.02, h.y + straight / 2);
  piece(fw, straight, x1 + fw / 2 - 0.02, h.y + straight / 2);
  piece(h.w + fw * 2, fw, h.u, h.y - fw / 2 + 0.02);                       // sill
  if (h.type === 'arch') {
    const r = h.w / 2;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(r + fw / 2 - 0.02, fw / 2, 8, 32, Math.PI), mat);
    arc.position.set(h.u, h.y + straight, -t / 2); arc.scale.z = depth / fw; arc.castShadow = true; group.add(arc);
  } else {
    piece(h.w + fw * 2, fw, h.u, h.y + h.h + fw / 2 - 0.02);
  }
  if (h.mullions) {
    const cols = h.mullions[0], rows = h.mullions[1];
    for (let i = 1; i < cols; i++) piece(0.045, straight, x0 + (h.w * i) / cols, h.y + straight / 2, 0.06);
    for (let j = 1; j < rows; j++) piece(h.w, 0.045, h.u, h.y + (straight * j) / rows, 0.06);
  }
}
