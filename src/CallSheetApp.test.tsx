import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import CallSheetApp from './CallSheetApp'
import { STORAGE_KEY } from './hooks/useCallSheet'
import { encodeSheet } from './lib/shareUrl'
import { sampleShoot } from './lib/sampleShoot'

const last = <T,>(items: T[]) => items[items.length - 1]

/** Open the studio directly (what "No thanks" or a bookmark does). */
function renderStudio() {
  window.history.replaceState(null, '', '/#studio')
  return render(<CallSheetApp />)
}

function preview() {
  return within(screen.getByRole('article', { name: /call sheet preview/i }))
}

function previewRows(testId: string) {
  return preview()
    .getAllByTestId(testId)
    .map((row) => within(row).getAllByRole('cell').map((cell) => cell.textContent))
}

const modeTab = (name: RegExp) => screen.getByRole('tab', { name })

async function addScene(user: ReturnType<typeof userEvent.setup>, number: string, time: string, description: string) {
  await user.click(screen.getByRole('button', { name: /add scene/i }))
  // The new row's scene-number field is focused automatically.
  expect(last(screen.getAllByLabelText(/scene number/i))).toHaveFocus()
  await user.type(last(screen.getAllByLabelText(/scene number/i)), number)
  if (time) await user.type(last(screen.getAllByLabelText(/scene time/i)), time)
  await user.type(last(screen.getAllByLabelText(/scene description/i)), description)
}

async function addCast(user: ReturnType<typeof userEvent.setup>, actor: string, character: string, time: string) {
  await user.click(screen.getByRole('button', { name: /add cast/i }))
  await user.type(last(screen.getAllByLabelText(/actor name/i)), actor)
  await user.type(last(screen.getAllByLabelText(/character name/i)), character)
  await user.type(last(screen.getAllByLabelText(/call time/i)), time)
}

describe('Home section and Clappy the guide', () => {
  it('starts on the home section with one clear action', () => {
    render(<CallSheetApp />)
    expect(screen.getByRole('heading', { level: 1, name: /കോൾ ഷീറ്റ് ഇനി എളുപ്പം/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /make a call sheet/i })).toBeInTheDocument()
    expect(screen.queryByRole('article', { name: /call sheet preview/i })).not.toBeInTheDocument()
  })

  it('asks in Malayalam whether you want help, then walks you through the required fields', async () => {
    const user = userEvent.setup()
    render(<CallSheetApp />)
    await user.click(screen.getByRole('button', { name: /make a call sheet/i }))

    const ask = screen.getByRole('dialog', { name: 'ഹായ്, ഞാൻ ക്ലാപ്പി!' })
    expect(ask).toHaveTextContent(/do you need help using the call sheet/i)
    await user.click(within(ask).getByRole('button', { name: 'Yes, guide me' }))

    expect(window.location.hash).toBe('#studio')
    const guide = within(screen.getByRole('complementary', { name: /clappy’s guide/i }))
    expect(guide.getByText('1/10', { exact: false })).toBeInTheDocument()
    // the intro counts the four things that must be filled
    expect(guide.getByText('0/4 ready')).toBeInTheDocument()

    await user.click(guide.getByRole('button', { name: 'Next' }))
    await user.click(guide.getByRole('button', { name: 'Next' }))
    expect(guide.getByText(/pick the shoot date/i)).toBeInTheDocument()

    // filling the field in marks the step done
    await user.type(screen.getByLabelText(/^shoot date/i), '2026-12-14')
    expect(guide.getByText('Done')).toBeInTheDocument()

    await user.click(guide.getByRole('button', { name: /close the guide/i }))
    expect(screen.getByRole('status')).toHaveTextContent(/guide closed/i)
  })

  it('goes straight to the form when you say no', async () => {
    const user = userEvent.setup()
    render(<CallSheetApp />)
    await user.click(screen.getByRole('button', { name: /make a call sheet/i }))
    await user.click(screen.getByRole('button', { name: /no thanks/i }))
    expect(window.location.hash).toBe('#studio')
    expect(screen.queryByRole('complementary', { name: /clappy’s guide/i })).not.toBeInTheDocument()
    expect(modeTab(/edit details/i)).toHaveAttribute('aria-selected', 'true')
  })

  it('opens a finished sample from the home section', async () => {
    const user = userEvent.setup()
    render(<CallSheetApp />)
    await user.click(screen.getByRole('button', { name: /see a sample sheet/i }))
    expect(previewRows('preview-scene')).toHaveLength(5)
    // "see" means the finished sheet, not the form
    expect(modeTab(/view sheet/i)).toHaveAttribute('aria-selected', 'true')
  })
})

describe('Call sheet studio', () => {
  it('opens a blank sheet on Edit Details with an empty-state preview', () => {
    renderStudio()
    expect(modeTab(/edit details/i)).toHaveAttribute('aria-selected', 'true')
    expect(preview().getByText(/nothing scheduled yet/i)).toBeInTheDocument()
    expect(screen.getAllByText(/saved in browser/i).length).toBeGreaterThan(0)
  })

  it('builds a shoot day, scenes and cast, and shows them in time order in the preview', async () => {
    const user = userEvent.setup()
    renderStudio()

    await user.type(screen.getByLabelText(/^production/i), 'Night Owls')
    await user.type(screen.getByLabelText(/^shoot date/i), '2026-12-14')
    await user.type(screen.getByLabelText(/^crew call/i), '06:30')
    await user.type(screen.getByLabelText(/^location/i), 'Pier 39 Warehouse')

    const header = within(preview().getByRole('banner'))
    expect(header.getByText('Night Owls')).toBeInTheDocument()
    expect(header.getByText('6:30')).toBeInTheDocument()
    expect(preview().getByText('Pier 39 Warehouse')).toBeInTheDocument()

    await addScene(user, '12', '18:00', 'EXT. ROOFTOP – sunset')
    await addScene(user, '3', '07:00', 'INT. DINER – breakfast')
    await addScene(user, '99', '', 'Pickup shot, time TBD')
    await addScene(user, '7', '11:30', 'INT. OFFICE – late morning')

    expect(previewRows('preview-scene')).toEqual([
      ['7:00 AM', 'INT. DINER – breakfast', '3'],
      ['11:30 AM', 'INT. OFFICE – late morning', '7'],
      ['6:00 PM', 'EXT. ROOFTOP – sunset', '12'],
      ['TBD', 'Pickup shot, time TBD', '99'],
    ])

    await addCast(user, 'Jon Okafor', 'Detective Hale', '09:45')
    await addCast(user, 'Maya Reyes', 'Elena', '07:30')
    expect(previewRows('preview-cast')).toEqual([
      ['7:30 AM', 'Maya Reyes', 'Elena'],
      ['9:45 AM', 'Jon Okafor', 'Detective Hale'],
    ])

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    expect(stored.crewCall).toBe('06:30')
    expect(stored.scenes).toHaveLength(4)
    expect(stored.cast).toHaveLength(2)
  }, 20_000)

  it('marks lunch 6 hours after crew call, in time order, and it can be switched off', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.type(screen.getByLabelText(/^crew call/i), '07:00')
    await addScene(user, '1', '12:00', 'Before lunch')
    await addScene(user, '2', '14:00', 'After lunch')

    const rows = preview().getAllByTestId(/preview-(scene|lunch)/).map((r) => r.dataset.testid)
    expect(rows).toEqual(['preview-scene', 'preview-lunch', 'preview-scene'])
    expect(preview().getByTestId('preview-lunch')).toHaveTextContent('1:00 PM')

    await user.click(screen.getByRole('switch', { name: /lunch break marker/i }))
    expect(preview().queryByTestId('preview-lunch')).not.toBeInTheDocument()
  })

  it('offers a location used before as a one-tap chip', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.type(screen.getByLabelText(/^location/i), 'Fort Kochi Beach')
    await user.tab() // leaving the field remembers it
    await user.clear(screen.getByLabelText(/^location/i))
    await user.click(within(screen.getByLabelText('Recent locations')).getByRole('button', { name: 'Fort Kochi Beach' }))
    expect(screen.getByLabelText(/^location/i)).toHaveValue('Fort Kochi Beach')
  })

  it('removes a scene and can undo it', async () => {
    const user = userEvent.setup()
    renderStudio()
    await addScene(user, '1', '08:00', 'INT. CAFE')
    await user.click(screen.getByRole('button', { name: 'Remove scene 1' }))
    expect(preview().queryAllByTestId('preview-scene')).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(preview().getAllByTestId('preview-scene')).toHaveLength(1)
  })

  it('loads the sample shoot in one click, sorted, and shows the sheet', async () => {
    const user = userEvent.setup()
    renderStudio()
    await user.click(screen.getAllByRole('button', { name: /load sample shoot/i })[0])
    expect(modeTab(/view sheet/i)).toHaveAttribute('aria-selected', 'true')
    const times = previewRows('preview-scene').map((r) => r[0])
    expect(times).toEqual(['8:00 AM', '9:45 AM', '11:15 AM', '3:30 PM', '5:40 PM'])
    // the phone view shows one timeline, earliest first
    const kinds = screen.getAllByTestId('timeline-item').map((i) => i.dataset.kind)
    expect(kinds[0]).toBe('crew')
    expect(kinds).toContain('lunch')
  })

  it('restores the sheet from localStorage on reload', async () => {
    const user = userEvent.setup()
    const { unmount } = renderStudio()
    await addScene(user, '4', '10:00', 'Saved scene')
    unmount()
    renderStudio()
    // your own sheet reopens on Edit Details (the first tab); only shared links open on the sheet
    expect(modeTab(/edit details/i)).toHaveAttribute('aria-selected', 'true')
    expect(preview().getByText('Saved scene')).toBeInTheDocument()
  })

  it('hydrates from a shared ?sheet= link, opens on the sheet, and cleans the URL', () => {
    const shared = sampleShoot(new Date(2026, 11, 13))
    window.history.replaceState(null, '', `/?sheet=${encodeSheet(shared)}`)
    render(<CallSheetApp />)
    expect(modeTab(/view sheet/i)).toHaveAttribute('aria-selected', 'true')
    expect(within(preview().getByRole('banner')).getByText(shared.productionTitle)).toBeInTheDocument()
    expect(window.location.search).toBe('')
    expect(screen.getByRole('status')).toHaveTextContent(/opened a shared call sheet/i)
  })
})
