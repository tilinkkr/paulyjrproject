import type { KeyboardEvent, ReactNode } from 'react'
import { formatDate, plural, telUrl } from '../../lib/format'
import type { CardId } from '../../lib/guideSteps'
import { lunchTime } from '../../lib/timeline'
import { compareTimes, formatTime, isNextDay, sortCast, sortScenes, timeToMinutes } from '../../lib/timeSort'
import type { CallSheet } from '../../lib/types'
import { CoffeeIcon, FilmIcon, HospitalIcon, MapPinIcon, PhoneIcon } from '../icons'
import { Button, cx } from '../ui'

const th = 'px-3 py-2 text-left text-[10px] font-black tracking-[0.14em] uppercase'
const td = 'px-3 py-2.5 align-middle print:py-1.5'
/** column rule between table cells */
const rule = 'border-l border-black/25'
const TIME_COL = '7.25rem'

function Time({ time, strong = false, anchor = '' }: { time: string; strong?: boolean; anchor?: string }) {
  const label = formatTime(time, '')
  return (
    <td className={cx(td, 'text-right text-[16px] whitespace-nowrap tabular-nums', strong ? 'font-black' : 'font-semibold')}>
      {label || <span className="text-[14px] font-semibold text-black/45">TBD</span>}
      {anchor && isNextDay(time, anchor) && (
        <span className="block text-[9px] font-black tracking-[0.12em] text-black/60 uppercase">next day</span>
      )}
    </td>
  )
}

/** Both tables start with the same time column, so every time on the page lines up. */
function Cols({ widths }: { widths: (string | undefined)[] }) {
  return (
    <colgroup>
      <col style={{ width: TIME_COL }} />
      {widths.map((w, i) => (
        <col key={i} style={w ? { width: w } : undefined} />
      ))}
    </colgroup>
  )
}

/** Black title bar over each table: easy to find on a printed page. */
function Bar({ en, ml, count }: { en: string; ml: string; count: string }) {
  return (
    <h2 className="flex items-baseline justify-between gap-3 bg-black px-3 py-1.5 text-white">
      <span className="text-[12px] font-black tracking-[0.14em] uppercase">
        {en} <span lang="ml" className="ml-1 font-semibold tracking-normal normal-case">· {ml}</span>
      </span>
      <span className="text-[11px] font-bold tabular-nums">{count}</span>
    </h2>
  )
}

/** Small label over a value, used in the header columns. */
function Label({ children }: { children: ReactNode }) {
  return <p className="text-[10px] font-black tracking-[0.14em] text-black/60 uppercase">{children}</p>
}

/** A header line with an outline icon, like a printed call sheet's side column. */
function IconLine({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-2.5">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border border-black/70">{icon}</span>
      <div className="min-w-0">
        <Label>{label}</Label>
        <div className="text-[13.5px] leading-snug">{children}</div>
      </div>
    </div>
  )
}

/** "INT. TEA SHOP – Morning argument" -> heading and line under it, like a scene strip. */
function splitScene(description: string): [string, string] {
  const m = /^(.+?)\s+[–—-]\s+(.+)$/.exec(description)
  return m ? [m[1], m[2]] : [description, '']
}

/** A clickable sheet section: clicking it opens the matching editor card. */
function Linked({
  id,
  active,
  onEdit,
  label,
  className,
  children,
}: {
  id: CardId
  active: boolean
  onEdit: (id: CardId) => void
  label: string
  className?: string
  children: ReactNode
}) {
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onEdit(id)
    }
  }
  return (
    <section
      data-section={id}
      data-linked={active}
      aria-label={label}
      tabIndex={0}
      title="Click to edit"
      onClick={() => onEdit(id)}
      onKeyDown={onKey}
      className={cx('cursor-pointer transition-[background-color,box-shadow] duration-200 hover:bg-black/[0.03] print:cursor-auto', className)}
    >
      {children}
    </section>
  )
}

/**
 * The printed call sheet, laid out like a professional one: a three-column header (contact, the
 * day and crew call, where), the AD's note, then one timeline from crew call to wrap and the cast.
 * Black on white, times sorted, lunch in its slot. On desktop it sits on a grey desk beside the
 * editor; it's also the only thing that prints.
 */
export function PaperSheet({
  sheet,
  active,
  onEdit,
  onLoadSample,
}: {
  sheet: CallSheet
  active: CardId | null
  onEdit: (id: CardId) => void
  onLoadSample: () => void
}) {
  const lunch = lunchTime(sheet)
  const scenes = sortScenes(sheet.scenes, sheet.crewCall)
  const cast = sortCast(sheet.cast, sheet.crewCall)
  const firstShot = scenes.find((s) => timeToMinutes(s.time) !== null)?.time ?? ''
  type Row = { kind: 'scene'; s: (typeof scenes)[number] } | { kind: 'lunch'; time: string }
  const rows: Row[] = scenes.map((s) => ({ kind: 'scene' as const, s }))
  if (lunch && scenes.length) {
    const i = rows.findIndex((r) => r.kind === 'scene' && compareTimes(lunch, r.s.time, sheet.crewCall) < 0)
    rows.splice(i === -1 ? rows.length : i, 0, { kind: 'lunch', time: lunch })
  }
  const empty = scenes.length === 0 && cast.length === 0
  const [clock, meridiem] = formatTime(sheet.crewCall, '').split(' ')
  const phone = telUrl(sheet.contactPhone)
  const hasContact = Boolean(sheet.contactName || sheet.contactPhone)

  return (
    <article
      id="call-sheet"
      aria-label="Call sheet preview"
      className="mx-auto flex w-full max-w-[794px] flex-col bg-white p-4 text-black shadow-[0_24px_60px_-28px_rgba(0,0,0,0.35)] sm:p-6 lg:[aspect-ratio:1/1.414] print:max-w-none print:p-0 print:shadow-none print:[aspect-ratio:auto]"
    >
      <div className="flex flex-1 flex-col border-2 border-black">
        <Linked id="basics" active={active === 'basics'} onEdit={onEdit} label="Shoot day details">
          <header className="grid gap-5 px-4 pt-5 pb-5 print:pt-4 print:pb-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] sm:px-5">
            {/* left: who to call */}
            <div className="space-y-3.5 max-sm:order-2">
              <p className="text-[10px] font-black tracking-[0.22em] uppercase">
                Call sheet · <span lang="ml" className="tracking-normal">കോൾ ഷീറ്റ്</span>
              </p>
              <div>
                <Label>AD / Set contact</Label>
                {hasContact ? (
                  <>
                    {sheet.contactName && <p className="text-[14px] font-bold">{sheet.contactName}</p>}
                    {sheet.contactPhone &&
                      (phone ? (
                        <a
                          href={phone}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[13.5px] whitespace-nowrap tabular-nums underline-offset-2 hover:underline"
                        >
                          <PhoneIcon size={13} />
                          {sheet.contactPhone}
                        </a>
                      ) : (
                        <p className="text-[13.5px]">{sheet.contactPhone}</p>
                      ))}
                  </>
                ) : (
                  <p className="text-[14px] text-black/40">—</p>
                )}
              </div>
              <div>
                <Label>Today</Label>
                <p className="text-[13.5px] tabular-nums">
                  {plural(scenes.length, 'scene')} · {plural(cast.length, 'artist')}
                </p>
              </div>
            </div>

            {/* centre: the day and the crew call, biggest on the page */}
            <div className="flex flex-col items-center text-center max-sm:order-1">
              <h1 className="font-display text-[30px] leading-[1.05] font-extrabold tracking-tight break-words uppercase sm:text-[34px]">
                {sheet.productionTitle || <span className="text-black/30">Untitled production</span>}
              </h1>
              <p className="mt-2 text-[17px] font-bold">
                {formatDate(sheet.shootDate, 'long') || <span className="text-black/35">Date not set</span>}
              </p>
              <div className="mt-3 rounded-xl bg-black px-6 py-2.5 text-white">
                <p className="text-[10px] font-black tracking-[0.18em] uppercase">
                  General crew call · <span lang="ml" className="tracking-normal">ക്രൂ കോൾ</span>
                </p>
                <p className="mt-0.5 text-[46px] leading-none font-black tracking-tight tabular-nums">
                  {clock ? (
                    <>
                      {clock}
                      <span className="ml-1 text-lg font-bold">{meridiem}</span>
                    </>
                  ) : (
                    <span className="text-white/40">--:--</span>
                  )}
                </p>
              </div>
            </div>

            {/* right: where, and the two times after crew call */}
            <div className="space-y-3 max-sm:order-3">
              <IconLine icon={<MapPinIcon size={16} />} label="Set address">
                <span className="block font-bold">{sheet.locationName || '—'}</span>
                {sheet.locationAddress && <span className="block text-black/70">{sheet.locationAddress}</span>}
              </IconLine>
              <IconLine icon={<FilmIcon size={16} />} label="First shot">
                <span className="font-bold tabular-nums">{firstShot ? formatTime(firstShot) : '—'}</span>
              </IconLine>
              <IconLine icon={<CoffeeIcon size={16} />} label="Lunch">
                <span className="font-bold tabular-nums">{lunch ? formatTime(lunch) : '—'}</span>
              </IconLine>
            </div>
          </header>

          {sheet.notes && (
            // must-know notes never get lost: centred, bold, between two rules
            <div className="border-t-2 border-black px-6 py-3.5 text-center" data-testid="preview-notes">
              <p className="text-[10px] font-black tracking-[0.16em] uppercase">
                {sheet.contactName ? `Note from ${sheet.contactName}` : 'Parking & notes'}
              </p>
              <p className="mx-auto mt-1 max-w-[52ch] text-[14.5px] leading-snug font-bold">{sheet.notes}</p>
            </div>
          )}
        </Linked>

        {empty ? (
          <div className="flex flex-1 flex-col items-center justify-center border-t-2 border-black px-6 py-14 text-center">
            <p className="text-lg font-bold">Nothing scheduled yet</p>
            <p lang="ml" className="mt-1 text-sm text-black/60">
              സീനുകളും ആർട്ടിസ്റ്റുകളെയും ചേർത്താൽ ടൈം അനുസരിച്ച് ഇവിടെ കാണാം.
            </p>
            <Button variant="primary" className="mt-5 print:hidden" onClick={onLoadSample}>
              Load Sample Shoot
            </Button>
          </div>
        ) : (
          <>
            <Linked id="scenes" active={active === 'scenes'} onEdit={onEdit} label="Shooting schedule" className="border-t-2 border-black">
              <Bar en="Shooting schedule" ml="ഷൂട്ട് പ്ലാൻ" count={plural(scenes.length, 'scene')} />
              <table className="w-full table-fixed border-collapse text-[14.5px]" aria-label="Scenes, earliest first">
                <Cols widths={[undefined, '5.5rem']} />
                <thead className="sr-only">
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Set / Description</th>
                    <th scope="col">Scene</th>
                  </tr>
                </thead>
                <tbody>
                  {sheet.crewCall && (
                    <tr className="border-b border-black/25" data-testid="preview-crew">
                      <Time time={sheet.crewCall} strong />
                      <td className={`${td} ${rule}`} colSpan={2}>
                        <span className="block text-[13px] font-black tracking-[0.08em] uppercase">Crew call</span>
                        <span className="block text-[13px] text-black/65">
                          Whole unit on set{sheet.locationName ? ` at ${sheet.locationName}` : ''}
                        </span>
                      </td>
                    </tr>
                  )}
                  {scenes.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-3 text-sm text-black/55">
                        No scenes yet.
                      </td>
                    </tr>
                  )}
                  {rows.map((r) => {
                    if (r.kind === 'lunch')
                      return (
                        <tr key="lunch" className="border-b border-black/25 bg-black/[0.07]" data-testid="preview-lunch">
                          <Time time={r.time} strong anchor={sheet.crewCall} />
                          <td className={`${td} ${rule}`} colSpan={2}>
                            <span className="block text-[13px] font-black tracking-[0.08em] uppercase">Break for lunch</span>
                            <span lang="ml" className="block text-[13px] text-black/65">ലഞ്ച് ബ്രേക്ക്</span>
                          </td>
                        </tr>
                      )
                    const [set, action] = splitScene(r.s.description)
                    return (
                      <tr key={r.s.id} className="border-b border-black/25 last:border-0" data-testid="preview-scene">
                        <Time time={r.s.time} anchor={sheet.crewCall} />
                        <td className={`${td} ${rule} break-words`}>
                          {r.s.description ? (
                            <>
                              <span className="block text-[13.5px] font-black uppercase">{set}</span>
                              {action && (
                                <>
                                  <span className="sr-only"> – </span>
                                  <span className="block text-[13.5px] text-black/70">{action}</span>
                                </>
                              )}
                            </>
                          ) : (
                            <span className="text-black/45">—</span>
                          )}
                        </td>
                        <td
                          className={`${td} ${rule} text-center text-[18px] leading-none font-black tabular-nums break-words before:mb-0.5 before:block before:text-[8.5px] before:font-black before:tracking-[0.14em] before:text-black/55 before:uppercase before:content-['Scene']`}
                        >
                          {r.s.sceneNumber || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </Linked>

            <Linked id="cast" active={active === 'cast'} onEdit={onEdit} label="Cast calls" className="border-t-2 border-black">
              <Bar en="Cast calls" ml="ആർട്ടിസ്റ്റുകൾ" count={plural(cast.length, 'artist')} />
              {cast.length === 0 ? (
                <p className="px-3 py-3 text-sm text-black/55">No cast yet.</p>
              ) : (
                <table className="w-full table-fixed border-collapse text-[14.5px]" aria-label="Cast, earliest call first">
                  <Cols widths={['50%', undefined]} />
                  <thead>
                    <tr className="border-b-2 border-black bg-black/[0.07]">
                      <th scope="col" className={`${th} text-right`}>Call</th>
                      <th scope="col" className={`${th} ${rule}`}>Name</th>
                      <th scope="col" className={`${th} ${rule}`}>Character</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cast.map((c) => (
                      <tr key={c.id} className="border-b border-black/25 last:border-0" data-testid="preview-cast">
                        <Time time={c.callTime} anchor={sheet.crewCall} />
                        <td className={`${td} ${rule} font-bold break-words`}>{c.actorName || '—'}</td>
                        <td className={`${td} ${rule} break-words`}>{c.characterName || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Linked>
          </>
        )}

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t-2 border-black px-4 py-2.5 text-[11.5px] sm:px-5">
          {sheet.hospital ? (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <HospitalIcon size={14} />
              <span className="font-black tracking-[0.08em] uppercase">Nearest hospital (24 h):</span>
              <span className="min-w-0">{sheet.hospital}</span>
            </span>
          ) : (
            <span className="text-black/55">Tiny Call Sheet</span>
          )}
          <span className="text-black/55">All times local · sorted by time</span>
        </footer>
      </div>
    </article>
  )
}
