// 9. Props and life: hanging pots and herbs that swing with the castle's tilt, pipes whose
// brass bands pulse with every footfall, instanced jars and books, the Era Dial, lanterns,
// a wall clock, table clutter and floating dust motes.
import * as THREE from 'three';
import { Particles } from './particles.js';

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

function potGeo(r, h, flare = 1.05) {
  const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r * 0.9, 0), new THREE.Vector2(r, h * 0.12),
    new THREE.Vector2(r, h * 0.85), new THREE.Vector2(r * flare, h), new THREE.Vector2(r * flare - 0.015, h), new THREE.Vector2(r - 0.02, h * 0.85),
    new THREE.Vector2(r - 0.02, 0.02), new THREE.Vector2(0, 0.02)];
  return new THREE.LatheGeometry(pts, 20);
}

export class Props {
  constructor(body, anchors, M, rig) {
    this.body = body; this.rig = rig; this.M = M;
    this.pendulums = [];
    this.bands = null;
    this.pulseClock = 10;
    this._g = new THREE.Vector3();
    const R = rng(42);

    // ---------- hanging pots, pans and herbs on the beam in front of the hearth
    const hangX = [-0.6, 0.0, 0.7, 1.4, 2.2, 2.9, 3.6];
    hangX.forEach((x, i) => {
      const len = 0.45 + R() * 0.5;
      const pivot = new THREE.Group(); pivot.position.set(x, 3.75, -3.3); body.add(pivot);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len, 4), M.iron);
      chain.position.y = -len / 2; pivot.add(chain);
      const kind = i % 3;
      let mesh;
      if (kind === 0) {
        mesh = new THREE.Mesh(potGeo(0.16 + R() * 0.06, 0.22), M.copper);
        mesh.rotation.x = Math.PI; mesh.position.y = -len;
      } else if (kind === 1) {
        mesh = new THREE.Group();
        const pan = new THREE.Mesh(potGeo(0.17, 0.06, 1.15), M.iron); pan.rotation.x = Math.PI / 2; pan.position.set(0, -0.2, 0); mesh.add(pan);
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 6), M.iron); handle.position.set(0, 0.0, 0); mesh.add(handle);
        mesh.position.y = -len;
      } else {
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 6), M.leaf);
        mesh.position.y = -len - 0.12;
      }
      mesh.traverse((o) => { o.castShadow = true; });
      pivot.add(mesh);
      this.pendulums.push({ pivot, len: len + 0.2, ax: 0, az: 0, vx: (R() - 0.5) * 0.2, vz: (R() - 0.5) * 0.2 });
    });
    // herbs drying above the window side
    for (let i = 0; i < 5; i++) {
      const pivot = new THREE.Group(); pivot.position.set(-4.2 + i * 0.35, 3.85, 2.2); body.add(pivot);
      const bunch = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 5), M.leaf); bunch.position.y = -0.3; bunch.castShadow = true; pivot.add(bunch);
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 3), M.linen); string.position.y = -0.06; pivot.add(string);
      this.pendulums.push({ pivot, len: 0.4, ax: 0, az: 0, vx: 0, vz: 0 });
    }
    box(body, M.beam, 2.0, 0.06, 0.06, -3.5, 3.86, 2.2);

    // ---------- pipes (InstancedMesh segments + elbows + pulsing bands)
    const runs = [
      [[2.8, 3.65, -4.75], [4.75, 3.65, -4.75], [4.75, 1.1, -4.75]],
      [[-4.75, 0.0, -4.75], [-4.75, 3.7, -4.75], [-4.75, 3.7, 2.7], [4.7, 3.7, 2.7], [4.7, 2.75, 2.7], [4.7, 2.75, 0.75], [10.75, 2.75, 0.75], [14.7, 2.75, 0.75], [14.7, 6.6, 0.75]],
      [[1.5, 4.0, -3.95], [1.5, 3.55, -3.95], [-1.2, 3.55, -3.95], [-1.2, 3.55, -4.75]],
      [[5.6, 0.2, -0.75], [5.6, 2.6, -0.75], [10.6, 2.6, -0.75]],
    ];
    const segs = [], elbows = [], bands = [];
    let sTotal = 0;
    for (const run of runs) {
      let s = 0;
      for (let i = 0; i < run.length - 1; i++) {
        const a = new THREE.Vector3(...run[i]), b = new THREE.Vector3(...run[i + 1]);
        const len = a.distanceTo(b); segs.push([a, b]);
        for (let d = 0.3; d < len - 0.15; d += 0.7) bands.push({ p: a.clone().lerp(b, d / len), dir: b.clone().sub(a).normalize(), s: s + d });
        s += len;
        elbows.push(b);
      }
      elbows.push(new THREE.Vector3(...run[0]));
      sTotal = Math.max(sTotal, s);
    }
    const Y = new THREE.Vector3(0, 1, 0); const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion();
    const segMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 10), M.pipe, segs.length);
    segs.forEach(([a, b], i) => {
      const d = b.clone().sub(a); const len = d.length(); q.setFromUnitVectors(Y, d.normalize());
      m4.compose(a.clone().lerp(b, 0.5), q, new THREE.Vector3(1, len, 1)); segMesh.setMatrixAt(i, m4);
    });
    segMesh.castShadow = true; body.add(segMesh);
    const elbowMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), M.pipeBand, elbows.length);
    elbows.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); elbowMesh.setMatrixAt(i, m4); });
    body.add(elbowMesh);
    const bandMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.022, 6, 14), M.pipeBand, bands.length);
    bandMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    body.add(bandMesh);
    this.bands = { mesh: bandMesh, list: bands.map((b) => ({ ...b, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.dir) })) };
    // a pair of valve wheels
    for (const [x, y, z, ry] of [[-4.6, 2.2, -4.75, Math.PI / 2], [10.0, 2.6, -0.62, 0]]) {
      const w = new THREE.Group(); w.position.set(x, y, z); w.rotation.y = ry; body.add(w);
      w.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 20), M.brass));
      for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.02), M.brass); sp.rotation.z = (k / 3) * Math.PI; w.add(sp); }
    }

    // ---------- jars on shelves (instanced, tinted)
    const jarSpots = [];
    for (const sh of anchors.shelves) {
      let x = sh.x0 + 0.08;
      while (x < sh.x1 - 0.08) { const r = 0.05 + R() * 0.05; const h = 0.12 + R() * 0.22; jarSpots.push({ x: x + r, y: sh.y, z: sh.z + (R() - 0.5) * 0.08, r, h }); x += r * 2 + 0.03 + R() * 0.05; }
    }
    const jarMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12), M.glassJar, jarSpots.length);
    const lidMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.05, 1.05, 1, 12), M.copper, jarSpots.length);
    const jarTints = [0x9fb89a, 0xc8a860, 0xa86a48, 0xd8d0b8, 0x7a8ab0, 0xb8c890];
    jarSpots.forEach((j, i) => {
      m4.compose(new THREE.Vector3(j.x, j.y + j.h / 2, j.z), q.identity(), new THREE.Vector3(j.r, j.h, j.r)); jarMesh.setMatrixAt(i, m4);
      jarMesh.setColorAt(i, new THREE.Color(jarTints[Math.floor(R() * jarTints.length)]));
      m4.compose(new THREE.Vector3(j.x, j.y + j.h + 0.012, j.z), q.identity(), new THREE.Vector3(j.r, 0.025, j.r)); lidMesh.setMatrixAt(i, m4);
    });
    body.add(jarMesh, lidMesh);

    // ---------- books (instanced leather spines)
    const books = [];
    const spineCols = [0x6e2420, 0x2e4a32, 0x2c3a5a, 0x7a5a2a, 0x4a2a3a, 0x8a6a3a, 0x3a2a1e, 0x5a6a3a];
    for (const sh of anchors.bookShelves) {
      let x = sh.x0;
      while (x < sh.x1 - 0.05) {
        if (R() < 0.08) { x += 0.15 + R() * 0.2; continue; }
        const w = 0.035 + R() * 0.05, h = 0.2 + R() * 0.22, d = 0.18 + R() * 0.1;
        const lean = R() < 0.1 ? (R() - 0.5) * 0.5 : 0;
        books.push({ p: new THREE.Vector3(x + w / 2, sh.y + h / 2, sh.z), s: new THREE.Vector3(w, h, d), rz: lean, c: spineCols[Math.floor(R() * spineCols.length)] });
        x += w + 0.004 + (lean ? 0.05 : 0);
      }
    }
    const t = anchors.tableTop;
    for (let i = 0; i < 4; i++) books.push({ p: new THREE.Vector3(t.x + 0.7, t.y + 0.03 + i * 0.055, t.z - 0.3), s: new THREE.Vector3(0.32 - i * 0.02, 0.05, 0.24), ry: i * 0.2, c: spineCols[i + 1] });
    for (let i = 0; i < 3; i++) books.push({ p: new THREE.Vector3(7.6, 4.41 + i * 0.05, -4.4), s: new THREE.Vector3(0.28, 0.045, 0.2), ry: -i * 0.3, c: spineCols[i + 3] });
    const bookMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.book, books.length);
    books.forEach((b, i) => {
      m4.compose(b.p, q.setFromEuler(new THREE.Euler(0, b.ry || 0, b.rz || 0)), b.s); bookMesh.setMatrixAt(i, m4);
      bookMesh.setColorAt(i, new THREE.Color(b.c));
    });
    bookMesh.castShadow = true; bookMesh.receiveShadow = true; body.add(bookMesh);

    // ---------- table clutter: teacup, open sketchbook, spectacles, plant
    const cup = new THREE.Mesh(potGeo(0.045, 0.06, 1.25), M.porcelain); cup.position.set(t.x - 0.35, t.y, t.z + 0.25); body.add(cup);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.048, 16), new THREE.MeshStandardMaterial({ color: 0x4a2410, roughness: 0.1 }));
    tea.rotation.x = -Math.PI / 2; tea.position.set(t.x - 0.35, t.y + 0.05, t.z + 0.25); body.add(tea); this.tea = tea;
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.012, 20), M.porcelain); saucer.position.set(t.x - 0.35, t.y + 0.006, t.z + 0.25); body.add(saucer);
    for (const s of [-1, 1]) {
      const pg = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.4), M.paper);
      pg.rotation.set(-Math.PI / 2, 0, s * 0.08); pg.position.set(t.x + 0.05 + s * 0.15, t.y + 0.012, t.z + 0.15); pg.rotation.order = 'YXZ'; pg.rotation.y = 0.15; body.add(pg);
    }
    for (const s of [-1, 1]) { const lens = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 6, 16), M.brass); lens.rotation.x = -Math.PI / 2; lens.position.set(t.x - 0.05 + s * 0.035, t.y + 0.006, t.z - 0.18); body.add(lens); }
    const plant = new THREE.Group(); plant.position.set(t.x + 0.85, t.y, t.z + 0.35); body.add(plant);
    plant.add(Object.assign(new THREE.Mesh(potGeo(0.1, 0.16), new THREE.MeshStandardMaterial({ color: 0x3a5a8a, roughness: 0.4 })), {}));
    for (let i = 0; i < 16; i++) {
      const a = R() * Math.PI * 2, h = 0.14 + R() * 0.22;
      const stem = new THREE.Group(); stem.position.y = 0.14; stem.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); plant.add(stem);
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), M.leaf); lf.scale.set(1, 0.35, 2); lf.position.y = h; lf.castShadow = true; stem.add(lf);
    }
    // kettle on the stovetop
    const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.7), M.iron); kettle.position.set(3.8, 1.18, -4.62); kettle.scale.y = 0.85; body.add(kettle);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.22, 8), M.iron); spout.rotation.z = -0.9; spout.position.set(3.98, 1.24, -4.62); body.add(spout);
    this.kettleSpout = new THREE.Vector3(4.08, 1.32, -4.62);
    for (const [x, r, c] of [[4.4, 0.14, M.copper], [3.25, 0.12, M.iron]]) { const p = new THREE.Mesh(potGeo(r, 0.16), c); p.position.set(x, 0.98, -4.6); p.castShadow = true; body.add(p); }
    // mantel clutter
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(potGeo(0.05 + R() * 0.04, 0.1 + R() * 0.15), i % 2 ? M.copper : M.brass); p.position.set(0.1 + i * 0.55, 2.64, -3.95); body.add(p); }

    // ---------- Era Dial: three counter-rotating brass rings on the chimney breast
    const dial = new THREE.Group(); dial.position.copy(anchors.eraDial); body.add(dial);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.52, 40), new THREE.MeshStandardMaterial({ color: 0x1e2a3a, roughness: 0.5, metalness: 0.3, emissive: 0x3a5aa0, emissiveIntensity: 0.15 }));
    dial.add(face); this.dialFace = face;
    this.dialRings = [0.5, 0.38, 0.26].map((r, i) => {
      const g = new THREE.Group(); g.position.z = 0.02 + i * 0.015; dial.add(g);
      g.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 48), M.brass));
      for (let k = 0; k < 5; k++) { const tick = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.02), M.brass); const a = (k / 5) * Math.PI * 2; tick.position.set(Math.cos(a) * (r - 0.05), Math.sin(a) * (r - 0.05), 0); tick.rotation.z = a + Math.PI / 2; g.add(tick); }
      return g;
    });
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.02), M.brass); hand.geometry.translate(0, 0.19, 0); hand.position.z = 0.08; dial.add(hand); this.dialHand = hand;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), M.brass); hub.position.z = 0.08; dial.add(hub);
    this.dialSpin = 0; this.dialTarget = 0; this.dialGlow = 0;

    // ---------- wall clock (east wall of the kitchen) with live hands
    const clock = new THREE.Group(); clock.position.set(4.95, 2.9, -2.6); clock.rotation.y = -Math.PI / 2; body.add(clock);
    clock.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 32).rotateX(Math.PI / 2), M.beam));
    const cf = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), M.paper); cf.position.z = 0.035; clock.add(cf);
    this.clockHands = [0.17, 0.12].map((l, i) => { const h = new THREE.Mesh(new THREE.BoxGeometry(0.012 + i * 0.006, l, 0.005), M.soot); h.geometry.translate(0, l / 2, 0); h.position.z = 0.04 + i * 0.003; clock.add(h); return h; });
    const pend = new THREE.Group(); pend.position.set(0, -0.3, 0.02); clock.add(pend); this.clockPend = pend;
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.4, 0.01), M.brass); rod.position.y = -0.2; pend.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 16).rotateX(Math.PI / 2), M.brass); bob.position.y = -0.42; pend.add(bob);

    // ---------- lanterns at the two fill-light positions
    for (const p of [[-1.2, 3.3, 0.2], [11.6, 5.8, -2.0]]) {
      const l = new THREE.Group(); l.position.set(...p); body.add(l);
      l.add(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), M.glow));
      for (let k = 0; k < 4; k++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.3, 0.015), M.iron); const a = k / 4 * Math.PI * 2; bar.position.set(Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12); l.add(bar); }
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 8), M.iron); cap.position.y = 0.2; l.add(cap);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), M.iron); ch.position.y = 0.55; l.add(ch);
    }

    // ---------- dust motes drifting through the sunbeam
    this.dust = new Particles(body, { count: 220, blending: THREE.AdditiveBlending, tint: 0xfff0d0, drag: 0.4 });
    for (let i = 0; i < 220; i++) this.spawnMote(Math.random() * 10);
  }

  spawnMote(age = 0) {
    const x = -4.8 + Math.random() * 9.6, y = 0.3 + Math.random() * 3.6, z = -4.5 + Math.random() * 7;
    this.dust.emit(x, y, z, (Math.random() - 0.5) * 0.05, (Math.random() - 0.4) * 0.03, (Math.random() - 0.5) * 0.05,
      { life: 8 + Math.random() * 8, size: 0.008 + Math.random() * 0.01, alpha: 0.35 + Math.random() * 0.4 });
    this.dust.age[(this.dust.cursor + this.dust.n - 1) % this.dust.n] = age;
  }

  footfall() {
    this.pulseClock = 0;
    for (const p of this.pendulums) { p.vx += (Math.random() - 0.5) * 0.5; p.vz += (Math.random() - 0.5) * 0.5; }
  }

  spinDial() { this.dialTarget += Math.PI * 2 / 5; this.dialGlow = 1; }

  update(dt, t, camera, renderer, timeShift) {
    const g = this.rig.gravityInBody(this._g);
    // Pendulums: each swings toward "down" as the body tilts, with gentle damping.
    for (const p of this.pendulums) {
      const restZ = Math.atan2(g.x, -g.y), restX = Math.atan2(-g.z, -g.y);
      const w2 = 9.8 / p.len;
      p.vz += (-w2 * Math.sin(p.az - restZ) - 0.6 * p.vz) * dt;
      p.vx += (-w2 * Math.sin(p.ax - restX) - 0.6 * p.vx) * dt;
      p.az += p.vz * dt; p.ax += p.vx * dt;
      p.pivot.rotation.set(p.ax, 0, p.az);
    }
    // Pipe bands: a pressure wave races out along each run after every footfall.
    this.pulseClock += dt;
    const front = this.pulseClock * 7;
    const m4 = new THREE.Matrix4(), sc = new THREE.Vector3();
    this.bands.list.forEach((b, i) => {
      const w = Math.exp(-((b.s - front) ** 2) / 0.6) * Math.exp(-this.pulseClock * 0.6);
      sc.setScalar(1 + w * 0.45); m4.compose(b.p, b.q, sc); this.bands.mesh.setMatrixAt(i, m4);
    });
    this.bands.mesh.instanceMatrix.needsUpdate = true;
    this.M.pipeBand.emissive.setRGB(0.5, 0.22, 0.05).multiplyScalar(this.rig.pulse * 0.6 + timeShift * 0.8);
    // Tea sloshes level with gravity.
    this.tea.rotation.set(-Math.PI / 2 + Math.atan2(g.z, -g.y), 0, -Math.atan2(g.x, -g.y));
    // Era Dial
    const k = 1 - Math.exp(-dt * 2.5);
    this.dialSpin += (this.dialTarget - this.dialSpin) * k;
    this.dialRings[0].rotation.z = this.dialSpin + t * 0.05 + timeShift * t * 2;
    this.dialRings[1].rotation.z = -this.dialSpin * 1.6 - t * 0.08 - timeShift * t * 3;
    this.dialRings[2].rotation.z = this.dialSpin * 2.4 + t * 0.13 + timeShift * t * 5;
    this.dialHand.rotation.z = -this.dialSpin;
    this.dialGlow = Math.max(timeShift, this.dialGlow - dt * 0.4);
    this.dialFace.material.emissiveIntensity = 0.15 + this.dialGlow * 2.2;
    // Clock: real time
    const now = new Date(); const hr = (now.getHours() % 12) + now.getMinutes() / 60; const mn = now.getMinutes() + now.getSeconds() / 60;
    this.clockHands[0].rotation.z = -mn / 60 * Math.PI * 2; this.clockHands[1].rotation.z = -hr / 12 * Math.PI * 2;
    this.clockPend.rotation.z = Math.sin(t * Math.PI) * 0.18;
    // Dust
    for (let i = 0; i < this.dust.n; i++) if (this.dust.age[i] >= this.dust.life[i]) { this.dust.cursor = i; this.spawnMote(); }
    this.dust.update(dt, camera, renderer);
  }
}

function box(parent, mat, w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m;
}
