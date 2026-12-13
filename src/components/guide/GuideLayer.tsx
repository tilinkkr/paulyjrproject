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
  // desktop: Clappy stands beside the form, so the whole form column is clear
  if (pane) {
    const r = pane.getBoundingClientRect()
    return { top: r.top + 12, bottom: r.bottom - 12 }
  }
  const top = (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 12
  const clappyTop = window.innerHeight - GAP - CLAPPY_TOP
  const bottom = Math.min(cloud?.getBoundingClientRect().top ?? clappyTop, clappyTop) - 12
  return { top, bottom }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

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
  /** Clappy faces left (desktop: he points back at the field in the form column) */
  flip?: boolean
  /** guiding: where Clappy's speech cloud sits. Phones: docked at the bottom; desktop: beside the field */
  dock?: { left: number; width: number; bottom?: number; top?: number }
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
    const w = SIZE * CLAPPY_S
    const pane = desktop ? document.getElementById('edit-pane') : null
    if (pane) {
      // desktop: Clappy stands just right of the form column, level with the field he's talking
      // about, and points back at it. His speech cloud sits on his other side, over the desk.
      const pr = pane.getBoundingClientRect()
      const el = target()
      const fr = el?.getBoundingClientRect()
      const cy = fr ? fr.top + Math.min(fr.height, 110) / 2 : pr.top + pr.height * 0.4
      const x = pr.right + 2
      const cloudLeft = x + w * 0.86
      const width = Math.min(340, vw - cloudLeft - 24)
      const top = clamp(cy - bubbleH / 2, pr.top + 12, vh - bubbleH - 16)
      const y = clamp(cy - w * 0.42, pr.top + 4, vh - w - 8)
      document.documentElement.style.setProperty('--guide-pad', `${Math.round(pr.height * 0.45)}px`)
      setLayout({ x, y, s: CLAPPY_S, flip: true, bubble: null, dock: { left: cloudLeft, width, top } })
      return
    }
    // phones: a small Clappy in the bottom-left corner with his speech cloud beside his head
    const left = -6
    const cloudLeft = left + w * 0.74
    const cloudBottom = GAP + w * 0.38
    const width = Math.min(340, vw - cloudLeft - 10)
    const used = Math.max(CLAPPY_TOP, cloudBottom - GAP + bubbleH)
    document.documentElement.style.setProperty('--guide-pad', `${used + GAP + 20}px`)
    setLayout({ x: left, y: vh - GAP - w, s: CLAPPY_S, bubble: null, dock: { left: cloudLeft, width, bottom: cloudBottom } })
  }, [phase, desktop, target])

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

  const s = phase === 'bye' ? 0.01 : layout.s
  const flip = phase === 'guiding' && layout.flip
  const charStyle = {
    // facing left: mirror him in place, so his raised arm points back at the form
    transform: `translate3d(${layout.x + (flip ? SIZE * s : 0)}px, ${layout.y}px, 0) scale(${flip ? -s : s}, ${s})`,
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
        className={cx(
          'pointer-events-none fixed top-0 left-0 z-[55] origin-top-left transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden',
          desktop && phase === 'guiding' ? 'duration-300' : 'duration-700',
        )}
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
          className={cx('fixed z-50 print:hidden', desktop && 'transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]')}
          style={{
            left: layout.dock.left,
            width: layout.dock.width,
            ...(layout.dock.top !== undefined
              ? { top: layout.dock.top }
              : { bottom: `calc(${layout.dock.bottom}px + env(safe-area-inset-bottom))` }),
          }}
        >
          {/* a speech cloud; it pops out of Clappy on every step */}
          <div
            key={step}
            className={cx(
              'cloud-pop relative rounded-[20px] border-[1.5px] border-black bg-white px-4 pt-3 pb-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)]',
              desktop && 'cloud-pop-side',
            )}
          >
            {/* the tail points at Clappy: left-middle beside him (desktop), bottom-left at his head (phones) */}
            <span
              aria-hidden="true"
              className={cx(
                'absolute size-3.5 rotate-45 border-b-[1.5px] border-l-[1.5px] border-black bg-white',
                desktop ? 'top-1/2 -left-[8.5px] -translate-y-1/2' : 'bottom-4 -left-[8.5px]',
              )}
            />

            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-bold tracking-wide text-black/55 uppercase tabular-nums">
                Step {step + 1}/{GUIDE_STEPS.length}
              </span>
              <span aria-hidden="true" className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
                <span
                  className="block h-full rounded-full bg-black transition-[width] duration-500"
                  style={{ width: `${((step + 1) / GUIDE_STEPS.length) * 100}%` }}
                />
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close the guide"
                className="-my-1.5 -mr-2 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-black/55 hover:bg-black/[0.06] hover:text-black"
              >
                <CloseIcon size={15} />
              </button>
            </div>

            <div aria-live="polite" className="mt-1.5">
              <p lang="ml" className="text-[16px] leading-snug font-bold">
                {current.ml}
              </p>
              <p className="mt-1 text-[13px] leading-snug text-black/60">{current.en}</p>
            </div>

            <div className="mt-3 flex min-h-10 items-center gap-2">
              {current.done && stepDone ? (
                <span className="pop-in inline-flex items-center gap-1 rounded-full bg-black px-2.5 text-[11.5px] leading-6 font-bold text-white">
                  <CheckIcon size={12} />
                  Done
                </span>
              ) : current.required ? (
                <span className="rounded-full border border-black px-2 text-[10.5px] leading-5 font-bold uppercase">Required</span>
              ) : current.id === 'intro' || current.id === 'done' ? (
                <span className="text-[12px] font-semibold tabular-nums">
                  {REQUIRED.filter((r) => r.done(sheet)).length}/{REQUIRED.length} ready
                </span>
              ) : (
                <span className="text-[11.5px] font-semibold text-black/50">Optional</span>
              )}
              <span className="ml-auto flex items-center gap-1.5">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => onStep(step - 1)}
                    className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-[13.5px] font-semibold hover:bg-black/[0.06] active:scale-[0.96]"
                  >
                    <ArrowIcon size={14} className="rotate-180" />
                    Back
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (isLast ? onClose() : onStep(step + 1))}
                  className={cx(
                    'inline-flex h-10 items-center gap-1.5 rounded-full bg-black px-4 text-[13.5px] font-bold text-white transition-transform hover:-translate-y-0.5 active:scale-[0.96]',
                    stepDone && !isLast && 'guide-next-ready',
                  )}
                >
                  {isLast ? 'Finish' : 'Next'}
                  {isLast ? <CheckIcon size={14} /> : <ArrowIcon size={14} />}
                </button>
              </span>
            </div>
          </div>
        </aside>
      )}
    </>
  )
}
