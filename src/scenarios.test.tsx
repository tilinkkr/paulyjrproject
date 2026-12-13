import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CallSheetApp from './CallSheetApp'
import { STORAGE_KEY } from './hooks/useCallSheet'
import { parseStoredSheet } from './lib/sheetSchema'
import { formatDate } from './lib/format'
import { buildShareUrl, decodeSheet, encodeSheet } from './lib/shareUrl'
import { formatTime, shootMinutes } from './lib/timeSort'
import type { CallSheet } from './lib/types'
import { SCENARIOS, scenario } from './test/scenarios'

/**
 * Five end-to-end checks, each run against the ten mock shoot days in src/test/scenarios.ts
 * (empty, minimal, sample, night shoot, long text, Malayalam, a 30-scene day, all-TBD,
 * cast-only rehearsal and odd characters).
 */

const withoutIds = (s: CallSheet) => ({
  ...s,
  scenes: s.scenes.map(({ id: _id, ...rest }) => rest),
  cast: s.cast.map(({ id: _id, ...rest }) => rest),
})

function openSaved(sheet: CallSheet) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet))
  window.history.replaceState(null, '', '/#studio')
  return render(<CallSheetApp />)
}

const sheetView = () => within(screen.getByRole('article', { name: /call sheet preview/i }))
const phoneView = () => within(document.getElementById('view-panel')!)
const tab = (name: RegExp) => screen.getByRole('tab', { name })
/** the time cell of each row, without the "next day" label */
const rowTime = (row: HTMLElement) => (within(row).getAllByRole('cell')[0].firstChild?.textContent ?? '').trim()
/** "7:30 PM" -> minutes since 00:00, so order can be checked against the crew call */
const toHHMM = (label: string) => {
  const m = /^(\d+):(\d\d) (AM|PM)$/.exec(label)
  if (!m) return ''
  const h = (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0)
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

/** every timed row is in shoot-day order and every TBD comes after the timed ones */
function expectShootOrder(labels: string[], crewCall: string) {
  const mins = labels.map((l) => shootMinutes(toHHMM(l), crewCall))
  const firstTbd = mins.indexOf(null)
  if (firstTbd !== -1) expect(mins.slice(firstTbd).every((m) => m === null)).toBe(true)
  const timed = mins.filter((m): m is number => m !== null)
  expect(timed).toEqual([...timed].sort((a, b) => a - b))
}

describe('Ten mock shoot days', () => {
  it('1. every scenario survives saving, a reload and a share link, field for field', () => {
    for (const { id, sheet } of SCENARIOS) {
      // what localStorage gives back after a reload
      expect(parseStoredSheet(JSON.parse(JSON.stringify(sheet))), id).toEqual(sheet)
      // what a crew member gets from the link
      const decoded = decodeSheet(encodeSheet(sheet))
      expect(decoded, id).not.toBeNull()
      expect(withoutIds(decoded!), id).toEqual(withoutIds(sheet))
    }

    // and the link really opens: on View Sheet, with the shared day on it
    const night = scenario('night').sheet
    window.history.replaceState(null, '', new URL(buildShareUrl(night, { origin: 'http://localhost', pathname: '/' })).search)
    render(<CallSheetApp />)
    expect(tab(/view sheet/i)).toHaveAttribute('aria-selected', 'true')
    expect(sheetView().getByRole('heading', { level: 1 })).toHaveTextContent('Iruttu')
    expect(phoneView().getByText('6:00')).toBeInTheDocument()
  })

  it('2. the sheet and the phone timeline are in shoot-day order on every scenario, night shoots included', () => {
    for (const { id, sheet } of SCENARIOS) {
      const { unmount } = openSaved(sheet)
      const scenes = sheetView().queryAllByTestId('preview-scene').map(rowTime)
      const cast = sheetView().queryAllByTestId('preview-cast').map(rowTime)
      expect(scenes, id).toHaveLength(sheet.scenes.length)
      expect(cast, id).toHaveLength(sheet.cast.length)
      expectShootOrder(scenes, sheet.crewCall)
      expectShootOrder(cast, sheet.crewCall)

      // lunch sits between the scenes around it
      const strip = sheetView().queryAllByTestId(/preview-(scene|lunch)/)
      const lunchAt = strip.findIndex((r) => r.dataset.testid === 'preview-lunch')
      if (lunchAt !== -1) expectShootOrder(strip.map(rowTime).filter((t) => t !== 'TBD'), sheet.crewCall)
      else expect(!sheet.lunchBreak || !sheet.crewCall || sheet.scenes.length === 0, id).toBe(true)

      // the phone timeline: one list, same order rule (an early makeup call may come before crew call)
      const items = screen.queryAllByTestId('timeline-item')
      const labels = items.map((i) => /^(\d{1,2}:\d\d [AP]M|TBD)/.exec(i.textContent ?? '')?.[1] ?? '')
      expectShootOrder(labels, sheet.crewCall)
      if (sheet.crewCall) expect(items.some((i) => i.dataset.kind === 'crew'), id).toBe(true)
      unmount()
      window.localStorage.clear()
    }

    // the night shoot, spelled out: after-midnight scenes come last and say so
    openSaved(scenario('night').sheet)
    const night = sheetView().getAllByTestId(/preview-(scene|lunch)/)
    expect(night.map(rowTime)).toEqual(['7:30 PM', '10:00 PM', '12:00 AM', '12:30 AM', '2:15 AM'])
    expect(night[2]).toHaveAttribute('data-testid', 'preview-lunch')
    expect(night.slice(2).every((r) => /next day/i.test(r.textContent ?? ''))).toBe(true)
    expect(sheetView().getAllByTestId('preview-cast').map(rowTime)).toEqual(['5:00 PM', '11:00 PM', '1:30 AM'])
  })

  it('3. a crew member fills a whole day by hand on a phone, starting on Edit Details', async () => {
    const user = userEvent.setup()
    window.history.replaceState(null, '', '/#studio')
    render(<CallSheetApp />)

    // Edit Details is the first tab and the one that is open
    const tabs = screen.getAllByRole('tab')
    expect(tabs[0]).toHaveTextContent(/edit details/i)
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')

    await user.type(screen.getByLabelText(/^shoot date/i), '2026-12-21')
    await user.type(screen.getByLabelText(/^crew call/i), '18:00')
    await user.type(screen.getByLabelText(/^location/i), 'Kochi Port Trust Wharf')
    await user.click(screen.getByRole('button', { name: /parking, set contact & hospital/i }))
    await user.type(screen.getByLabelText(/^contact phone/i), '+91 90000 00002')
    await user.type(screen.getByLabelText(/^parking & notes/i), 'Park at gate 3')

    const add = async (n: string, t: string, d: string) => {
      await user.click(screen.getByRole('button', { name: /add scene/i }))
      const last = <T,>(xs: T[]) => xs[xs.length - 1]
      await user.type(last(screen.getAllByLabelText(/scene number/i)), n)
      await user.type(last(screen.getAllByLabelText(/scene time/i)), t)
      await user.type(last(screen.getAllByLabelText(/scene description/i)), d)
    }
    await add('40', '00:30', 'INT. CONTAINER – the deal')
    await add('38', '19:30', 'EXT. WHARF – stakeout')

    await user.click(tab(/view sheet/i))
    expect(tab(/view sheet/i)).toHaveAttribute('aria-selected', 'true')
    const phone = phoneView()
    // the three facts, first: call time, date, location
    expect(phone.getByText('6:00')).toBeInTheDocument()
    expect(phone.getByText(formatDate('2026-12-21'))).toBeInTheDocument()
    expect(phone.getByRole('link', { name: /kochi port trust wharf/i })).toHaveAttribute('href', expect.stringContaining('google.com/maps'))
    expect(phone.getByText('Park at gate 3')).toBeInTheDocument()
    expect(phone.getByRole('link', { name: /call/i })).toHaveAttribute('href', 'tel:+919000000002')
    // one timeline: crew call, the evening scene, lunch at midnight, then the 12:30 AM scene
    const kinds = screen.getAllByTestId('timeline-item').map((i) => i.dataset.kind)
    expect(kinds).toEqual(['crew', 'scene', 'lunch', 'scene'])
    expect(screen.getAllByTestId('timeline-item')[3]).toHaveTextContent(/12:30 AM\s*next day/i)
  }, 30_000)

  it('4. odd, long, Malayalam, empty and all-TBD data all render safely and as typed', () => {
    // odd characters: shown as text, never as HTML; a phone with no digits is not a tel: link
    const odd = openSaved(scenario('odd-input').sheet)
    expect(sheetView().getByRole('heading', { level: 1 })).toHaveTextContent('Tom & Jerry <Live> "Remake" 🎬')
    expect(sheetView().getByText(/not bold/).closest('b')).toBeNull()
    expect(document.querySelector('#call-sheet b')).toBeNull()
    expect(document.querySelectorAll('a[href^="tel:"]')).toHaveLength(0)
    expect(screen.getAllByText('ask at gate').length).toBeGreaterThan(0)
    odd.unmount()
    window.localStorage.clear()

    // long text: nothing is dropped or shortened
    const long = scenario('long-text').sheet
    const l = openSaved(long)
    expect(sheetView().getByRole('heading', { level: 1 })).toHaveTextContent(long.productionTitle)
    expect(sheetView().getByText(long.locationAddress)).toBeInTheDocument()
    expect(sheetView().getByTestId('preview-notes')).toHaveTextContent(long.notes)
    expect(phoneView().getByText(long.contactName)).toBeInTheDocument()
    l.unmount()
    window.localStorage.clear()

    // Malayalam everywhere
    const ml = openSaved(scenario('malayalam').sheet)
    expect(sheetView().getByRole('heading', { level: 1 })).toHaveTextContent('കാറ്റ് വഴി')
    expect(sheetView().getAllByTestId('preview-scene').map((r) => r.textContent)).toEqual([
      expect.stringContaining('ബീച്ച്'),
      expect.stringContaining('ചായക്കട'),
    ])
    ml.unmount()
    window.localStorage.clear()

    // all TBD: no crew call means no lunch row, every time says TBD
    const tbd = openSaved(scenario('tbd').sheet)
    expect(sheetView().queryByTestId('preview-lunch')).not.toBeInTheDocument()
    expect(sheetView().getAllByTestId('preview-scene').map(rowTime)).toEqual(['TBD', 'TBD'])
    // and with equal (missing) times, natural scene order decides: 1 before 2
    expect(sheetView().getAllByTestId('preview-scene').map((r) => within(r).getAllByRole('cell')[2].textContent)).toEqual(['1', '2'])
    tbd.unmount()
    window.localStorage.clear()

    // empty: friendly empty states and a way out
    openSaved(scenario('empty').sheet)
    expect(sheetView().getByText('Nothing scheduled yet')).toBeInTheDocument()
    expect(phoneView().getByRole('button', { name: /load sample shoot/i })).toBeInTheDocument()

    // corrupt storage never crashes the app
    window.localStorage.setItem(STORAGE_KEY, '{not json')
    expect(() => render(<CallSheetApp />)).not.toThrow()
  })

  it('5. the 30-scene day keeps its order through remove, undo, an edit and a reload', async () => {
    const user = userEvent.setup()
    const big = scenario('big-day').sheet
    const first = openSaved(big)
    const times = () => sheetView().getAllByTestId('preview-scene').map(rowTime)
    const before = times()
    expect(before).toHaveLength(30)
    expectShootOrder(before, big.crewCall)
    expect(screen.getAllByTestId('preview-cast')).toHaveLength(20)

    // remove one and undo it
    await user.click(screen.getByRole('button', { name: 'Remove scene 29' }))
    expect(times()).toHaveLength(29)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(times()).toEqual(before)

    // move the first scene of the day to the evening: it must drop to the end of the strip
    const firstTime = screen.getAllByLabelText(/scene time/i).find((i) => (i as HTMLInputElement).value === '07:00')!
    await user.clear(firstTime)
    await user.type(firstTime, '21:00')
    expect(times().at(-1)).toBe(formatTime('21:00'))
    expectShootOrder(times(), big.crewCall)

    // reload: the edit was saved and the order holds
    const saved = times()
    first.unmount()
    render(<CallSheetApp />)
    expect(times()).toEqual(saved)
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!).scenes).toHaveLength(30)
  }, 30_000)
})
