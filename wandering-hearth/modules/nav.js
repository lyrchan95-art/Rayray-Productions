// 3. Navigation: walkable space is a union of axis-aligned boxes in the body frame.
// A box has a floor height; ramps interpolate the floor along one axis (stairs).
// Boxes are already inset by the player's radius, so clamping the player's centre to
// the union keeps the capsule off the walls.
import { PLAYER } from './config.js';

export class NavMesh {
  constructor() { this.boxes = []; this.blockers = []; }

  /** Furniture footprint the player can't walk through (inflated by the capsule radius). */
  block(x0, z0, x1, z1, yMin = -1, yMax = 99) {
    const r = PLAYER.radius;
    this.blockers.push({ x0: x0 - r, z0: z0 - r, x1: x1 + r, z1: z1 + r, yMin, yMax });
    return this;
  }

  /** Flat floor. */
  add(name, x0, z0, x1, z1, y) {
    this.boxes.push({ name, x0, z0, x1, z1, y0: y, y1: y, axis: null });
    return this;
  }

  /** Ramp: floor goes from yA at the axis' min edge to yB at its max edge. */
  ramp(name, x0, z0, x1, z1, axis, yA, yB) {
    this.boxes.push({ name, x0, z0, x1, z1, y0: yA, y1: yB, axis });
    return this;
  }

  floorAt(b, x, z) {
    if (!b.axis) return b.y0;
    const t = b.axis === 'x' ? (x - b.x0) / (b.x1 - b.x0) : (z - b.z0) / (b.z1 - b.z0);
    return b.y0 + (b.y1 - b.y0) * Math.min(1, Math.max(0, t));
  }

  /** Floor under (x,z) reachable from a body standing at height y, or null. */
  sample(x, z, y) {
    for (const k of this.blockers) {
      if (x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y >= k.yMin && y <= k.yMax) return null;
    }
    let best = null, bestErr = Infinity;
    for (const b of this.boxes) {
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
      const f = this.floorAt(b, x, z);
      const err = Math.abs(f - y);
      if (err <= PLAYER.step && err < bestErr) { best = { floor: f, box: b }; bestErr = err; }
    }
    return best;
  }

  /**
   * Move from (x,z) by (dx,dz) at standing height y.
   * Tries the full move, then each axis alone (wall sliding), else stays put.
   */
  move(x, z, dx, dz, y) {
    const tries = [[x + dx, z + dz], [x + dx, z], [x, z + dz]];
    for (const [nx, nz] of tries) {
      const s = this.sample(nx, nz, y);
      if (s) return { x: nx, z: nz, floor: s.floor, box: s.box };
    }
    const s = this.sample(x, z, y);
    return { x, z, floor: s ? s.floor : y, box: s ? s.box : null };
  }
}
