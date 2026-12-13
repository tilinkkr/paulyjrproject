import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import CallSheetApp from '../CallSheetApp'
import { AI_ENDPOINT, parseSceneList } from './aiHelper'
import { mockParseSceneList } from './mockParser'

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'Content-Type': 'application/json' }),
    json: async () => body,
  } as unknown as Response
}

const aiPayload = {
  scenes: [
    { sceneNumber: '2', description: 'EXT. ALLEY', time: '10:30' },
    { sceneNumber: '1', description: 'INT. COFFEE SHOP', time: '8:00 AM' },
  ],
  cast: [{ actorName: 'Maya', characterName: 'Elena', callTime: '07:30' }],
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('parseSceneList (AI helper client)', () => {
  it('posts the text and returns Zod-validated, normalised AI output', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(aiPayload))
    vi.stubGlobal('fetch', fetchMock)

    const result = await parseSceneList('Sc 1 INT. COFFEE SHOP - 8:00 AM')

    expect(fetchMock).toHaveBeenCalledWith(AI_ENDPOINT, expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ text: 'Sc 1 INT. COFFEE SHOP - 8:00 AM' })
    expect(result.source).toBe('ai')
    expect(result.data.scenes[1]).toEqual({ sceneNumber: '1', description: 'INT. COFFEE SHOP', time: '08:00' })
    expect(result.data.cast).toEqual([{ actorName: 'Maya', characterName: 'Elena', callTime: '07:30' }])
  })

  it('rejects a response that does not match the schema and falls back to the local parser', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ scenes: 'oops', cast: null })))
    const result = await parseSceneList('Sc 4 INT. LAB - 9:00 AM')
    expect(result.source).toBe('mock')
    expect(result.notice).toMatch(/schema/i)
    expect(result.data.scenes).toEqual([{ sceneNumber: '4', description: 'INT. LAB', time: '09:00' }])
  })

  it('falls back to mock mode when no API key is configured (501)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: 'not configured' }, 501)))
    const result = await parseSceneList('Sc 1 INT. CAFE - 8 AM')
    expect(result.source).toBe('mock')
    expect(result.notice).toMatch(/no ai key/i)
  })

  it('falls back to mock mode when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    const result = await parseSceneList('Sc 1 INT. CAFE - 8 AM')
    expect(result.source).toBe('mock')
    expect(result.data.scenes).toHaveLength(1)
  })

  it('refuses empty input', async () => {
    await expect(parseSceneList('   ')).rejects.toThrow(/paste a scene list/i)
  })
})

describe('mockParseSceneList', () => {
  it('parses the documented example format', () => {
    expect(
      mockParseSceneList('Sc 1 INT. COFFEE SHOP - 8:00 AM, Sc 2 EXT. ALLEY - 10:30 AM, Cast: Maya as Elena at 7:30 AM'),
    ).toEqual({
      scenes: [
        { sceneNumber: '1', description: 'INT. COFFEE SHOP', time: '8:00 AM' },
        { sceneNumber: '2', description: 'EXT. ALLEY', time: '10:30 AM' },
      ],
      cast: [{ actorName: 'Maya', characterName: 'Elena', callTime: '7:30 AM' }],
    })
  })
})

describe('Paste Notes (AI Fill) drawer, with mocked fetch', () => {
  it('populates scenes and cast in the call sheet without crashing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(aiPayload)))
    window.history.replaceState(null, '', '/#studio')
    const user = userEvent.setup()
    render(<CallSheetApp />)

    await user.click(screen.getByRole('button', { name: /paste notes \(ai fill\)/i }))
    const drawer = within(screen.getByRole('region', { name: /paste notes, ai fill/i }))
    await user.type(drawer.getByLabelText(/your notes/i), 'anything – the model output is mocked')
    await user.click(drawer.getByRole('button', { name: /fill from notes/i }))

    expect(await drawer.findByText(/read by ai/i)).toBeInTheDocument()
    await user.click(drawer.getByRole('button', { name: /add to call sheet/i }))

    const sheet = within(screen.getByRole('article', { name: /call sheet preview/i }))
    const scenes = sheet.getAllByTestId('preview-scene').map((r) => r.textContent)
    expect(scenes[0]).toContain('INT. COFFEE SHOP') // 8:00 AM sorts before 10:30
    expect(scenes[1]).toContain('EXT. ALLEY')
    expect(sheet.getByText('Maya')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Added 2 scenes and 1 cast member')
  })
})
