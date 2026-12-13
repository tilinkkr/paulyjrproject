import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { GUIDE_STEPS, REQUIRED } from '../../lib/guideSteps'
import { prefersReducedMotion } from '../../lib/env'
import type { CallSheet } from '../../lib/types'
import type { Mood } from '../../three/character'
import { ArrowIcon, CheckIcon, CloseIcon } from '../icons'
import { cx } from '../ui'
import { GuideCanvas } from './GuideCanvas'

export type GuidePhase = 'hidden' | 'ask' | 'guiding' | 'bye'

interface GuideLayerProps {
  phase: GuidePhase
  step: number
  sheet: CallSheet
  onAnswer: (yes: boolean) => void
  onStep: (step: number) => void
  onClose: () => void
}

const SIZE = 240 // render size of the character canvas (css px); it's scaled with a transform
const GAP = 10 // Clappy stands this far above the bottom edge
const CLAPPY_S = 0.4 // Clappy's scale while guiding (about 96px)
const CLAPPY_TOP = SIZE * CLAPPY_S * 0.9 // how far his head reaches above the bottom

/**
 * The guide card docks at the bottom of the form column (desktop) or the screen (phones), so the
 * sheet keeps its full size. The current field must sit in the clear area above the card.
 */
function clearZone(cloud: HTMLElement | null, pane: HTMLElement | null) {
  const top = (pane ? pane.getBoundingClientRect().top : document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 12
  const clappyTop = window.innerHeight - GAP - CLAPPY_TOP
  const bottom = Math.min(cloud?.getBoundingClientRect().top ?? clappyTop, clappyTop) - 12
  return { top, bottom }
}

function useIsDesktop() {
  const q = '(min-width: 1024px)'
  const [desktop, setDesktop] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(q).matches)
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const m = window.matchMedia(q)
    const on = () => setDesktop(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return desktop
}

interface Layout {
  x: number
  y: number
  s: number
  bubble: { left: number; top: number; width: number } | null
  /** guiding: where Clappy's speech cloud sits (left edge, max width, distance from the bottom) */
  dock?: { left: number; width: number; bottom: number }
}

/**
 * Clappy, the guide. In "ask" it stands centre stage in a spotlight and asks if you want help.
 * In "guiding" it moves next to the field it's talking about (desktop) or sits on a bottom card
 * (phones), highlights that field, explains it in simple Malayalam, and claps when it's filled in.
 */
export function GuideLayer({ phase, step, sheet, onAnswer, onStep, onClose }: GuideLayerProps) {
  const desktop = useIsDesktop()
  const bubbleRef = useRef<HTMLDivElement>(null)
  const askYesRef = useRef<HTMLButtonElement>(null)
  const [layout, setLayout] = useState<Layout>({ x: 0, y: 0, s: 1, bubble: null })
  const [mood, setMood] = useState<Mood>('wave')
  const current = GUIDE_STEPS[Math.min(step, GUIDE_STEPS.length - 1)]
  const isLast = step >= GUIDE_STEPS.length - 1
  const stepDone = current.done?.(sheet) ?? false

  const target = useCallback(
    () => (current.target ? document.querySelector<HTMLElement>(`[data-guide="${current.target}"]`) : null),
    [current.target],
  )

  // ---- where the character and its bubble sit -------------------------------------------------
  const measure = useCallback(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const bubbleH = bubbleRef.current?.offsetHeight ?? 220
    if (phase === 'ask' || phase === 'hidden') {
      // one white card, centred on a dark curtain; Clappy is drawn in the card's top half
      const s = vh < 700 || vw < 640 ? 0.78 : 0.92
      const w = SIZE * s
      const width = Math.min(440, vw - 32)
      const cardH = bubbleRef.current?.offsetHeight ?? w + 260
      const top = Math.max(16, (vh - cardH) / 2)
      setLayout({ x: vw / 2 - w / 2, y: top + 8, s, bubble: { left: (vw - width) / 2, top, width } })
      return
    }
    // guiding: a small Clappy in the bottom-left corner of the form column (desktop) or screen
    // (phones) with a little speech cloud beside his head. The sheet keeps its full size.
    const pane = desktop ? document.getElementById('edit-pane') : null
    const pr = pane?.getBoundingClientRect()
    const w = SIZE * CLAPPY_S
    const left = pr ? pr.left + 4 : -6
    const right = pr && pane ? pr.left + pane.clientWidth : vw
    const cloudLeft = left + w * 0.74
    const cloudBottom = GAP + w * 0.38
    const width = Math.min(320, right - cloudLeft - 12)
    const used = Math.max(CLAPPY_TOP, cloudBottom - GAP + bubbleH)
    document.documentElement.style.setProperty('--guide-pad', `${used + GAP + 20}px`)
    setLayout({ x: left, y: vh - GAP - w, s: CLAPPY_S, bubble: null, dock: { left: cloudLeft, width, bottom: cloudBottom } })
  }, [phase, desktop])

  useEffect(() => () => {
    document.documentElement.style.removeProperty('--guide-pad')
  }, [])

  useLayoutEffect(() => {
    measure()
  }, [measure, step, stepDone])

  useEffect(() => {
    if (phase === 'hidden') return
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(measure)
    }
    window.addEventListener('resize', on)
    window.addEventListener('scroll', on, true)
    const ro = bubbleRef.current && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null
    if (ro && bubbleRef.current) ro.observe(bubbleRef.current)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', on)
      window.removeEventListener('scroll', on, true)
      ro?.disconnect()
    }
  }, [phase, measure])

  // ---- highlight + bring the current field into view ------------------------------------------
  // The field must sit in the clear area above the docked card (centred, or top-aligned if it's tall).
  // Desktop scrolls the form column, phones scroll the page.
  const bringIntoView = useCallback(
    (smooth: boolean) => {
      const el = target()
      if (!el) return
      const pane = desktop ? document.getElementById('edit-pane') : null
      const zone = clearZone(bubbleRef.current, pane)
      const r = el.getBoundingClientRect()
      const room = zone.bottom - zone.top
      const delta = r.height > room ? r.top - zone.top : r.top + r.height / 2 - (zone.top + room / 2)
      if (Math.abs(delta) > 4) (pane ?? window).scrollBy({ top: delta, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
    },
    [desktop, target],
  )

  useEffect(() => {
    if (phase !== 'guiding') return
    // let the studio open the right card / switch to edit first
    const id = window.setTimeout(() => {
      const el = target()
      if (!el) return
      el.setAttribute('data-guide-active', 'true')
      bringIntoView(true)
      // on desktop, put the cursor in the field; on phones, don't pop the keyboard up uninvited
      if (desktop) el.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true })
      if (el.matches('button')) el.focus({ preventScroll: true })
    }, 60)
    return () => {
      window.clearTimeout(id)
      document.querySelectorAll('[data-guide-active]').forEach((n) => n.removeAttribute('data-guide-active'))
    }
  }, [phase, step, desktop, target, bringIntoView])

  // keep it clear when the window or the card changes size (not on scroll: the user may scroll away)
  useEffect(() => {
    if (phase !== 'guiding') return
    let t = 0
    const on = () => {
      window.clearTimeout(t)
      t = window.setTimeout(() => bringIntoView(false), 120)
    }
    window.addEventListener('resize', on)
    const ro = bubbleRef.current && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(on) : null
    if (ro && bubbleRef.current) ro.observe(bubbleRef.current)
    return () => {
      window.clearTimeout(t)
      window.removeEventListener('resize', on)
      ro?.disconnect()
    }
  }, [phase, bringIntoView])

  // ---- what the character does ----------------------------------------------------------------
  useEffect(() => {
    if (phase === 'ask' || phase === 'bye') setMood('wave')
    else if (phase === 'guiding') setMood(isLast ? 'cheer' : current.target ? 'point' : 'wave')
  }, [phase, step, isLast, current.target])

  const wasDone = useRef(stepDone)
  useEffect(() => {
    if (phase === 'guiding' && stepDone && !wasDone.current) {
      setMood('clap') // "Action!": the field was just filled in
      wasDone.current = stepDone
      // a picked date or time moves straight on; typed text waits for Next (never steal focus mid-word)
      if (current.auto && !isLast) {
        const next = window.setTimeout(() => onStep(step + 1), 1100)
        return () => window.clearTimeout(next)
      }
      const id = window.setTimeout(() => setMood(current.target ? 'point' : 'idle'), 1900)
      return () => window.clearTimeout(id)
    }
    wasDone.current = stepDone
  }, [stepDone, phase, current.target, current.auto, isLast, onStep, step])
  useEffect(() => {
    wasDone.current = current.done?.(sheet) ?? false
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reset only when the step changes
  }, [step])

  // ---- keyboard: Esc answers "no" in the question -----------------------------------------------
  useEffect(() => {
    if (phase !== 'ask') return
    const prev = document.activeElement as HTMLElement | null
    askYesRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onAnswer(false)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true })
    }
  }, [phase, onAnswer])

  if (phase === 'hidden') return null

  const charStyle = {
    transform: `translate3d(${layout.x}px, ${layout.y}px, 0) scale(${phase === 'bye' ? 0.01 : layout.s})`,
    opacity: phase === 'bye' ? 0 : 1,
  }

  return (
    <>
      {/* spotlight backdrop for the question */}
      <div
        aria-hidden="true"
        className={cx(
          'fixed inset-0 z-40 bg-black/80 backdrop-blur-[6px] transition-opacity duration-500 print:hidden',
          phase === 'ask' ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[55] origin-top-left transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden"
        style={{ width: SIZE, height: SIZE, ...charStyle }}
      >
        <GuideCanvas size={SIZE} mood={mood} revealed={phase === 'guiding'} />
      </div>

      {phase === 'ask' && layout.bubble && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-ask-title"
          aria-describedby="guide-ask-body"
          className="pop-in fixed z-50 rounded-[28px] bg-white px-5 pb-5 text-center shadow-[0_30px_80px_-24px_rgba(0,0,0,0.9)] print:hidden"
          style={{ left: layout.bubble.left, top: layout.bubble.top, width: layout.bubble.width, paddingTop: SIZE * layout.s + 4 }}
          ref={bubbleRef}
        >
          <h2 id="guide-ask-title" lang="ml" className="font-display text-2xl leading-tight font-extrabold">
            ഹായ്, ഞാൻ ക്ലാപ്പി!
          </h2>
          <p id="guide-ask-body" className="mt-2">
            <span lang="ml" className="block text-[16px]">
              കോൾ ഷീറ്റ് ഉണ്ടാക്കാൻ ഞാൻ കൂടെ നിൽക്കണോ? ഓരോന്നിലും എന്താ എഴുതേണ്ടതെന്ന് ഞാൻ പറഞ്ഞുതരാം.
            </span>
            <span className="mt-1 block text-sm text-black/60">Hi, I’m Clappy. Do you need help using the call sheet?</span>
          </p>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            <button
              ref={askYesRef}
              type="button"
              onClick={() => onAnswer(true)}
              className="flex min-h-14 items-center justify-center rounded-2xl bg-black px-4 text-[16px] font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.97]"
            >
              Yes, guide me
            </button>
            <button
              type="button"
              onClick={() => onAnswer(false)}
              className="flex min-h-14 items-center justify-center rounded-2xl border border-black px-4 text-[16px] font-semibold transition-colors hover:bg-black hover:text-white active:scale-[0.97]"
            >
              No thanks, I’ll do it
            </button>
          </div>
        </div>
      )}

      {phase === 'guiding' && layout.dock && (
        <aside
          ref={bubbleRef}
          aria-label="Clappy’s guide"
          className="fixed z-50 print:hidden"
          style={{ left: layout.dock.left, bottom: `calc(${layout.dock.bottom}px + env(safe-area-inset-bottom))`, maxWidth: layout.dock.width }}
        >
          {/* a little speech cloud; it pops out of Clappy's head on every step */}
          <div
            key={step}
            className="cloud-pop relative rounded-[22px] border-[1.5px] border-black bg-white py-2 pr-1.5 pl-3.5 shadow-[0_12px_30px_-14px_rgba(0,0,0,0.5)]"
          >
            <span aria-hidden="true" className="absolute bottom-3 -left-[8px] size-3.5 rotate-45 border-b-[1.5px] border-l-[1.5px] border-black bg-white" />
            <span aria-hidden="true" className="absolute -bottom-1 -left-4 size-2 rounded-full border-[1.5px] border-black bg-white" />

            <div className="flex items-start gap-1">
              <div aria-live="polite" className="min-w-0 flex-1 pt-1">
                <p lang="ml" className="text-[14.5px] leading-snug font-semibold">
                  {current.ml}
                </p>
                <p className="mt-0.5 text-[11.5px] leading-snug text-black/55">{current.en}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close the guide"
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-black/60 hover:bg-black/[0.06] hover:text-black"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            <div className="mt-1 flex items-center gap-1.5 pr-0.5">
              <span className="text-[11px] font-bold text-black/60 tabular-nums">
                <span className="sr-only">Step </span>
                {step + 1}/{GUIDE_STEPS.length}
              </span>
              {current.required && !stepDone && (
                <span className="rounded-full border border-black px-1.5 text-[9.5px] leading-4 font-bold uppercase">Required</span>
              )}
              {(current.id === 'intro' || current.id === 'done') && (
                <span className="text-[11px] font-semibold tabular-nums">
                  {REQUIRED.filter((r) => r.done(sheet)).length}/{REQUIRED.length} ready
                </span>
              )}
              {current.done && stepDone && (
                <span className="pop-in inline-flex items-center gap-1 rounded-full bg-black px-2 text-[10.5px] leading-5 font-bold text-white">
                  <CheckIcon size={11} /> <span lang="ml">സൂപ്പർ!</span> Done
                </span>
              )}
              <span className="ml-auto flex items-center gap-1">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => onStep(step - 1)}
                    aria-label="Back"
                    className="inline-flex size-10 items-center justify-center rounded-full hover:bg-black/[0.06] active:scale-[0.94]"
                  >
                    <ArrowIcon size={16} className="rotate-180" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (isLast ? onClose() : onStep(step + 1))}
                  aria-label={isLast ? 'Finish' : 'Next'}
                  className={cx(
                    'inline-flex size-10 items-center justify-center rounded-full bg-black text-white transition-transform hover:scale-105 active:scale-[0.94]',
                    stepDone && 'ring-2 ring-black ring-offset-2',
                  )}
                >
                  {isLast ? <CheckIcon size={16} /> : <ArrowIcon size={16} />}
                </button>
              </span>
            </div>
          </div>
        </aside>
      )}
    </>
  )
}
