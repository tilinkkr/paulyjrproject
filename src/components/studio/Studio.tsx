import { useCallback, useEffect, useState } from 'react'
import type { CallSheetAction } from '../../hooks/useCallSheet'
import type { SavedLocation } from '../../hooks/useRecentLocations'
import type { ParsedSheet } from '../../lib/aiSchema'
import type { CardId } from '../../lib/guideSteps'
import type { CallSheet } from '../../lib/types'
import { cx } from '../ui'
import { EditorPane, type JumpRequest } from './EditorPane'
import { MobileView } from './MobileView'
import { ModeSwitcher, type Mode } from './ModeSwitcher'
import { PaperSheet } from './PaperSheet'
import { TopBar } from './TopBar'

interface StudioProps {
  sheet: CallSheet
  dispatch: (action: CallSheetAction) => void
  storageOk: boolean
  initialMode: Mode
  /** the card the guide is on, so it can be opened and shown */
  guideCard: CardId | null
  /** the guide is open: make room for it so it never covers the form or the sheet */
  guiding: boolean
  recent: SavedLocation[]
  onRemember: (loc: SavedLocation) => void
  onHome: () => void
  onHelp: () => void
  onShare: () => void
  onLoadSample: () => void
  onClear: () => void
  onRemoved: (label: string, snapshot: CallSheet) => void
  onImport: (parsed: ParsedSheet) => void
}

/** Desktop: guided editor (42%) beside a live A4 sheet on a light grey desk (58%). Phones: View / Edit. */
export function Studio(p: StudioProps) {
  const [mode, setMode] = useState<Mode>(p.initialMode)
  const [open, setOpen] = useState<Record<CardId, boolean>>({ basics: true, scenes: true, cast: true })
  const [active, setActive] = useState<CardId | null>(null)
  const [jump, setJump] = useState<JumpRequest | null>(null)

  useEffect(() => {
    if (!p.guideCard) return
    setMode('edit')
    setOpen((o) => ({ ...o, [p.guideCard!]: true }))
    setActive(p.guideCard)
  }, [p.guideCard])

  const editSection = useCallback((card: CardId, rowId?: string) => {
    setMode('edit')
    setOpen((o) => ({ ...o, [card]: true }))
    setActive(card)
    setJump({ card, rowId, nonce: Date.now() })
  }, [])

  // on phones, show the result right away
  const loadSample = () => {
    p.onLoadSample()
    setMode('view')
  }

  const print = () => {
    const previous = document.title
    document.title = ['Call Sheet', p.sheet.productionTitle, p.sheet.shootDate].filter(Boolean).join(' – ')
    const restore = () => {
      document.title = previous
      window.removeEventListener('afterprint', restore)
    }
    window.addEventListener('afterprint', restore)
    window.print()
  }

  return (
    <div className="min-h-svh bg-white lg:flex lg:h-svh lg:flex-col lg:overflow-clip print:block print:h-auto print:overflow-visible">
      <TopBar sheet={p.sheet} storageOk={p.storageOk} onHome={p.onHome} onHelp={p.onHelp} onShare={p.onShare} onPrint={print} />

      <div className="lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[42fr_58fr] print:block">
        <div
          id="edit-pane"
          role="tabpanel"
          aria-label="Edit details"
          className={cx(mode === 'edit' ? 'block' : 'hidden', 'px-3 pt-4 pb-40 sm:px-5 lg:relative lg:block lg:overflow-y-auto lg:border-r lg:border-black lg:pb-24 print:hidden')}
        >
          <div className="mx-auto max-w-2xl">
            <EditorPane
              sheet={p.sheet}
              dispatch={p.dispatch}
              open={open}
              onToggle={(id) => setOpen((o) => ({ ...o, [id]: !o[id] }))}
              onActive={setActive}
              jump={jump}
              storageOk={p.storageOk}
              recent={p.recent}
              onRemember={p.onRemember}
              onHelp={p.onHelp}
              onLoadSample={loadSample}
              onClear={p.onClear}
              onRemoved={p.onRemoved}
              onImport={p.onImport}
            />
            {/* phones: room under the form for the guide card, so the last fields can scroll clear of it */}
            {p.guiding && <div aria-hidden="true" style={{ height: 'var(--guide-pad, 0px)' }} />}
          </div>
        </div>

        <div
          id="view-panel"
          role="tabpanel"
          aria-label="View sheet"
          className={cx(mode === 'view' ? 'block' : 'hidden', 'mx-auto max-w-2xl px-3 pt-4 pb-32 sm:px-5 lg:hidden print:hidden')}
        >
          <MobileView sheet={p.sheet} onEdit={editSection} onLoadSample={loadSample} />
        </div>

        {/* the desk: the printable sheet, live */}
        <div
          className="hidden bg-[#F3F4F6] px-6 py-8 lg:relative lg:block lg:overflow-y-auto xl:px-12 print:block print:bg-white print:p-0"
        >
          <PaperSheet sheet={p.sheet} active={active} onEdit={editSection} onLoadSample={loadSample} />
        </div>
      </div>

      {!p.guiding && <ModeSwitcher mode={mode} onChange={setMode} />}
    </div>
  )
}
