import type { KeyboardEvent } from 'react'
import { EyeIcon, PencilIcon } from '../icons'
import { cx } from '../ui'

export type Mode = 'view' | 'edit'

// Edit Details comes first: filling the sheet is the main job on a phone
const MODES = [
  { id: 'edit' as const, en: 'Edit Details', Icon: PencilIcon, panel: 'edit-pane' },
  { id: 'view' as const, en: 'View Sheet', Icon: EyeIcon, panel: 'view-panel' },
]

/** Phones only: a floating pill in the thumb zone, so switching never needs a stretch to the top. */
export function ModeSwitcher({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const next = mode === 'view' ? 'edit' : 'view'
    onChange(next)
    document.getElementById(`mode-${next}`)?.focus()
  }
  return (
    <nav
      aria-label="Switch view"
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden print:hidden"
    >
      <div
        role="tablist"
        aria-label="Call sheet mode"
        onKeyDown={onKeyDown}
        className="grid w-full max-w-sm grid-cols-2 gap-1 rounded-full border border-black bg-white p-1 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.5)]"
      >
        {MODES.map(({ id, en, Icon, panel }) => {
          const on = id === mode
          return (
            <button
              key={id}
              id={`mode-${id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={panel}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(id)}
              className={cx(
                'flex min-h-12 items-center justify-center gap-2 rounded-full px-3 transition-colors duration-150 active:scale-[0.97]',
                on ? 'bg-black text-white' : 'text-black hover:bg-black/[0.06]',
              )}
            >
              <Icon size={18} />
              <span className="text-[14px] font-bold">{en}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
