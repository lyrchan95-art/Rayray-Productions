import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import { Bloom, DepthOfField, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { City } from '../world/city'
import { U } from '../world/materials'
import { Drift } from '../world/drift'
import { bindInput, input } from './input'
import { director } from './director'
import { sim } from './sim'
import { useGame } from './store'

export function Engine() {
  const { scene, gl, camera } = useThree(), { world, rapier } = useRapier(), ready = useRef(false), beat = useRef(0), quality = useGame(s => s.quality), drift = useRef<Drift | null>(null)
  useEffect(() => {
    let off = () => {}
    const city = new City(), low = quality === 'low', set = useGame.getState().set
    ;(async () => {
      await city.load(quality, gl.capabilities.getMaxAnisotropy(), (p, what) => set({ progress: p, line: what }))
      Object.assign(sim, { city, world, R: rapier }); scene.add(city.root); scene.fog = new THREE.FogExp2(0xd9ccb4, 0.002)
      const sun = new THREE.DirectionalLight(0xffe3b8, 4.6), R = 66, hemi = new THREE.HemisphereLight(0xbfd6f2, 0x8a7656, 0.75); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1536 : quality === 'medium' ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 300 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target, hemi)
      director.scene = scene; director.sun = sun; director.hemi = hemi; director.cam = camera as THREE.PerspectiveCamera; director.init(low); city.pieces.mirrors.init(low ? 512 : 1024, low ? 2 : quality === 'medium' ? 3 : 4)
      // reflections: the real sky, with limestone at the horizon
      const env = new THREE.Scene(), sk = city.sky.clone(); env.add(sk); U.uReveal.value = 900; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(2, 15, 120), new THREE.MeshBasicMaterial({ color: s > 0 ? 0xd8b98a : 0x6f6250 })); m.position.set(s * 20, 5, 0); env.add(m) } const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3b3833 })); fl.position.y = -3; env.add(fl)
      const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(env, 0.01, 0.1, 400).texture; pm.dispose()
      drift.current = new Drift(low ? 160 : 420); city.near.add(drift.current.mesh); off = bindInput(gl.domElement); ready.current = true; set({ line: null }); director.toTitle()
      ;(window as any).__ARCHITECT__ = { sim, game: useGame, input, director, U, gl, advance: (s: number, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) director.tick(dt) } }
    })().catch(e => { console.error(e); set({ line: `The press jammed: ${e.message}` }) })
    return () => off()
  }, [])
  useFrame((_, dt) => {
    if (!ready.current) return; if (!(window as any).__HOLD__) director.tick(dt)
    drift.current?.update(sim.instability, sim.collapse); const s = useGame.getState(); const every = s.folded || quality === 'high' ? 1 : quality === 'medium' ? 2 : 3; gl.shadowMap.autoUpdate = s.phase !== 'architect' && s.phase !== 'report' && ++beat.current % every === 0 // the sun holds still, so shadows can skip frames
    sim.city.pieces.mirrors.render(gl, scene, camera as THREE.PerspectiveCamera, s.place === 'city' && (s.phase === 'street' || s.phase === 'collapse'), sim.city.mirrorLod)
  })
  return <Post />
}
function Post() {
  const q = useGame(s => s.quality), paper = useGame(s => s.phase === 'architect' || s.phase === 'report'), cine = useGame(s => s.phase === 'title' || s.phase === 'margin'), [dof, setDof] = useState(false)
  useFrame(() => { const d = director.cine.w > 0.4 && useGame.getState().phase !== 'dive'; if (d !== dof) setDof(d) })
  const list = [] as React.JSX.Element[]
  if (q !== 'low' && !paper) list.push(<N8AO key="ao" aoRadius={1.6} distanceFalloff={1.2} intensity={2.4} halfRes quality={q === 'high' ? 'medium' : 'performance'} color="#1a1420" />)
  if (q === 'high' && (cine || dof)) list.push(<DepthOfField key="dof" worldFocusDistance={cine ? 24 : 45} worldFocusRange={cine ? 42 : 80} bokehScale={2.2} />)
  list.push(<Bloom key="b" intensity={0.28} luminanceThreshold={1.25} luminanceSmoothing={0.3} mipmapBlur />, <ToneMapping key="t" mode={ToneMappingMode.ACES_FILMIC} />, <Vignette key="v" offset={0.28} darkness={paper ? 0.12 : 0.38} />, <SMAA key="s" />)
  return <EffectComposer multisampling={0} enableNormalPass={false}>{list}</EffectComposer>
}
