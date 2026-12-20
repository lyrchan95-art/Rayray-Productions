// The Wandering Hearth: entry point. Wires the modules together in the order of the
// master architecture and runs the frame loop.
import * as THREE from 'three';
import { createRenderer } from './modules/renderer.js';
import { loadManifest } from './modules/textures.js';
import { createMaterials } from './modules/materials.js';
import { CastleRig } from './modules/gait.js';
import { buildInterior } from './modules/interior.js';
import { Player } from './modules/player.js';
import { Hearth } from './modules/hearth.js';
import { Legs } from './modules/legs.js';
import { Exterior } from './modules/exterior.js';
import { Atmosphere } from './modules/atmosphere.js';
import { Props } from './modules/props.js';
import { Particles, softSprite } from './modules/particles.js';
import { Audio } from './modules/audio.js';
import { GAIT } from './modules/config.js';
import { bakeStatic } from './modules/bake.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);

async function boot() {
  // 1. scene bootstrap
  const { renderer, scene, camera } = createRenderer();
  await loadManifest();
  const M = createMaterials(renderer);

  // 4. gait rig first: everything inside the house parents to rig.body
  const rig = new CastleRig(scene);
  // 5. interior shell + nav
  const { nav, anchors, interactables } = buildInterior(rig.body, M);
  const baked = bakeStatic(rig.body);           // static batching of the shell
  // 2-3. player on the nav union
  const player = new Player(camera, rig, nav, renderer.domElement);
  // 6. Wick in the hearth
  const hearth = new Hearth(rig.body, anchors, M);
  // 7. legs
  const legs = new Legs(scene, rig, M);
  // 8. exterior + lights/eras
  const exterior = new Exterior(scene, M, rig);
  const atmosphere = new Atmosphere(scene, renderer, rig, exterior);
  // 9. props
  const props = new Props(rig.body, anchors, M, rig);
  // 10. audio
  const audio = new Audio();

  // Steam: world-space puffs from the flues, carried backward by the air the house walks through.
  const steam = new Particles(scene, { count: 900, map: softSprite('puff'), tint: 0xffffff, drag: 0.55,
    gravity: [0, 0.35, 0], texPath: 'vfx/steam_albedo.png', renderOrder: 2 });
  const kettleSteam = new Particles(rig.body, { count: 60, map: softSprite('puff'), tint: 0xffffff, drag: 1.5, gravity: [0, 0.25, 0] });
  const tmpV = new THREE.Vector3();
  const flueWorld = () => anchors.chimneyTops.map((p) => rig.body.localToWorld(tmpV.copy(p)).clone());
  function puff(p, strength = 1, size = 1.4) {
    steam.emit(p.x + (Math.random() - 0.5) * 0.3, p.y, p.z + (Math.random() - 0.5) * 0.3,
      (Math.random() - 0.5) * 0.6, (2.2 + Math.random() * 2) * strength, (Math.random() - 0.5) * 0.6,
      { life: 4 + Math.random() * 3, size: size * (0.7 + Math.random() * 0.6), endSize: size * (4 + Math.random() * 3), alpha: 0.55, spin: 0.6 });
  }

  // Gait events → steam, sound, life
  rig.on('footfall', (L) => {
    audio.thud(1); audio.hiss(0.8, 0.05);
    if (Math.random() < 0.45) audio.creak(1);
    props.footfall();
    if (L.front) hearth.footfall();
    const tops = flueWorld();
    for (const p of tops) for (let i = 0; i < 4; i++) puff(p, 1.4, 1.6);
    // piston vents at the knee
    const k = legs.legs[L.name].kneeWorld;
    for (let i = 0; i < 6; i++) steam.emit(k.x, k.y, k.z, L.side * (1 + Math.random() * 2), 1 + Math.random(), (Math.random() - 0.5) * 2,
      { life: 2 + Math.random(), size: 0.8, endSize: 3.5, alpha: 0.45, spin: 1 });
  });

  // Interactables: the Era Dial and Wick himself
  const hearthHit = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  hearthHit.position.copy(anchors.hearth).add(new THREE.Vector3(0, 0.1, 0.55)); rig.body.add(hearthHit);
  hearthHit.userData.interact = { label: 'E — offer Wick a log', id: 'wick' };
  interactables.push(hearthHit);
  const ray = new THREE.Raycaster(); ray.far = 3.2;
  let focus = null;

  const hud = $('hud'), eraBox = $('era');
  function showEra(e) {
    eraBox.querySelector('.name').textContent = e.name; eraBox.querySelector('.year').textContent = e.year;
    eraBox.classList.add('show'); clearTimeout(showEra.t); showEra.t = setTimeout(() => eraBox.classList.remove('show'), 4800);
  }
  atmosphere.onTransition = () => { audio.eraWhoosh(); props.spinDial(); };
  atmosphere.onEraShown = showEra;

  function interact() {
    if (!focus) return;
    const id = focus.userData.interact.id;
    if (id === 'eraDial') atmosphere.advance();
    if (id === 'wick') { for (let i = 0; i < 40; i++) hearth.spark(3); hearth.startle = 1.6; audio.hiss(0.6); }
  }

  // Pointer lock overlay
  const overlay = $('overlay');
  $('loading').textContent = '';
  overlay.addEventListener('click', () => { audio.start(); player.controls.lock(); });
  player.controls.addEventListener('lock', () => { overlay.classList.add('hidden'); if (!showEra.done) { showEra.done = true; showEra(atmosphere.era); } });
  player.controls.addEventListener('unlock', () => overlay.classList.remove('hidden'));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyM') audio.toggleMute();
    if (e.code === 'KeyF') { const s = $('stats'); s.style.display = s.style.display === 'block' ? 'none' : 'block'; }
  });

  // Debug / test hook (used by automated screenshots; harmless in play)
  window.__hearth = { baked, renderer, scene, camera, rig, player, atmosphere, exterior, props, hearth, legs, nav };
  if (params.has('autoplay')) { overlay.classList.add('hidden'); }

  // ---------------------------------------------------------------- loop
  const timer = new THREE.Timer();
  let t = 0, fpsAcc = 0, fpsN = 0, emitAcc = 0;
  const camLocal = new THREE.Vector3();
  const center = new THREE.Vector2(0, 0);

  function frame() {
    timer.update(); const dt = Math.min(timer.getDelta(), 0.05);
    t += dt;
    rig.update(dt);
    player.update(dt);
    legs.update();
    atmosphere.update(dt);
    exterior.update(dt, t, camera, renderer);

    camera.getWorldPosition(camLocal); rig.body.worldToLocal(camLocal);
    hearth.update(dt, t, camLocal, camera, renderer);
    props.update(dt, t, camera, renderer, atmosphere.mistAmt || 0);

    // continuous flue smoke + kettle steam
    steam.opts.wind.set(0, 0.6, GAIT.speed * rig.speedScale);
    emitAcc += dt;
    while (emitAcc > 0.07) {
      emitAcc -= 0.07;
      const tops = flueWorld(); puff(tops[Math.floor(Math.random() * tops.length)], 0.8, 1.1);
      const k = props.kettleSpout; kettleSteam.emit(k.x, k.y, k.z, 0.15, 0.2, 0, { life: 1.6, size: 0.06, endSize: 0.35, alpha: 0.25, spin: 1 });
    }
    steam.update(dt, camera, renderer);
    kettleSteam.update(dt, camera, renderer);

    // look-at interaction
    ray.setFromCamera(center, camera);
    const hit = player.locked || params.has('autoplay') ? ray.intersectObjects(interactables, false)[0] : null;
    focus = hit ? hit.object : null;
    hud.textContent = focus ? focus.userData.interact.label : '';
    hud.classList.toggle('show', !!focus && !atmosphere.busy);

    // audio
    if (rig.angularSpeed > 0.06 && Math.random() < dt * 0.6) audio.creak(0.6);
    audio.update(THREE.MathUtils.smoothstep(7, 1.5, camLocal.distanceTo(anchors.hearth)));

    renderer.render(scene, camera);

    fpsAcc += dt; fpsN++;
    if (fpsAcc > 0.5) {
      $('stats').textContent = `${Math.round(fpsN / fpsAcc)} fps · ${renderer.info.render.calls} draws · ${(renderer.info.render.triangles / 1000).toFixed(0)}k tris · ${player.room}`;
      fpsAcc = 0; fpsN = 0;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot().catch((e) => { console.error(e); const l = $('loading'); if (l) l.textContent = 'Failed to start: ' + e.message; });
