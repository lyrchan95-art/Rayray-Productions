// 5. Interior shell: kitchen (the heart of the home), corridor, stairwell and bedroom.
// Everything here is built in the body frame and parented to castleRig.body.
//
// Plan (body frame, metres, floor of kitchen at y = 0):
//
//        z=-5 ┌──────────── kitchen ────────────┐ ┌─ bedroom (upper, y=3.6) ─┐
//             │ porthole   [HEARTH]   counter   │ │ arch window   desk        │
//    arch     │                                  │ │ bed                 door ─┼─ landing
//    window   │   table     rug                  ├─┤──────── corridor ───────┤ stair ramp
//             │ armchair            bookcase    door                         door  (x 13.3-15)
//        z=3  └──────────────────────────────────┘ └──── windows (south) ────┘
//            x=-5                               x=5                        x=11     x=15
import * as THREE from 'three';
import { box, boxGeo, wall } from './architecture.js';
import { NavMesh } from './nav.js';
import { PLAYER } from './config.js';

export function buildInterior(body, M) {
  const nav = new NavMesh();
  const anchors = {};
  const interactables = [];
  const R = PLAYER.radius;
  const T = 0.3;

  // ---------- floors, ceilings, slabs (material order px nx py ny pz nz)
  const slab = (top, bottom, side) => [side, side, top, bottom, side, side];
  box(body, slab(M.floor, M.hull, M.hull), 10.6, 0.3, 8.6, 0, -0.15, -1);           // kitchen floor
  box(body, slab(M.hull, M.planks, M.hull), 10.6, 0.3, 8.6, 0, 4.35, -1);           // kitchen ceiling / roof
  box(body, slab(M.floor, M.hull, M.hull), 6.4, 0.3, 2.6, 8, -0.15, 0);             // corridor floor
  box(body, slab(M.hull, M.planks, M.hull), 6.4, 0.25, 2.6, 8, 3.125, 0);           // corridor ceiling
  box(body, slab(M.floor, M.hull, M.hull), 4.6, 0.3, 8.6, 13, -0.15, 0);            // stairwell floor
  box(body, slab(M.hull, M.planks, M.hull), 4.6, 0.3, 8.6, 13, 7.15, 0);            // stairwell roof
  box(body, slab(M.floor, M.planks, M.hull), 6.3, 0.3, 4.6, 8.15, 3.45, -3);        // bedroom floor
  box(body, slab(M.hull, M.planks, M.hull), 6.3, 0.3, 4.6, 8.15, 6.75, -3);         // bedroom roof
  box(body, slab(M.floor, M.planks, M.planks), 3.7, 0.25, 1.6, 13.15, 3.475, -3.2); // landing

  // ceiling beams (kitchen)
  for (let x = -4; x <= 4; x += 2) box(body, M.beam, 0.28, 0.32, 8, x, 4.04, -1);
  box(body, M.beam, 10, 0.3, 0.3, 0, 3.9, -3.3);

  // ---------- walls
  // Kitchen
  wall(body, { c: [-5, -1], n: [1, 0], length: 8.6, height: 4.2, inner: M.plaster, outer: M.hull, frame: M.beam,
    holes: [{ type: 'arch', p: [-5, -1.1], w: 4.0, h: 3.3, y: 0.6, mullions: [2, 2] }] });
  wall(body, { c: [0, -5], n: [0, 1], length: 10.6, height: 4.2, inner: M.plaster, outer: M.hull, frame: M.brass,
    holes: [{ type: 'circle', p: [-3.1, -5], w: 1.1, h: 1.1, y: 1.6 }] });
  wall(body, { c: [0, 3], n: [0, -1], length: 10.6, height: 4.2, inner: M.plaster, outer: M.hull, frame: M.beam,
    holes: [{ type: 'rect', p: [-3.4, 3], w: 1.1, h: 1.3, y: 1.3, mullions: [2, 2] }] });
  wall(body, { c: [5, -1], n: [-1, 0], length: 8.6, height: 4.2, inner: M.plaster, outer: null, frame: M.beam,
    holes: [{ type: 'rect', p: [5, 0], w: 1.6, h: 2.4, y: 0 }] });
  // Corridor
  wall(body, { c: [8, -1], n: [0, 1], length: 6, height: 3.0, inner: M.planks, outer: null });
  wall(body, { c: [8, 1], n: [0, -1], length: 6, height: 3.0, inner: M.planks, outer: M.hull, frame: M.beam,
    holes: [{ type: 'arch', p: [6.9, 1], w: 1.2, h: 1.7, y: 0.9, mullions: [2, 3] }, { type: 'arch', p: [9.3, 1], w: 1.2, h: 1.7, y: 0.9, mullions: [2, 3] }] });
  // Stairwell
  wall(body, { c: [11, 0], n: [1, 0], length: 8.6, height: 7, inner: M.plaster, outer: M.plaster, frame: M.beam,
    holes: [{ type: 'rect', p: [11, 0], w: 1.8, h: 2.4, y: 0 }, { type: 'rect', p: [11, -3.2], w: 1.2, h: 2.3, y: 3.6 }] });
  wall(body, { c: [15, 0], n: [-1, 0], length: 8.6, height: 7, inner: M.plaster, outer: M.hull, frame: M.beam,
    holes: [{ type: 'rect', p: [15, -1.6], w: 1.4, h: 1.6, y: 1.0, mullions: [2, 2] }, { type: 'arch', p: [15, 1.2], w: 2.0, h: 2.3, y: 4.3, mullions: [2, 3] }] });
  wall(body, { c: [13, -4], n: [0, 1], length: 4.6, height: 7, inner: M.plaster, outer: M.hull, frame: M.brass,
    holes: [{ type: 'circle', p: [12.4, -4], w: 1.2, h: 1.2, y: 4.6 }] });
  wall(body, { c: [13, 4], n: [0, -1], length: 4.6, height: 7, inner: M.plaster, outer: M.hull, frame: M.brass,
    holes: [{ type: 'circle', p: [12.2, 4], w: 1.0, h: 1.0, y: 1.2 }] });
  // Bedroom (upper floor)
  wall(body, { c: [8, -5], n: [0, 1], length: 6.6, height: 3, y0: 3.6, inner: M.plaster, outer: M.hull, frame: M.beam,
    holes: [{ type: 'arch', p: [8.2, -5], w: 2.2, h: 2.3, y: 0.45, mullions: [2, 3] }] });
  wall(body, { c: [8, -1], n: [0, -1], length: 6.6, height: 3, y0: 3.6, inner: M.plaster, outer: M.hull, frame: M.beam,
    holes: [{ type: 'rect', p: [9.2, -1], w: 1.2, h: 1.0, y: 1.1, mullions: [2, 1] }] });
  wall(body, { c: [5.32, -3], n: [1, 0], length: 4.6, height: 3, y0: 3.6, inner: M.plaster, outer: M.hull, frame: M.brass,
    holes: [{ type: 'circle', p: [5.32, -3.2], w: 0.9, h: 0.9, y: 1.0 }] });

  // ---------- nav: walkable boxes (inset by R)
  nav.add('kitchen', -5 + R, -3.6, 5 - R, 3 - R, 0)
    .add('kitchen:porthole', -5 + R, -5 + R, -0.1, -3.6, 0)
    .add('kitchen:counter', 3.2, -4.3 + R, 5 - R, -3.6, 0)
    .add('kitchen:door', 4.6, -0.8 + R, 5.6, 0.8 - R, 0)
    .add('corridor', 5.2, -1 + R, 11 - 0.2, 1 - R, 0)
    .add('corridor:door', 10.6, -0.9 + R, 11.5, 0.9 - R, 0)
    .add('stairwell', 11 + R, -4 + R, 13.3, 4 - R, 0)
    .ramp('stairwell:stairs', 13.3, -2.4, 15 - R, 3.6, 'z', 3.6, 0)
    .add('stairwell:landing', 11 + R, -4 + R, 15 - R, -2.4, 3.6)
    .add('bedroom:door', 10.5, -3.8 + R, 11.5, -2.6 - R, 3.6)
    .add('bedroom', 5.32 + R, -5 + R, 11 - 0.2, -1 - R, 3.6);
  // Bottom of the stairs: the ramp box already starts at floor height, step on from the side.

  // ---------- hearth (north wall, centred x = 1.5)
  const hearth = new THREE.Group(); hearth.position.set(1.5, 0, -5); body.add(hearth);
  box(hearth, M.stone, 3.2, 0.45, 1.5, 0, 0.225, 0.75);                         // plinth
  box(hearth, M.stone, 0.75, 2.4, 1.3, -1.2, 1.2, 0.65);                        // left pier
  box(hearth, M.stone, 0.75, 2.4, 1.3, 1.2, 1.2, 0.65);                         // right pier
  box(hearth, M.stone, 3.2, 0.55, 1.3, 0, 2.2, 0.65);                           // lintel
  box(hearth, M.soot, 1.7, 1.8, 0.2, 0, 1.3, 0.1);                              // sooty back
  box(hearth, M.soot, 1.7, 0.05, 1.1, 0, 0.47, 0.6, { cast: false });           // fire floor
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 8, 28, Math.PI), M.iron);
  archRing.position.set(0, 1.6, 1.32); hearth.add(archRing);
  for (const sx of [-0.86, 0.86]) box(hearth, M.iron, 0.18, 1.15, 0.18, sx, 1.03, 1.32);
  box(hearth, M.beam, 3.7, 0.18, 0.55, 0, 2.55, 1.05);                          // mantel shelf
  for (const sx of [-1.6, 1.6]) box(hearth, M.beam, 0.16, 0.34, 0.4, sx, 2.37, 1.1);
  // chimney breast to the ceiling
  const breast = new THREE.Mesh(boxGeo(2.6, 1.6, 0.9), M.plaster);
  breast.position.set(0, 3.4, 0.45); breast.castShadow = breast.receiveShadow = true; hearth.add(breast);
  // logs + embers
  const logGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.1, 8);
  for (const [x, z, ry] of [[-0.2, 0.75, 0.4], [0.25, 0.7, -0.5], [0, 0.9, 1.6]]) {
    const log = new THREE.Mesh(logGeo, M.beam); log.rotation.set(0, ry, Math.PI / 2); log.position.set(x, 0.58, z); hearth.add(log);
  }
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.08, 14), M.ember);
  embers.position.set(0, 0.52, 0.75); embers.userData.dynamic = true; hearth.add(embers);
  anchors.hearth = new THREE.Vector3(1.5, 0.95, -4.25);
  anchors.embers = embers;
  anchors.eraDial = new THREE.Vector3(1.5, 3.4, -4.07);
  nav.block(-0.1, -5, 3.2, -3.6);

  // Iron range / counter to the right of the hearth, cabinets painted sage
  box(body, M.cabinet, 1.8, 0.9, 0.7, 4.0, 0.45, -4.6);
  box(body, M.planks, 1.9, 0.08, 0.78, 4.0, 0.94, -4.58);
  box(body, M.iron, 0.9, 0.12, 0.6, 3.8, 1.04, -4.62);                          // stovetop plate
  nav.block(3.1, -5, 5, -4.25);
  // Shelves above the counter and left of the porthole
  for (const y of [1.75, 2.35]) box(body, M.beam, 1.9, 0.06, 0.32, 4.0, y, -4.84);
  for (const y of [2.6, 3.2]) box(body, M.beam, 1.6, 0.06, 0.32, -1.1, y, -4.84);
  anchors.shelves = [
    { x0: 3.15, x1: 4.85, y: 1.78, z: -4.84 }, { x0: 3.15, x1: 4.85, y: 2.38, z: -4.84 },
    { x0: -1.85, x1: -0.35, y: 2.63, z: -4.84 }, { x0: -1.85, x1: -0.35, y: 3.23, z: -4.84 },
  ];
  // Low dresser under the porthole
  box(body, M.cabinet, 1.6, 0.8, 0.55, -3.1, 0.4, -4.68);
  box(body, M.planks, 1.7, 0.06, 0.62, -3.1, 0.83, -4.66);
  nav.block(-3.95, -5, -2.25, -4.35);

  // Table by the window
  const table = new THREE.Group(); table.position.set(-1.6, 0, 0.3); body.add(table);
  box(table, M.planks, 2.2, 0.09, 1.4, 0, 0.8, 0);
  for (const [x, z] of [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]]) box(table, M.beam, 0.09, 0.76, 0.09, x, 0.38, z);
  nav.block(-2.7, -0.4, -0.5, 1.0);
  anchors.tableTop = new THREE.Vector3(-1.6, 0.845, 0.3);
  // Stools
  for (const [x, z] of [[-1.0, 1.35], [-2.3, -0.75]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.05, 14), M.planks); st.position.set(x, 0.48, z); st.castShadow = true; body.add(st);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; box(body, M.beam, 0.04, 0.46, 0.04, x + Math.cos(a) * 0.14, 0.23, z + Math.sin(a) * 0.14); }
  }

  // Armchair near the window
  const chair = new THREE.Group(); chair.position.set(-3.8, 0, 2.0); chair.rotation.y = 2.4; body.add(chair);
  box(chair, M.fabric, 1.0, 0.42, 0.9, 0, 0.32, 0);
  box(chair, M.fabric, 1.0, 0.8, 0.22, 0, 0.8, -0.4);
  for (const sx of [-0.45, 0.45]) box(chair, M.fabric, 0.18, 0.62, 0.9, sx, 0.5, 0);
  box(chair, M.quilt, 0.7, 0.06, 0.7, 0.05, 0.56, 0.05, { rz: 0.08 });
  nav.block(-4.6, 1.3, -3.0, 2.75);

  // Bookcase on the south wall
  box(body, M.beam, 2.8, 2.6, 0.42, 1.6, 1.3, 2.75);
  for (const y of [0.1, 0.75, 1.4, 2.05]) box(body, M.planks, 2.65, 0.05, 0.38, 1.6, y + 0.03, 2.72);
  anchors.bookShelves = [0.1, 0.75, 1.4, 2.05].map((y) => ({ x0: 0.35, x1: 2.85, y: y + 0.055, z: 2.68 }));
  nav.block(0.2, 2.5, 3.0, 3);
  // A painted door set into the south wall (decor: the castle's "front door")
  box(body, M.door, 1.25, 2.3, 0.08, -1.0, 1.15, 2.95);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 16), M.brass); ring.position.set(-0.55, 1.15, 2.9); body.add(ring);

  // Rugs
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), M.rug); rug.rotation.x = -Math.PI / 2; rug.position.set(1.2, 0.006, 0.0); rug.receiveShadow = true; body.add(rug);
  const rug2 = rug.clone(); rug2.scale.set(0.7, 0.8, 1); rug2.position.set(8, 3.606, -3.0); body.add(rug2);

  // ---------- stairs: visible treads over the ramp
  const steps = 14;
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const z = 3.6 - t * 6.0; const y = t * 3.6;
    box(body, M.planks, 1.7, 3.6 / steps + 0.02, 6 / steps + 0.02, 14.15, y - 3.6 / steps / 2, z);
  }
  // Stringer + railing along the open side of the stairs and landing
  const railMat = M.beam;
  for (let i = 0; i <= 6; i++) {
    const t = i / 6; const z = 3.6 - t * 6.0; const y = t * 3.6;
    box(body, railMat, 0.07, 1.0, 0.07, 13.3, y + 0.5, z);
  }
  const rail = box(body, railMat, 0.09, 0.09, 7.0, 13.3, 1.8 + 1.0, 0.6, { rx: Math.atan2(3.6, 6.0) });
  rail.rotation.x = Math.atan2(3.6, 6.0);
  for (let x = 11.3; x <= 13.3; x += 0.5) box(body, railMat, 0.06, 1.0, 0.06, x, 4.1, -2.4);
  box(body, railMat, 2.2, 0.08, 0.08, 12.25, 4.6, -2.4);
  nav.block(11, -2.45, 13.3, -2.35, 3.0, 5);       // keep the landing rail solid

  // ---------- bedroom furniture
  const bed = new THREE.Group(); bed.position.set(6.6, 3.6, -2.4); body.add(bed);
  box(bed, M.beam, 2.2, 0.45, 1.6, 0, 0.22, 0);
  box(bed, M.linen, 2.0, 0.2, 1.45, 0, 0.55, 0);
  box(bed, M.quilt, 1.4, 0.08, 1.5, 0.3, 0.68, 0);
  box(bed, M.linen, 0.42, 0.16, 1.0, -0.72, 0.72, 0);
  box(bed, M.beam, 0.12, 1.25, 1.6, -1.1, 0.62, 0);
  nav.block(5.3, -3.25, 7.75, -1.55, 3, 6);
  // writing desk under the arch window with a brass spyglass
  box(body, M.beam, 1.6, 0.06, 0.7, 8.2, 4.35, -4.55);
  for (const [x, z] of [[7.5, -4.3], [8.9, -4.3], [7.5, -4.8], [8.9, -4.8]]) box(body, M.beam, 0.06, 0.72, 0.06, x, 3.97, z);
  const spy = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.8, 12), M.brass);
  spy.rotation.set(Math.PI / 2 - 0.25, 0, 0); spy.position.set(8.5, 4.75, -4.7); body.add(spy);
  for (const s of [-1, 1]) box(body, M.brass, 0.02, 0.4, 0.02, 8.5 + s * 0.12, 4.55, -4.6, { rz: s * 0.25 });
  nav.block(7.4, -5, 9.0, -4.15, 3, 6);
  // wardrobe
  box(body, M.cabinet, 1.4, 2.4, 0.6, 10.1, 4.8, -1.35);
  nav.block(9.35, -1.7, 10.85, -1, 3, 6);

  // corridor details: a bench and maps
  box(body, M.beam, 2.2, 0.08, 0.4, 8, 0.45, -0.75);
  for (const x of [7.05, 8.95]) box(body, M.beam, 0.08, 0.45, 0.36, x, 0.225, -0.75);
  nav.block(6.9, -1, 9.1, -0.5);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), M.paper); map.position.set(8, 1.75, -0.98); body.add(map);

  // ---------- exterior: belly, flues and chimney stacks
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.hullBelly);
  belly.scale.set(12.5, 4.6, 8.4); belly.position.set(5, -0.31, -0.5); belly.castShadow = true; belly.receiveShadow = true;
  body.add(belly);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 6, 64), M.iron);
  rim.rotation.x = Math.PI / 2; rim.scale.set(12.5, 8.4, 8); rim.position.set(5, -0.3, -0.5); body.add(rim);

  anchors.chimneyTops = [];
  const flue = (x, z, y0, y1, r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, y1 - y0, 14), M.hullDark);
    m.position.set(x, (y0 + y1) / 2, z); m.castShadow = true; body.add(m);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.45, r * 1.2, 0.35, 14), M.iron);
    cap.position.set(x, y1, z); body.add(cap);
    for (let y = y0 + 1; y < y1 - 0.5; y += 1.6) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, 0.05, 6, 18), M.iron);
      band.rotation.x = Math.PI / 2; band.position.set(x, y, z); body.add(band);
    }
    anchors.chimneyTops.push(new THREE.Vector3(x, y1 + 0.2, z));
  };
  flue(-5.75, 1.7, -1.2, 9.5, 0.42);     // west flues frame the kitchen window
  flue(-5.75, -3.55, -1.0, 11.0, 0.45);
  flue(5.6, -5.75, 2.0, 10.5, 0.45);     // north flues beside the bedroom window
  flue(10.6, -5.75, 2.0, 12.0, 0.55);
  flue(1.5, -4.6, 4.5, 8.5, 0.6);        // hearth chimney through the roof
  // pitched roofs to give the silhouette some shape
  const roof = (x, y, z, w, d, h) => {
    const g = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); g.rotateY(Math.PI / 4);
    const m = new THREE.Mesh(g, M.hull); m.scale.set(w * 0.72, h, d * 0.72); m.position.set(x, y + h / 2, z); m.castShadow = true; body.add(m);
  };
  roof(0, 4.5, -1, 10.8, 8.8, 2.4); roof(13, 7.3, 0, 4.8, 8.8, 3.4); roof(8.15, 6.9, -3, 6.4, 4.8, 2.0);

  // ---------- Era Dial: interactive (see props for the animated rings)
  const dialHit = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), new THREE.MeshBasicMaterial({ visible: false }));
  dialHit.position.copy(anchors.eraDial); dialHit.position.z += 0.05; body.add(dialHit);
  dialHit.userData.interact = { label: 'E — turn the Era Dial', id: 'eraDial' };
  interactables.push(dialHit);

  return { nav, anchors, interactables };
}
