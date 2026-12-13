import { describe, expect, it } from 'vitest'
import { compareTimes, formatTime, normalizeTime, sortCast, sortScenes, timeToMinutes } from './timeSort'

const scene = (sceneNumber: string, time: string) => ({ id: sceneNumber, sceneNumber, description: '', time })
const member = (actorName: string, callTime: string) => ({ id: actorName, actorName, characterName: '', callTime })

describe('timeToMinutes', () => {
  it('converts HH:MM to minutes after midnight', () => {
    expect(timeToMinutes('00:00')).toBe(0)
    expect(timeToMinutes('07:00')).toBe(420)
    expect(timeToMinutes('12:30')).toBe(750)
    expect(timeToMinutes('18:00')).toBe(1080)
    expect(timeToMinutes('23:59')).toBe(1439)
  })

  it('returns null for empty, missing or invalid times', () => {
    expect(timeToMinutes('')).toBeNull()
    expect(timeToMinutes(undefined)).toBeNull()
    expect(timeToMinutes(null)).toBeNull()
    expect(timeToMinutes('24:00')).toBeNull()
    expect(timeToMinutes('7pm')).toBeNull()
  })
})

describe('sortScenes', () => {
  it('orders scenes chronologically, not alphabetically ("18:00" after "07:00")', () => {
    const sorted = sortScenes([scene('3', '18:00'), scene('1', '07:00'), scene('2', '12:30')])
    expect(sorted.map((s) => s.time)).toEqual(['07:00', '12:30', '18:00'])
  })

  it('puts scenes with empty or missing times last', () => {
    const sorted = sortScenes([scene('9', ''), scene('4', '12:30'), scene('8', 'garbage'), scene('2', '07:00')])
    expect(sorted.map((s) => s.sceneNumber)).toEqual(['2', '4', '8', '9'])
  })

  it('breaks ties with natural scene-number order (2 < 4A < 10)', () => {
    const sorted = sortScenes([scene('10', '09:00'), scene('4A', '09:00'), scene('2', '09:00')])
    expect(sorted.map((s) => s.sceneNumber)).toEqual(['2', '4A', '10'])
  })

  it('does not mutate the input array', () => {
    const input = [scene('2', '18:00'), scene('1', '07:00')]
    sortScenes(input)
    expect(input.map((s) => s.sceneNumber)).toEqual(['2', '1'])
  })

  it('handles an empty list', () => {
    expect(sortScenes([])).toEqual([])
  })
})

describe('sortCast', () => {
  it('orders cast by call time with missing calls last, ties by name', () => {
    const sorted = sortCast([
      member('Zoe', '18:00'),
      member('Ann', ''),
      member('Bo', '07:00'),
      member('Al', '07:00'),
      member('Cy', '12:30'),
    ])
    expect(sorted.map((c) => c.actorName)).toEqual(['Al', 'Bo', 'Cy', 'Zoe', 'Ann'])
  })
})

describe('compareTimes', () => {
  it('treats two empty times as equal', () => {
    expect(compareTimes('', '')).toBe(0)
  })
})

describe('normalizeTime / formatTime', () => {
  it.each([
    ['8:00 AM', '08:00'],
    ['8am', '08:00'],
    ['10:30 p.m.', '22:30'],
    ['12:00 PM', '12:00'],
    ['12:15 am', '00:15'],
    ['0730', '07:30'],
    ['18:00', '18:00'],
    ['noon', '12:00'],
    ['', ''],
    ['13pm', ''],
    ['soon', ''],
  ])('normalizeTime(%j) -> %j', (input, expected) => {
    expect(normalizeTime(input)).toBe(expected)
  })

  it('formats 24h times for display', () => {
    expect(formatTime('07:00')).toBe('7:00 AM')
    expect(formatTime('12:30')).toBe('12:30 PM')
    expect(formatTime('00:05')).toBe('12:05 AM')
    expect(formatTime('18:00')).toBe('6:00 PM')
    expect(formatTime('')).toBe('TBD')
  })
})
