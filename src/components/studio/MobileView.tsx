import { formatDate, mapsUrl, telUrl } from '../../lib/format'
import type { CardId } from '../../lib/guideSteps'
import { buildTimeline, type TimelineItem } from '../../lib/timeline'
import { formatTime, isNextDay } from '../../lib/timeSort'
import { isSheetEmpty, type CallSheet } from '../../lib/types'
import { CoffeeIcon, FilmIcon, HospitalIcon, MapPinIcon, PhoneIcon, UserIcon } from '../icons'
import { Button } from '../ui'

const LABEL: Record<TimelineItem['kind'], { en: string; ml: string }> = {
  crew: { en: 'Crew call', ml: 'ക്രൂ കോൾ' },
  lunch: { en: 'Lunch break', ml: 'ലഞ്ച് ബ്രേക്ക്' },
  scene: { en: 'Scene', ml: 'സീൻ' },
  cast: { en: 'Cast call', ml: 'ആർട്ടിസ്റ്റ്' },
}

/**
 * Phones, "View Sheet": the crew member at 6 AM. Call time first and huge, then where, then one
 * chronological list of everything happening today. Tapping a row jumps to editing it.
 */
export function MobileView({
  sheet,
  onEdit,
  onLoadSample,
}: {
  sheet: CallSheet
  onEdit: (card: CardId, rowId?: string) => void
  onLoadSample: () => void
}) {
  const [clock, meridiem] = formatTime(sheet.crewCall, '').split(' ')
  const items = buildTimeline(sheet)
  const where = sheet.locationAddress || sheet.locationName

  return (
    <div className="space-y-4">
      <section aria-label="Shoot day summary" className="overflow-hidden rounded-3xl bg-black text-white">
        <div className="px-5 pt-5 pb-4">
          <p className="text-[11px] font-bold tracking-[0.18em] uppercase">
            General crew call · <span lang="ml" className="tracking-normal">ക്രൂ കോൾ</span>
          </p>
          <p className="mt-1 text-7xl leading-none font-black tracking-tight tabular-nums">
            {clock ? (
              <>
                {clock}
                <span className="ml-1.5 text-2xl font-bold">{meridiem}</span>
              </>
            ) : (
              <span className="text-white/40">--:--</span>
            )}
          </p>
          <p className="mt-3 text-lg font-bold">{formatDate(sheet.shootDate) || <span className="text-white/50">Date not set</span>}</p>
          {sheet.productionTitle && <p className="text-sm text-white/70">{sheet.productionTitle}</p>}
        </div>
        {where ? (
          <a
            href={mapsUrl(where)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-14 items-start gap-3 border-t border-white/25 px-5 py-3 transition-colors hover:bg-white/10"
          >
            <MapPinIcon size={20} className="mt-0.5 shrink-0" />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <span className="block font-bold">{sheet.locationName || sheet.locationAddress}</span>
              {sheet.locationName && sheet.locationAddress && <span className="block text-sm text-white/70">{sheet.locationAddress}</span>}
              <span className="mt-1 inline-block text-xs font-bold underline underline-offset-2">Open in Maps</span>
            </span>
          </a>
        ) : (
          <p className="border-t border-white/25 px-5 py-3 text-sm text-white/60">Location not set</p>
        )}
        {sheet.notes && (
          <p className="border-t border-white/25 px-5 py-3 text-[15px] leading-snug font-bold">
            <span className="block text-[10px] font-black tracking-[0.16em] text-white/70 uppercase">Parking &amp; notes</span>
            {sheet.notes}
          </p>
        )}
      </section>

      {(sheet.contactName || sheet.contactPhone || sheet.hospital) && (
        <section aria-label="Set contacts" className="divide-y divide-black/15 overflow-hidden rounded-3xl border border-black">
          {(sheet.contactName || sheet.contactPhone) &&
            (telUrl(sheet.contactPhone) ? (
              <a href={telUrl(sheet.contactPhone)} className="flex min-h-14 items-center gap-3 px-5 py-3 transition-colors hover:bg-black/[0.04]">
                <PhoneIcon size={20} className="shrink-0" />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block text-[10px] font-black tracking-[0.16em] uppercase">AD / Set contact</span>
                  <span className="block font-bold">{sheet.contactName || sheet.contactPhone}</span>
                  {sheet.contactName && <span className="block text-sm text-black/65 tabular-nums">{sheet.contactPhone}</span>}
                </span>
                <span className="shrink-0 rounded-full border border-black px-3 py-1.5 text-sm font-bold">Call</span>
              </a>
            ) : (
              <p className="flex min-h-14 items-center gap-3 px-5 py-3">
                <PhoneIcon size={20} className="shrink-0" />
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block text-[10px] font-black tracking-[0.16em] uppercase">AD / Set contact</span>
                  <span className="block font-bold">{sheet.contactName}</span>
                  {sheet.contactPhone && <span className="block text-sm text-black/65">{sheet.contactPhone}</span>}
                </span>
              </p>
            ))}
          {sheet.hospital && (
            <a
              href={mapsUrl(sheet.hospital)}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-14 items-center gap-3 px-5 py-3 transition-colors hover:bg-black/[0.04]"
            >
              <HospitalIcon size={20} className="shrink-0" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <span className="block text-[10px] font-black tracking-[0.16em] uppercase">Hospital (24 h)</span>
                <span className="block font-bold">{sheet.hospital}</span>
              </span>
              <span className="shrink-0 rounded-full border border-black px-3 py-1.5 text-sm font-bold">Go</span>
            </a>
          )}
        </section>
      )}

      {isSheetEmpty(sheet) || items.length === 0 ? (
        <div className="rounded-3xl border border-black px-5 py-8 text-center">
          <p className="font-bold">Nothing scheduled yet</p>
          <p lang="ml" className="mt-1 text-sm text-black/60">
            “Edit Details” ടാപ്പ് ചെയ്ത് ഡീറ്റെയിൽസ് ഇട്ടോ.
          </p>
          <Button variant="primary" className="mt-4" onClick={onLoadSample}>
            Load Sample Shoot
          </Button>
        </div>
      ) : (
        <section aria-labelledby="timeline-heading">
          <h2 id="timeline-heading" className="mb-2 px-1 text-sm font-black tracking-wide uppercase">
            Today’s timeline <span lang="ml" className="font-semibold tracking-normal normal-case">· ഇന്നത്തെ പ്ലാൻ</span>
          </h2>
          <ol className="overflow-hidden rounded-3xl border border-black" aria-label="Everything today, in time order">
            {items.map((it) => {
              const card: CardId = it.kind === 'scene' ? 'scenes' : it.kind === 'cast' ? 'cast' : 'basics'
              const strong = it.kind === 'crew' || it.kind === 'lunch'
              return (
                <li key={it.key} className="border-b border-black/15 last:border-0" data-testid="timeline-item" data-kind={it.kind}>
                  <button
                    type="button"
                    onClick={() => onEdit(card, 'id' in it ? it.id : undefined)}
                    className={`flex min-h-16 w-full items-start gap-2.5 px-3.5 py-3 text-left min-[380px]:gap-3 min-[380px]:px-4 transition-colors active:bg-black/10 ${strong ? 'bg-black/[0.04]' : 'hover:bg-black/[0.03]'}`}
                  >
                    <span className="w-[4.4rem] shrink-0 pt-1 text-right text-[15px] leading-tight font-black tabular-nums">
                      {formatTime(it.time)}
                      {it.kind !== 'crew' && isNextDay(it.time, sheet.crewCall) && (
                        <span className="block text-[10px] font-bold tracking-wide text-black/60 uppercase">next day</span>
                      )}
                    </span>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-black max-[359px]:hidden">
                      {it.kind === 'scene' ? <FilmIcon size={16} /> : it.kind === 'cast' ? <UserIcon size={16} /> : it.kind === 'lunch' ? <CoffeeIcon size={16} /> : <span className="text-[10px] font-black">ALL</span>}
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5 [overflow-wrap:anywhere]">
                      {it.kind === 'scene' ? (
                        <>
                          <span className="block font-bold">Sc. {it.sceneNumber || '—'}</span>
                          <span className="block text-sm text-black/70">{it.description || 'No description'}</span>
                        </>
                      ) : it.kind === 'cast' ? (
                        <>
                          <span className="block font-bold">{it.actorName || 'Unnamed'}</span>
                          <span className="block text-sm text-black/70">{it.characterName ? `as ${it.characterName}` : LABEL.cast.en}</span>
                        </>
                      ) : (
                        <>
                          <span className="block font-black tracking-wide uppercase">{LABEL[it.kind].en}</span>
                          <span lang="ml" className="block text-sm text-black/70">{LABEL[it.kind].ml}</span>
                        </>
                      )}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </div>
  )
}
