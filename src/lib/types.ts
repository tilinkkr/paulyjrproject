export interface Scene {
  id: string
  sceneNumber: string
  description: string
  /** 24-hour "HH:MM", or "" when not scheduled yet */
  time: string
}

export interface CastMember {
  id: string
  actorName: string
  characterName: string
  /** 24-hour "HH:MM", or "" when not set yet */
  callTime: string
}

export interface CallSheet {
  version: 1
  productionTitle: string
  /** ISO date "YYYY-MM-DD" */
  shootDate: string
  locationName: string
  locationAddress: string
  /** General crew call, 24-hour "HH:MM" */
  crewCall: string
  /** Show a suggested lunch break 6 hours after crew call */
  lunchBreak: boolean
  /** Parking and must-know notes (e.g. "Closed set after 4 PM"). Printed bold, right under the location. */
  notes: string
  /** AD / set contact */
  contactName: string
  contactPhone: string
  /** Nearest 24-hour hospital (name and/or address) */
  hospital: string
  scenes: Scene[]
  cast: CastMember[]
}

export type SheetHeader = Pick<
  CallSheet,
  | 'productionTitle'
  | 'shootDate'
  | 'locationName'
  | 'locationAddress'
  | 'crewCall'
  | 'lunchBreak'
  | 'notes'
  | 'contactName'
  | 'contactPhone'
  | 'hospital'
>

export const EMPTY_SHEET: CallSheet = {
  version: 1,
  productionTitle: '',
  shootDate: '',
  locationName: '',
  locationAddress: '',
  crewCall: '',
  lunchBreak: true,
  notes: '',
  contactName: '',
  contactPhone: '',
  hospital: '',
  scenes: [],
  cast: [],
}

export function isSheetEmpty(sheet: CallSheet): boolean {
  return (
    !sheet.productionTitle &&
    !sheet.shootDate &&
    !sheet.locationName &&
    !sheet.locationAddress &&
    !sheet.crewCall &&
    !sheet.notes &&
    !sheet.contactName &&
    !sheet.contactPhone &&
    !sheet.hospital &&
    sheet.scenes.length === 0 &&
    sheet.cast.length === 0
  )
}
