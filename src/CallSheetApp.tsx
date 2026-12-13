import { useCallback, useEffect, useRef, useState } from 'react'
import { GuideLayer, type GuidePhase } from './components/guide/GuideLayer'
import { HomeHero } from './components/home/HomeHero'
import { Studio } from './components/studio/Studio'
import { Toast, type ToastMessage } from './components/Toast'
import { useCallSheet } from './hooks/useCallSheet'
import { useCallSheetUrlState } from './hooks/useCallSheetUrlState'
import { useHashRoute } from './hooks/useHashRoute'
import { useRecentLocations } from './hooks/useRecentLocations'
import type { ParsedSheet } from './lib/aiSchema'
import { plural } from './lib/format'
import { GUIDE_STEPS } from './lib/guideSteps'
import { sampleShoot } from './lib/sampleShoot'
import { isSheetEmpty, type CallSheet } from './lib/types'

let toastSeq = 0

export default function CallSheetApp() {
  const { sharedSheet, invalidShareLink, copyShareLink } = useCallSheetUrlState()
  const [sheet, dispatch, storage] = useCallSheet(sharedSheet)
  // A shared link opens straight on the sheet; everyone else starts at the home section.
  const [route, go] = useHashRoute(sharedSheet ? 'studio' : undefined)
  const { recent, remember } = useRecentLocations()

  const [guide, setGuide] = useState<GuidePhase>('hidden')
  const [guideStep, setGuideStep] = useState(0)
  const [guideRun, setGuideRun] = useState(0) // a new run remounts Clappy, so the draw-on plays again
  const byeTimer = useRef<number | undefined>(undefined)

  const [toast, setToast] = useState<ToastMessage | null>(() =>
    sharedSheet
      ? { id: ++toastSeq, text: 'Opened a shared call sheet' }
      : invalidShareLink
        ? { id: ++toastSeq, text: "That share link couldn't be read" }
        : null,
  )
  const notify = useCallback((text: string, action?: ToastMessage['action']) => setToast({ id: ++toastSeq, text, action }), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const withUndo = useCallback(
    (text: string, snapshot: CallSheet) => notify(text, { label: 'Undo', onClick: () => dispatch({ type: 'load', sheet: snapshot }) }),
    [dispatch, notify],
  )

  const dismissGuide = useCallback(() => {
    setGuide('bye')
    window.clearTimeout(byeTimer.current)
    byeTimer.current = window.setTimeout(() => setGuide('hidden'), 750)
  }, [])
  useEffect(() => () => window.clearTimeout(byeTimer.current), [])
  // leaving the studio puts the guide away
  useEffect(() => {
    if (route === 'home' && guide === 'guiding') setGuide('hidden')
  }, [route, guide])

  // ---- home -------------------------------------------------------------------------------------
  const startFromHome = () => {
    window.clearTimeout(byeTimer.current)
    setGuideRun((n) => n + 1)
    setGuideStep(0)
    setGuide('ask')
  }
  const answer = useCallback(
    (yes: boolean) => {
      go('studio')
      if (yes) {
        setGuideStep(0)
        setGuide('guiding')
      } else dismissGuide()
    },
    [go, dismissGuide],
  )
  // "See a sample sheet" shows the finished sheet; everything else opens on Edit Details
  const [openOnSheet, setOpenOnSheet] = useState(false)
  const homeSecondary = () => {
    const sample = isSheetEmpty(sheet)
    if (sample) dispatch({ type: 'load', sheet: sampleShoot() })
    setOpenOnSheet(sample)
    go('studio')
  }

  // ---- studio -----------------------------------------------------------------------------------
  const help = () => {
    window.clearTimeout(byeTimer.current)
    setGuideRun((n) => n + 1)
    setGuideStep(0)
    setGuide('guiding')
  }
  const closeGuide = () => {
    dismissGuide()
    notify('Guide closed. Tap Help any time.')
  }
  const share = async () => {
    const { url, copied } = await copyShareLink(sheet)
    if (copied) return notify('Link copied — anyone can open this on their phone')
    window.history.replaceState(window.history.state, '', url)
    notify("Couldn't reach the clipboard. Copy the link from the address bar.")
  }
  const loadSample = () => {
    const snapshot = sheet
    dispatch({ type: 'load', sheet: sampleShoot() })
    if (isSheetEmpty(snapshot)) notify('Sample shoot loaded')
    else withUndo('Sample shoot loaded', snapshot)
  }
  const clear = () => {
    if (isSheetEmpty(sheet)) return
    withUndo('Call sheet cleared', sheet)
    dispatch({ type: 'reset' })
  }
  const importParsed = (parsed: ParsedSheet) => {
    dispatch({ type: 'importParsed', parsed })
    notify(`Added ${plural(parsed.scenes.length, 'scene')} and ${plural(parsed.cast.length, 'cast member')}`)
  }

  const guideCard = guide === 'guiding' ? GUIDE_STEPS[guideStep]?.card ?? null : null

  return (
    <>
      {route === 'home' ? (
        <HomeHero hasSheet={!isSheetEmpty(sheet)} onStart={startFromHome} onSecondary={homeSecondary} />
      ) : (
        <Studio
          sheet={sheet}
          dispatch={dispatch}
          storageOk={!storage.error}
          initialMode={sharedSheet || openOnSheet ? 'view' : 'edit'}
          guideCard={guideCard}
          guiding={guide === 'guiding'}
          recent={recent}
          onRemember={remember}
          onHome={() => go('home')}
          onHelp={help}
          onShare={share}
          onLoadSample={loadSample}
          onClear={clear}
          onRemoved={withUndo}
          onImport={importParsed}
        />
      )}
      <GuideLayer key={guideRun} phase={guide} step={guideStep} sheet={sheet} onAnswer={answer} onStep={setGuideStep} onClose={closeGuide} />
      <Toast toast={toast} onDismiss={dismissToast} />
    </>
  )
}
