import { useEffect, useRef, useState } from 'react'
import { canUseWebGL, prefersReducedMotion } from '../../lib/env'
import { ClapperSvg } from '../guide/ClapperSvg'

/** Five coloured mascots idling on the home stage. One canvas, one WebGL context. */
export function MascotParade() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(() => !canUseWebGL())

  useEffect(() => {
    if (fallback || !ref.current) return
    let destroy: (() => void) | undefined
    let cancelled = false
    const canvas = ref.current
    Promise.all([import('../../three/parade'), import('../../three/character')])
      .then(([{ createParade }, { VARIANTS }]) => {
        if (cancelled) return
        const p = createParade(canvas, [VARIANTS.blue, VARIANTS.sun, VARIANTS.mono, VARIANTS.red, VARIANTS.green], {
          reduced: prefersReducedMotion(),
        })
        destroy = p.destroy
      })
      .catch(() => !cancelled && setFallback(true))
    return () => {
      cancelled = true
      destroy?.()
    }
  }, [fallback])

  if (fallback) {
    return (
      <div className="flex h-full items-end justify-center gap-2 pb-4" aria-hidden="true">
        {[
          ['#1D4ED8', '#F2F2F2'],
          ['#151515', '#F5B700'],
          ['#151515', '#F2F2F2'],
          ['#C1121F', '#151515'],
          ['#15803D', '#151515'],
        ].map(([body, shoe], i) => (
          <ClapperSvg key={i} body={body} shoe={shoe} className={i === 0 || i === 4 ? 'hidden size-36 sm:block' : 'size-28 sm:size-36'} />
        ))}
      </div>
    )
  }
  return <canvas ref={ref} className="block size-full touch-pan-y" aria-hidden="true" />
}
