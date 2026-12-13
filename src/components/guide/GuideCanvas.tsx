import { useEffect, useRef, useState } from 'react'
import type { Mood } from '../../three/character'
import type { GuideHandle } from '../../three/guide'
import { canUseWebGL, prefersReducedMotion } from '../../lib/env'
import { ClapperSvg } from './ClapperSvg'

/** The 3D guide. three.js loads only when the guide is first shown. */
export function GuideCanvas({ size, mood, revealed = false }: { size: number; mood: Mood; revealed?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const handle = useRef<GuideHandle | null>(null)
  const moodRef = useRef(mood)
  moodRef.current = mood
  const revealedRef = useRef(revealed)
  revealedRef.current = revealed
  const [fallback, setFallback] = useState(() => !canUseWebGL())

  useEffect(() => {
    if (fallback || !canvasRef.current) return
    let cancelled = false
    const canvas = canvasRef.current
    import('../../three/guide')
      .then(({ createGuide }) => createGuide(canvas, { size, reduced: prefersReducedMotion() }))
      .then((h) => {
        if (cancelled) return h.destroy()
        handle.current = h
        h.setMood(moodRef.current)
        if (revealedRef.current) h.finishReveal()
      })
      .catch((err) => {
        console.warn('Guide 3D unavailable, using the 2D mascot:', err)
        if (!cancelled) setFallback(true)
      })
    return () => {
      cancelled = true
      handle.current?.destroy()
      handle.current = null
    }
  }, [fallback, size])

  useEffect(() => {
    handle.current?.setMood(mood)
  }, [mood])

  useEffect(() => {
    if (revealed) handle.current?.finishReveal()
  }, [revealed])

  if (fallback) return <ClapperSvg className="size-full" />
  return <canvas ref={canvasRef} width={size} height={size} style={{ width: size, height: size }} className="block" aria-hidden="true" />
}
