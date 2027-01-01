import { Leva, useControls } from 'leva'
import { useEffect } from 'react'
import { sim } from '../game/sim'
import { U } from '../world/materials'
/** Development only: App never imports this in a production build. */
export default function Tuning() {
  const c = useControls('tuning', { instability: { value: 0, min: 0, max: 99 }, suspicion: { value: 0, min: 0, max: 100 }, reveal: { value: -1, min: -1, max: 400 } }, { collapsed: true })
  useEffect(() => { if (c.instability) sim.instability = c.instability; if (c.suspicion) sim.suspicion = c.suspicion; if (c.reveal >= 0) U.uReveal.value = c.reveal }, [c.instability, c.suspicion, c.reveal])
  return <Leva collapsed hidden={!new URLSearchParams(location.search).has('tune')} />
}
