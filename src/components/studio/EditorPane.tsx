import { useEffect, useState, type ReactNode } from 'react'
import type { CallSheetAction } from '../../hooks/useCallSheet'
import type { SavedLocation } from '../../hooks/useRecentLocations'
import type { ParsedSheet } from '../../lib/aiSchema'
import type { CardId } from '../../lib/guideSteps'
import { REQUIRED } from '../../lib/guideSteps'
import { makeId } from '../../lib/id'
import { lunchTime } from '../../lib/timeline'
import { formatTime } from '../../lib/timeSort'
import { isSheetEmpty, type CallSheet } from '../../lib/types'
import { CheckIcon, ChevronIcon, HelpIcon, PlusIcon, ResetIcon, TrashIcon } from '../icons'
import { Button, Field, IconButton, cx } from '../ui'
import { AiFillDrawer } from './AiFillDrawer'
import { SavedIndicator } from './TopBar'

export interface JumpRequest {
  card: CardId
  rowId?: string
  nonce: number
}

interface EditorPaneProps {
  sheet: CallSheet
  dispatch: (action: CallSheetAction) => void
  open: Record<CardId, boolean>
  onToggle: (id: CardId) => void
  onActive: (id: CardId) => void
  jump: JumpRequest | null
  storageOk: boolean
  recent: SavedLocation[]
  onRemember: (loc: SavedLocation) => void
  onHelp: () => void
  onLoadSample: () => void
  onClear: () => void
  onRemoved: (label: string, snapshot: CallSheet) => void
  onImport: (parsed: ParsedSheet) => void
}

const Sr = ({ children }: { children: string }) => <span className="sr-only">{children}</span>

function Card({
  id,
  n,
  title,
  ml,
  status,
  done,
  open,
  onToggle,
  onActive,
  action,
  children,
}: {
  id: CardId
  n: number
  title: string
  ml: string
  status: string
  done: boolean
  open: boolean
  onToggle: (id: CardId) => void
  onActive: (id: CardId) => void
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={`card-${id}`} aria-labelledby={`card-${id}-title`} onFocusCapture={() => onActive(id)} className="rounded-3xl border border-black bg-white">
      <div className="flex items-center gap-1 pr-2">
        <h2 id={`card-${id}-title`} className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`card-${id}-body`}
            onClick={() => onToggle(id)}
            className="flex min-h-16 w-full items-center gap-3 rounded-3xl px-4 text-left transition-colors hover:bg-black/[0.03]"
          >
            <span
              className={cx(
                'flex size-8 shrink-0 items-center justify-center rounded-full border border-black text-sm font-black',
                done && 'bg-black text-white',
              )}
              aria-hidden="true"
            >
              {done ? <CheckIcon size={15} /> : n}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block text-[16px] font-bold">{title}</span>
              <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px] text-black/60">
                <span lang="ml">{ml}</span>
                <span aria-hidden="true">·</span>
                <span>{status}</span>
              </span>
            </span>
            <ChevronIcon className={cx('shrink-0 transition-transform duration-200', open && 'rotate-180')} />
          </button>
        </h2>
        {open && action}
      </div>
      <div id={`card-${id}-body`} hidden={!open} className="border-t border-black/15 p-4">
        {children}
      </div>
    </section>
  )
}

export function EditorPane(p: EditorPaneProps) {
  const { sheet, dispatch } = p
  const [focusId, setFocusId] = useState<string | null>(null)
  const hasSetInfo = Boolean(sheet.notes || sheet.contactName || sheet.contactPhone || sheet.hospital)
  const [moreOpen, setMoreOpen] = useState<boolean | null>(null) // null: follow whether there is any set info
  const showMore = moreOpen ?? hasSetInfo

  // Jump here from the preview or the phone timeline: open the card, focus the row (or the first field).
  useEffect(() => {
    if (!p.jump) return
    const id = window.setTimeout(() => {
      const scope = document.getElementById(p.jump!.rowId ? `row-${p.jump!.rowId}` : `card-${p.jump!.card}-body`)
      scope?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      scope?.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true })
    }, 40)
    return () => window.clearTimeout(id)
  }, [p.jump])

  const header = (patch: Partial<CallSheet>) => dispatch({ type: 'updateHeader', patch })
  const addScene = () => {
    const id = makeId()
    dispatch({ type: 'addScene', scene: { id, sceneNumber: '', description: '', time: '' } })
    setFocusId(id)
  }
  const addCast = () => {
    const id = makeId()
    dispatch({ type: 'addCast', member: { id, actorName: '', characterName: '', callTime: '' } })
    setFocusId(id)
  }

  const basicsNeeded = REQUIRED.filter((r) => r.id !== 'scenes')
  const basicsDone = basicsNeeded.filter((r) => r.done(sheet)).length
  const lunch = lunchTime({ ...sheet, lunchBreak: true })
  const otherRecent = p.recent.filter((r) => r.name.toLowerCase() !== sheet.locationName.trim().toLowerCase()).slice(0, 4)
  const remember = () => p.onRemember({ name: sheet.locationName, address: sheet.locationAddress })

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="lg:hidden">
          <SavedIndicator ok={p.storageOk} />
        </span>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" icon={<HelpIcon size={18} />} onClick={p.onHelp} className="lg:hidden">
            Help
          </Button>
          <Button variant="ghost" icon={<ResetIcon size={16} />} onClick={p.onClear} disabled={isSheetEmpty(sheet)}>
            Clear
          </Button>
        </div>
      </div>

      <AiFillDrawer onImport={p.onImport} />

      {/* stays until the first scene or person, so typing the basics never makes the form jump */}
      {sheet.scenes.length === 0 && sheet.cast.length === 0 && (
        <div className="flex flex-col gap-3 rounded-3xl bg-black p-5 text-white sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="font-bold">First time here? See a finished sheet.</p>
            <p lang="ml" className="mt-0.5 text-sm text-white/75">
              ഒരു സാമ്പിൾ തുറന്ന് നോക്കിക്കോ. പിന്നെ അത് ക്ലിയർ ചെയ്ത് നിങ്ങളുടേത് ഇടാം.
            </p>
          </div>
          <Button variant="inverse" onClick={p.onLoadSample}>
            Load Sample Shoot
          </Button>
        </div>
      )}

      <Card
        id="basics"
        n={1}
        title="Shoot Day Basics"
        ml="ഷൂട്ട് ഡീറ്റെയിൽസ്"
        status={basicsDone === basicsNeeded.length ? 'All set' : `${basicsDone} of ${basicsNeeded.length} required`}
        done={basicsDone === basicsNeeded.length}
        open={p.open.basics}
        onToggle={p.onToggle}
        onActive={p.onActive}
      >
        <div className="grid grid-cols-2 gap-4">
          <Field
            className="col-span-2"
            guide="production"
            label="Production"
            ml="പടത്തിന്റെ പേര്"
            value={sheet.productionTitle}
            placeholder="e.g. Kaattu Vazhi"
            maxLength={120}
            onChange={(e) => header({ productionTitle: e.target.value })}
          />
          <Field
            className="col-span-2 sm:col-span-1"
            guide="date"
            need
            label="Shoot date"
            ml="ഷൂട്ട് എന്നാണ്?"
            type="date"
            value={sheet.shootDate}
            onChange={(e) => header({ shootDate: e.target.value })}
          />
          <Field
            className="col-span-2 sm:col-span-1"
            guide="crewCall"
            need
            label="Crew call"
            ml="ക്രൂ എത്ര മണിക്ക് എത്തണം?"
            type="time"
            value={sheet.crewCall}
            onChange={(e) => header({ crewCall: e.target.value })}
          />
          <div className="col-span-2">
            <Field
              guide="location"
              need
              label="Location"
              ml="ഷൂട്ട് എവിടെയാണ്?"
              value={sheet.locationName}
              placeholder="e.g. Fort Kochi Beach"
              maxLength={200}
              onChange={(e) => header({ locationName: e.target.value })}
              onBlur={remember}
            />
            {otherRecent.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Recent locations">
                <span className="text-xs font-semibold text-black/60">
                  Used before <span lang="ml">· മുമ്പ് കൊടുത്തത്</span>
                </span>
                {otherRecent.map((loc) => (
                  <button
                    key={loc.name}
                    type="button"
                    onClick={() => header({ locationName: loc.name, locationAddress: loc.address })}
                    className="min-h-11 max-w-full truncate rounded-full border border-black/30 px-3.5 text-sm font-semibold transition-colors hover:border-black hover:bg-black hover:text-white active:scale-[0.97]"
                    title={loc.address || loc.name}
                  >
                    {loc.name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Field
            className="col-span-2"
            guide="address"
            label="Address"
            ml="അഡ്രസ് (Maps-ൽ വഴി കാണാൻ)"
            value={sheet.locationAddress}
            placeholder="Street, town"
            autoComplete="street-address"
            maxLength={300}
            onChange={(e) => header({ locationAddress: e.target.value })}
            onBlur={remember}
          />
          <div className="col-span-2">
            <button
              type="button"
              aria-expanded={showMore}
              aria-controls="set-info"
              onClick={() => setMoreOpen(!showMore)}
              className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-dashed border-black/35 px-4 text-left text-[14px] font-semibold transition-colors hover:border-black"
            >
              <span>
                Parking, set contact &amp; hospital <span className="font-normal text-black/55">· optional</span>
              </span>
              <ChevronIcon className={cx('shrink-0 transition-transform duration-200', showMore && 'rotate-180')} />
            </button>
            <div id="set-info" hidden={!showMore} className="mt-3 grid grid-cols-2 gap-4">
              <Field
                className="col-span-2"
                label="Parking & notes"
                ml="പാർക്കിംഗ്, ശ്രദ്ധിക്കേണ്ട കാര്യങ്ങൾ"
                value={sheet.notes}
                placeholder="e.g. Park at Parade Ground. Closed set after 4 PM."
                maxLength={300}
                onChange={(e) => header({ notes: e.target.value })}
              />
              <Field
                className="col-span-2 sm:col-span-1"
                label="AD / set contact"
                ml="ആരെ വിളിക്കണം"
                value={sheet.contactName}
                placeholder="e.g. Anand (1st AD)"
                maxLength={80}
                autoComplete="off"
                onChange={(e) => header({ contactName: e.target.value })}
              />
              <Field
                className="col-span-2 sm:col-span-1"
                label="Contact phone"
                ml="ഫോൺ നമ്പർ"
                type="tel"
                inputMode="tel"
                value={sheet.contactPhone}
                placeholder="+91 …"
                maxLength={40}
                autoComplete="off"
                onChange={(e) => header({ contactPhone: e.target.value })}
              />
              <Field
                className="col-span-2"
                label="Nearest hospital (24 h)"
                ml="അടുത്തുള്ള ആശുപത്രി"
                value={sheet.hospital}
                placeholder="Name and area"
                maxLength={200}
                onChange={(e) => header({ hospital: e.target.value })}
              />
            </div>
          </div>
          <div data-guide="lunch" className="col-span-2 flex items-center gap-3 rounded-2xl border border-black/15 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p id="lunch-label" className="text-[14px] font-semibold">
                Lunch break marker <span lang="ml" className="font-normal text-black/60">ലഞ്ച് ബ്രേക്ക്</span>
              </p>
              <p className="text-[13px] text-black/60 tabular-nums">
                {sheet.crewCall ? `${formatTime(lunch)} · 6 hours after crew call` : 'Set the crew call to see the time'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sheet.lunchBreak}
              aria-labelledby="lunch-label"
              onClick={() => header({ lunchBreak: !sheet.lunchBreak })}
              className="flex min-h-11 shrink-0 items-center"
            >
              <span className={cx('relative h-7 w-12 rounded-full border border-black transition-colors', sheet.lunchBreak ? 'bg-black' : 'bg-white')}>
                <span
                  className={cx(
                    'absolute top-0.5 size-[22px] rounded-full border border-black transition-transform duration-200',
                    sheet.lunchBreak ? 'translate-x-[21px] bg-white' : 'translate-x-0.5 bg-black',
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </Card>

      <Card
        id="scenes"
        n={2}
        title="What We’re Shooting"
        ml="ഇന്ന് എടുക്കുന്ന സീനുകൾ"
        status={sheet.scenes.length ? `${sheet.scenes.length} ${sheet.scenes.length === 1 ? 'scene' : 'scenes'}` : 'Required · add at least one'}
        done={REQUIRED.find((r) => r.id === 'scenes')!.done(sheet)}
        open={p.open.scenes}
        onToggle={p.onToggle}
        onActive={p.onActive}
      >
        <div data-guide="scenes" className="space-y-3">
          {sheet.scenes.map((scene, i) => (
            <div key={scene.id} id={`row-${scene.id}`} className="rounded-2xl border border-black/20 p-3">
              <div className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-end gap-x-3 gap-y-2">
                <Field
                  label={<>Scene <Sr>number</Sr></>}
                  ml="നമ്പർ"
                  value={scene.sceneNumber}
                  placeholder={String(i + 1)}
                  maxLength={20}
                  autoFocus={scene.id === focusId}
                  onChange={(e) => dispatch({ type: 'updateScene', id: scene.id, patch: { sceneNumber: e.target.value } })}
                />
                <Field
                  label={<><Sr>Scene</Sr> Time</>}
                  ml="സമയം"
                  type="time"
                  value={scene.time}
                  onChange={(e) => dispatch({ type: 'updateScene', id: scene.id, patch: { time: e.target.value } })}
                />
                <IconButton
                  label={`Remove scene ${scene.sceneNumber || i + 1}`}
                  onClick={() => {
                    p.onRemoved(`Scene ${scene.sceneNumber || i + 1} removed`, sheet)
                    dispatch({ type: 'removeScene', id: scene.id })
                  }}
                >
                  <TrashIcon />
                </IconButton>
              </div>
              <Field
                className="mt-2"
                label={<><Sr>Scene</Sr> Description</>}
                ml="സീൻ ചുരുക്കത്തിൽ"
                value={scene.description}
                placeholder="INT. TEA SHOP – Raghu meets Ammu"
                maxLength={300}
                onChange={(e) => dispatch({ type: 'updateScene', id: scene.id, patch: { description: e.target.value } })}
              />
            </div>
          ))}
          <Button variant={sheet.scenes.length ? 'secondary' : 'primary'} icon={<PlusIcon />} onClick={addScene} className="w-full">
            Add scene
          </Button>
        </div>
      </Card>

      <Card
        id="cast"
        n={3}
        title="Who’s Needed"
        ml="ഇന്ന് വേണ്ട ആർട്ടിസ്റ്റുകൾ"
        status={sheet.cast.length ? `${sheet.cast.length} ${sheet.cast.length === 1 ? 'person' : 'people'}` : 'Optional'}
        done={sheet.cast.some((c) => c.actorName.trim())}
        open={p.open.cast}
        onToggle={p.onToggle}
        onActive={p.onActive}
      >
        <div data-guide="cast" className="space-y-3">
          {sheet.cast.map((member, i) => (
            <div key={member.id} id={`row-${member.id}`} className="rounded-2xl border border-black/20 p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-2">
                <Field
                  label={<>Actor <Sr>name</Sr></>}
                  ml="ആർട്ടിസ്റ്റിന്റെ പേര്"
                  value={member.actorName}
                  placeholder="e.g. Anjali Menon"
                  maxLength={120}
                  autoComplete="off"
                  autoFocus={member.id === focusId}
                  onChange={(e) => dispatch({ type: 'updateCast', id: member.id, patch: { actorName: e.target.value } })}
                />
                <IconButton
                  label={`Remove ${member.actorName || `cast member ${i + 1}`}`}
                  onClick={() => {
                    p.onRemoved(`${member.actorName || 'Cast member'} removed`, sheet)
                    dispatch({ type: 'removeCast', id: member.id })
                  }}
                >
                  <TrashIcon />
                </IconButton>
              </div>
              <div className="mt-2 grid grid-cols-[minmax(0,1fr)_8.5rem] gap-3">
                <Field
                  label={<>Character <Sr>name</Sr></>}
                  ml="ക്യാരക്ടർ"
                  value={member.characterName}
                  placeholder="e.g. Ammu"
                  maxLength={120}
                  autoComplete="off"
                  onChange={(e) => dispatch({ type: 'updateCast', id: member.id, patch: { characterName: e.target.value } })}
                />
                <Field
                  label={<>Call <Sr>time</Sr></>}
                  ml="എപ്പോ എത്തണം"
                  type="time"
                  value={member.callTime}
                  onChange={(e) => dispatch({ type: 'updateCast', id: member.id, patch: { callTime: e.target.value } })}
                />
              </div>
            </div>
          ))}
          <Button variant="secondary" icon={<PlusIcon />} onClick={addCast} className="w-full">
            Add cast
          </Button>
        </div>
      </Card>
    </div>
  )
}
