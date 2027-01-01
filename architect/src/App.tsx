import { lazy, Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import { Engine } from './game/Engine'
import { useGame } from './game/store'
import { Interface } from './ui/Interface'
const Tuning = import.meta.env.DEV ? lazy(() => import('./ui/Tuning')) : null

export function App() {
  const q = useGame(s => s.quality), cap = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1.25 : q === 'medium' ? 1.5 : 2), [dpr, setDpr] = useState(cap)
  return <>
    <Canvas shadows="percentage" flat dpr={dpr} gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }} camera={{ fov: 52, near: 0.15, far: 720, position: [0, 3, 62] }}>
      {/* resolution gives way before frame rate does */}
      <PerformanceMonitor onDecline={() => setDpr(d => Math.max(0.75, d - 0.25))} onIncline={() => setDpr(d => Math.min(cap, d + 0.25))} flipflops={4} />
      <Suspense fallback={null}><Physics paused gravity={[0, -9.81, 0]}><Engine /></Physics></Suspense>
    </Canvas>
    <Interface />
    {Tuning && <Suspense fallback={null}><Tuning /></Suspense>}
  </>
}
