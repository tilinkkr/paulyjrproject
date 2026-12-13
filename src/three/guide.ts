import { createStage } from '../vendor/sketch-to-3d/stage.js'
import { buildCharacter, pose, VARIANTS, type Mood } from './character'

export interface GuideHandle {
  setMood(mood: Mood): void
  /** skip the rest of the draw-on (the guide has started; show the finished character) */
  finishReveal(): void
  destroy(): void
}

/**
 * The guide: enters with the sketch-to-3d draw-on (black marker sketch on white, then a wipe to the
 * real 3D render), then stays alive with small idle motions and reacts to the guide's steps.
 */
export async function createGuide(
  canvas: HTMLCanvasElement,
  { size, reduced = false }: { size: number; reduced?: boolean },
): Promise<GuideHandle> {
  const { object, rig } = buildCharacter(VARIANTS.mono)
  const stage = await createStage({
    canvas,
    object,
    width: size,
    height: size,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    opts: { pal: 'mono', alpha: true, colour: false, az: 16, el: 8, fit: 1.02, turn: 1.6, circles: true },
  })
  const D = stage.duration
  const SPEED = 1.45 // the full draw-on in about four seconds
  let t = reduced ? D : 0
  let mood: Mood = 'wave'
  let moodStart = 0
  let clock = 0
  let last = performance.now()
  let raf = 0
  let gone = false
  let lastDraw = 0
  const start = performance.now()

  const tick = (now: number) => {
    if (gone) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (document.hidden) return
    if (t < D) {
      // wall-clock time, so a slow or throttled device still finishes on schedule
      t = Math.min(D, ((now - start) / 1000) * SPEED)
      stage.frame(t)
      moodStart = clock
      return
    }
    clock += dt
    if (now - lastDraw < 1000 / 40) return
    lastDraw = now
    // one-shot moods fall back to idle; pointing holds while its step is open
    if ((mood === 'wave' || mood === 'clap' || mood === 'cheer') && clock - moodStart > 2.2) {
      mood = 'idle'
      moodStart = clock
    }
    pose(rig, clock, mood, clock - moodStart)
    stage.frame(D)
  }
  stage.frame(t)
  if (!reduced) raf = requestAnimationFrame(tick)
  else {
    pose(rig, 0, 'idle', 0)
    stage.frame(D)
  }

  return {
    setMood(next) {
      if (next === mood && next !== 'clap') return
      mood = next
      moodStart = clock
      if (reduced) {
        pose(rig, 0, 'idle', 0)
        stage.frame(D)
      }
    },
    finishReveal() {
      if (t >= D) return
      t = D
      stage.frame(D)
    },
    destroy() {
      gone = true
      cancelAnimationFrame(raf)
      stage.renderer.dispose()
    },
  }
}
