import { compressToEncodedURIComponent } from 'lz-string'
import { describe, expect, it } from 'vitest'
import { sampleShoot } from './sampleShoot'
import { buildShareUrl, decodeSheet, encodeSheet, readSheetFromSearch } from './shareUrl'

const strip = <T extends { id: string }>(rows: T[]) => rows.map(({ id: _id, ...rest }) => rest)

describe('share URL encoding', () => {
  it('round-trips a full call sheet through the query string', () => {
    const sheet = sampleShoot(new Date(2026, 11, 13))
    const url = buildShareUrl(sheet, { origin: 'https://example.com', pathname: '/' })
    const decoded = readSheetFromSearch(new URL(url).search)
    expect(decoded).not.toBeNull()
    expect({ ...decoded!, scenes: strip(decoded!.scenes), cast: strip(decoded!.cast) }).toEqual({
      ...sheet,
      scenes: strip(sheet.scenes),
      cast: strip(sheet.cast),
    })
  })

  it('opens links made before parking, contact and hospital existed', () => {
    const old = compressToEncodedURIComponent(
      JSON.stringify({ v: 1, t: 'Old', d: '2026-12-14', ln: 'Set', la: '', c: '07:00', s: [['1', 'A', '08:00']], k: [] }),
    )
    const sheet = decodeSheet(old)
    expect(sheet).toMatchObject({ productionTitle: 'Old', notes: '', contactName: '', contactPhone: '', hospital: '' })
    expect(sheet!.scenes).toHaveLength(1)
  })

  it('keeps links reasonably short', () => {
    expect(encodeSheet(sampleShoot()).length).toBeLessThan(1200)
  })

  it('returns null for malformed or tampered links instead of throwing', () => {
    expect(decodeSheet('not-a-real-payload')).toBeNull()
    expect(decodeSheet('')).toBeNull()
    expect(readSheetFromSearch('?other=1')).toBeNull()
  })
})
