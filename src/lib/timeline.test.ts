import { describe, expect, it } from 'vitest'
import { addMinutes, buildTimeline, lunchTime } from './timeline'
import { EMPTY_SHEET, type CallSheet } from './types'

const sheet = (patch: Partial<CallSheet>): CallSheet => ({ ...EMPTY_SHEET, ...patch })

describe('addMinutes / lunchTime', () => {
  it('adds minutes and wraps past midnight', () => {
    expect(addMinutes('06:30', 360)).toBe('12:30')
    expect(addMinutes('21:00', 240)).toBe('01:00')
    expect(addMinutes('', 60)).toBe('')
  })

  it('puts lunch 6 hours after crew call, only when switched on', () => {
    expect(lunchTime({ crewCall: '07:00', lunchBreak: true })).toBe('13:00')
    expect(lunchTime({ crewCall: '07:00', lunchBreak: false })).toBe('')
    expect(lunchTime({ crewCall: '', lunchBreak: true })).toBe('')
  })
})

describe('buildTimeline', () => {
  it('interleaves crew call, cast, scenes and lunch by time; untimed last', () => {
    const items = buildTimeline(
      sheet({
        crewCall: '07:00',
        lunchBreak: true,
        scenes: [
          { id: 's1', sceneNumber: '4', description: 'Late', time: '15:00' },
          { id: 's2', sceneNumber: '1', description: 'First', time: '08:00' },
          { id: 's3', sceneNumber: '9', description: 'No time', time: '' },
        ],
        cast: [
          { id: 'c1', actorName: 'Anju', characterName: 'Ammu', callTime: '08:00' },
          { id: 'c2', actorName: 'Ravi', characterName: 'Raghu', callTime: '07:00' },
        ],
      }),
    )
    expect(items.map((i) => i.key)).toEqual(['crew', 'cast-c2', 'cast-c1', 'scene-s2', 'lunch', 'scene-s1', 'scene-s3'])
  })

  it('leaves lunch out when switched off', () => {
    expect(buildTimeline(sheet({ crewCall: '07:00', lunchBreak: false })).map((i) => i.kind)).toEqual(['crew'])
  })
})
