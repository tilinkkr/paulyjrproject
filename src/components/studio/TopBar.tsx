import { formatDate } from '../../lib/format'
import { formatTime } from '../../lib/timeSort'
import type { CallSheet } from '../../lib/types'
import { CheckIcon, FilmIcon, HelpIcon, LinkIcon, PrinterIcon } from '../icons'
import { Button, IconButton } from '../ui'

interface TopBarProps {
  sheet: CallSheet
  storageOk: boolean
  onHome: () => void
  onHelp: () => void
  onShare: () => void
  onPrint: () => void
}

export function SavedIndicator({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-black/70" title="Changes save automatically in this browser. No account needed.">
      <CheckIcon size={14} /> Saved in browser
    </span>
  ) : (
    <span role="alert" className="inline-flex items-center gap-1.5 rounded-full border border-black px-2 py-0.5 text-xs font-bold">
      Not saving: storage blocked. Use Share link to keep a copy.
    </span>
  )
}

/** Desktop: brand, save state, help, share, print. Phones: date + call badge and two icon buttons. */
export function TopBar({ sheet, storageOk, onHome, onHelp, onShare, onPrint }: TopBarProps) {
  const date = formatDate(sheet.shootDate, 'tiny')
  const call = formatTime(sheet.crewCall, '')
  return (
    <header className="sticky top-0 z-30 border-b border-black bg-white print:hidden">
      <div className="flex h-16 items-center gap-1.5 px-2.5 min-[360px]:gap-2 min-[360px]:px-3 sm:px-5">
        <button
          type="button"
          onClick={onHome}
          aria-label="Tiny Call Sheet home"
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-full pr-1 transition-transform min-[360px]:pr-2 active:scale-[0.97]"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-black text-white">
            <FilmIcon size={18} />
          </span>
          <span className="hidden text-[15px] font-extrabold tracking-tight lg:inline">Tiny Call Sheet</span>
        </button>

        {/* phones: the two facts people open the sheet for */}
        <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden" aria-label="Shoot day">
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="truncate text-[13px] font-bold">{date || 'No date yet'}</span>
            <span className="truncate text-[11px] text-black/60">{sheet.locationName || 'Location not set'}</span>
          </span>
          <span className="ml-auto shrink-0 rounded-full bg-black px-2.5 py-1 text-xs font-bold whitespace-nowrap text-white tabular-nums">
            <span className="max-[359px]:sr-only">CALL </span>
            {call || '--:--'}
          </span>
        </div>

        <div className="hidden flex-1 items-center gap-4 pl-4 lg:flex">
          <SavedIndicator ok={storageOk} />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" icon={<HelpIcon size={18} />} onClick={onHelp} className="max-lg:hidden">
            Help
          </Button>
          <span data-guide="share" className="inline-flex">
            <Button variant="secondary" icon={<LinkIcon size={16} />} onClick={onShare} className="max-lg:hidden">
              Copy share link
            </Button>
            <IconButton label="Copy share link" onClick={onShare} className="lg:hidden">
              <LinkIcon size={20} />
            </IconButton>
          </span>
          <Button variant="primary" icon={<PrinterIcon size={16} />} onClick={onPrint} className="max-lg:hidden">
            Print / Save PDF
          </Button>
          <IconButton label="Print / Save PDF" variant="primary" onClick={onPrint} className="lg:hidden">
            <PrinterIcon size={20} />
          </IconButton>
        </div>
      </div>
    </header>
  )
}
