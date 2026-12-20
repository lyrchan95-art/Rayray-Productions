// 1. Scene bootstrap: renderer, camera, fog, resize handling, pixel-ratio cap, colour management.
import * as THREE from 'three';
import { RENDER } from './config.js';

export function createRenderer(container = document.body) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) console.warn('WebGL2 not available; visuals may degrade.');
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xbcc8d0, 0.0011);
  scene.background = new THREE.Color(0x9fb4c6);

  const camera = new THREE.PerspectiveCamera(RENDER.fov, 1, RENDER.near, RENDER.far);

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // Pixel-ratio cap: never render more than RENDER.maxPixels, whatever the display density.
    const budget = Math.sqrt(RENDER.maxPixels / (w * h));
    const pr = Math.min(window.devicePixelRatio || 1, RENDER.maxPixelRatio, budget);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  return { renderer, scene, camera, resize };
}
