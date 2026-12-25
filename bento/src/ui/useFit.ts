import { useLayoutEffect, useRef, useState } from 'react'
/** Largest width that fits the parent at a given aspect ratio. */
export function useFit(aspect: number) {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current!, fit = () => set(Math.floor(Math.min(el.clientWidth, el.clientHeight * aspect)))
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect()
  }, [aspect])
  return [ref, w] as const
}
