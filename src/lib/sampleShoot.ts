import { makeId } from './id'
import type { CallSheet } from './types'

function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** A realistic one-day shoot, deliberately entered out of order so the time sorting is visible. */
export function sampleShoot(today: Date = new Date()): CallSheet {
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
  return {
    version: 1,
    productionTitle: 'Kaattu Vazhi',
    shootDate: isoDate(tomorrow),
    locationName: 'Fort Kochi Beach & Tea Shop',
    locationAddress: 'Beach Road, Fort Kochi, Kochi, Kerala',
    crewCall: '06:30',
    lunchBreak: true,
    notes: 'Unit vehicles park at Parade Ground only. Closed set at the tea shop after 4 PM.',
    contactName: 'Anand (1st AD)',
    contactPhone: '+91 90000 00000',
    hospital: 'Govt. Taluk Hospital, Fort Kochi',
    scenes: [
      { id: makeId(), sceneNumber: '14', description: 'EXT. BEACH – Ammu finds the old letter', time: '15:30' },
      { id: makeId(), sceneNumber: '3', description: 'INT. TEA SHOP – Morning argument, rain on the shutters', time: '08:00' },
      { id: makeId(), sceneNumber: '7A', description: 'INT. TEA SHOP KITCHEN – Raghu hides the envelope', time: '11:15' },
      { id: makeId(), sceneNumber: '5', description: 'INT. TEA SHOP – Counter, first meeting', time: '09:45' },
      { id: makeId(), sceneNumber: '22', description: 'EXT. JETTY – Last ferry leaves (golden hour)', time: '17:40' },
    ],
    cast: [
      { id: makeId(), actorName: 'Arun Das', characterName: 'Raghu', callTime: '09:00' },
      { id: makeId(), actorName: 'Nisha P.', characterName: 'Ammu', callTime: '06:45' },
      { id: makeId(), actorName: 'Thomas K.', characterName: 'Ferryman', callTime: '15:00' },
      { id: makeId(), actorName: 'Sreeja K.', characterName: 'Tea shop owner', callTime: '07:15' },
    ],
  }
}
