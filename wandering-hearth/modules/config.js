// Shared tuning constants. Every module reads from here so the parts stay in step.
//
// Coordinate frames
//   world : scene space. The castle stays parked over the origin; the landscape scrolls
//           past at GAIT.speed along +Z, so the castle "walks" toward -Z.
//   body  : the castle interior frame (castleRig.body). Floor of the kitchen is y = 0.
//           Every interior mesh, nav box and prop lives in this frame, so the whole home
//           heaves and tilts together when the gait system moves the rig.

export const RENDER = {
  maxPixels: 5.2e6,          // cap the render target at 5.2 megapixels
  maxPixelRatio: 2,
  fov: 72,
  near: 0.05,
  far: 4200,
  shadowMapSize: 2048,
};

export const PLAYER = {
  height: 1.7,               // capsule height
  eye: 1.6,
  radius: 0.28,              // nav boxes are already inset by this
  walk: 2.6,
  sprint: 4.6,
  accel: 14,
  gravity: 18,
  jump: 4.6,
  step: 0.55,                // biggest floor change you can step across
  headStabilize: 0.35,       // 0 = head rides the tilt fully, 1 = horizon held level
  spawn: { x: 0.6, z: 1.6, yaw: 0.32 },
};

export const GAIT = {
  period: 4.2,               // seconds per full four-leg cycle
  duty: 0.75,                // fraction of the cycle each foot spends on the ground
  stride: 6.4,               // metres each foot travels per step
  // Speed follows from the stride so planted feet never slide:
  get speed() { return this.stride / (this.duty * this.period); },
  bodyHeight: 13.0,          // kitchen floor height above the ground
  liftHeight: 2.2,
  // Order of the legs in the cycle (lateral-sequence walk: LB, LF, RB, RF).
  phaseOffsets: { LB: 0.0, LF: 0.25, RB: 0.5, RF: 0.75 },
  pitchGain: 0.032,          // radians the body sinks toward an unsupported corner
  rollGain: 0.028,
  heaveSag: 0.16,
  impact: 0.55,              // downward kick on each footfall
  spring: 26,                // spring-damper that makes the house settle and jiggle
  damping: 6.5,
};

// Body-frame centre of the house. castleRig.tilt pivots here.
export const BODY_CENTER = { x: 5, z: -0.5 };

export const LEGS = {
  thigh: 9.0,
  shin: 13.0,
  // Hip sockets in body frame, feet rest positions in world frame (x splay).
  hips: {
    LF: { x: -6.8, y: -1.2, z: -5.0 },
    RF: { x: 16.8, y: -1.2, z: -5.0 },
    LB: { x: -6.8, y: -1.2, z: 4.0 },
    RB: { x: 16.8, y: -1.2, z: 4.0 },
  },
  // Feet land well outside the hips, so the knees arch up beside the windows like a strider's.
  footSplay: 6.0,
};

export const WORLD = {
  chunkLength: 260,
  chunkCount: 6,
  chunkWidth: 2400,
  pathHalfWidth: 70,         // flattened valley floor the castle walks along
};
