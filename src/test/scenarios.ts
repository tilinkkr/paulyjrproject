import { sampleShoot } from '../lib/sampleShoot'
import { EMPTY_SHEET, type CallSheet, type CastMember, type Scene } from '../lib/types'

/**
 * Ten mock shoot days that stress different parts of the app. Used by the scenario tests and for
 * manual phone checks: in the dev server's console run
 *   const { SCENARIOS } = await import('/src/test/scenarios.ts')
 * and load one with localStorage.setItem('tiny-call-sheet:v1', JSON.stringify(SCENARIOS[3].sheet)).
 */
export interface Scenario {
  id: string
  title: string
  /** what it is meant to break */
  stresses: string
  sheet: CallSheet
}

const scene = (id: string, sceneNumber: string, time: string, description: string): Scene => ({ id, sceneNumber, time, description })
const actor = (id: string, actorName: string, characterName: string, callTime: string): CastMember => ({ id, actorName, characterName, callTime })
const sheet = (patch: Partial<CallSheet>): CallSheet => ({ ...EMPTY_SHEET, ...patch })

const pad = (n: number) => String(n).padStart(2, '0')

export const SCENARIOS: Scenario[] = [
  {
    id: 'empty',
    title: 'Brand-new visitor',
    stresses: 'empty states on every screen, nothing to sort',
    sheet: sheet({}),
  },
  {
    id: 'minimal',
    title: 'Only the four required things',
    stresses: 'a sheet with one scene and no optional fields',
    sheet: sheet({
      shootDate: '2026-12-20',
      crewCall: '07:00',
      locationName: 'Vagamon',
      scenes: [scene('m1', '1', '08:00', 'EXT. HILLTOP – sunrise')],
    }),
  },
  {
    id: 'sample',
    title: 'The sample shoot',
    stresses: 'every field filled, scenes and cast entered out of order',
    sheet: { ...sampleShoot(new Date(2026, 11, 19)) },
  },
  {
    id: 'night',
    title: 'Night shoot past midnight',
    stresses: 'times after midnight must come after the evening ones, lunch at midnight',
    sheet: sheet({
      productionTitle: 'Iruttu',
      shootDate: '2026-12-21',
      crewCall: '18:00',
      locationName: 'Kochi Port Trust Wharf',
      locationAddress: 'Willingdon Island, Kochi',
      scenes: [
        scene('n1', '41', '02:15', 'EXT. WHARF – the boat comes in'),
        scene('n2', '38', '19:30', 'EXT. WHARF – stakeout begins'),
        scene('n3', '40', '00:30', 'INT. CONTAINER – the deal'),
        scene('n4', '39', '22:00', 'EXT. GATE – guard change'),
      ],
      cast: [
        actor('nc1', 'Joju M.', 'Inspector Mathew', '23:00'),
        actor('nc2', 'Rima K.', 'Sara', '17:00'),
        actor('nc3', 'Lal V.', 'Boat owner', '01:30'),
      ],
    }),
  },
  {
    id: 'long-text',
    title: 'Very long text everywhere',
    stresses: 'wrapping: long title, unbroken address, 300-character scenes, long names',
    sheet: sheet({
      productionTitle: 'Oru Vadakkan Selfie Part Two: The Extremely Long Working Title Nobody Agreed On',
      shootDate: '2026-12-22',
      crewCall: '05:45',
      locationName: 'KOCHUKAROTTU MOOZHOOR (P.O) KOTTAYAM, Moozhoor - Karimbani Road, Kochukarottu house',
      locationAddress: 'KOCHUKAROTTU-MOOZHOOR(P.O)-KOTTAYAM-MOOZHOOR-KARIMBANI-ROAD-KOCHUKAROTTU-HOUSE-NEAR-THE-OLD-CHURCH',
      notes: 'Generator truck parks behind the church hall. No vehicles on the paddy field bund. Closed set from 2 PM, phones off, drone permit copy with the production manager at all times.',
      contactName: 'Sreekumar Balakrishnan Nair (Chief Associate Director)',
      contactPhone: '+91 98470 12345 / +91 94470 54321',
      hospital: 'Caritas Hospital, Thellakom, Kottayam (casualty open 24 hours, ask for Dr. Varghese)',
      scenes: [
        scene('l1', '112A-pt2', '06:30', 'INT. ANCESTRAL HOUSE – NADUMITTAM – The whole family gathers around the courtyard as the rain starts, the grandmother tells the story of the lost temple jewel while the children argue in the background and the camera slowly cranes up over the roof tiles'.slice(0, 300)),
        scene('l2', '7', '09:15', 'Supercalifragilisticexpialidocious_unbroken_string_with_no_spaces_at_all_to_test_wrapping_on_small_screens'),
      ],
      cast: [actor('lc1', 'Maximilian Alexander Thekkekarottu Varghese', 'The Grandmother’s Second Cousin From Dubai', '06:00')],
    }),
  },
  {
    id: 'malayalam',
    title: 'Everything in Malayalam',
    stresses: 'Malayalam script in every field (taller glyphs, different line breaks)',
    sheet: sheet({
      productionTitle: 'കാറ്റ് വഴി',
      shootDate: '2026-12-23',
      crewCall: '06:00',
      locationName: 'ഫോർട്ട് കൊച്ചി ബീച്ച്',
      locationAddress: 'ബീച്ച് റോഡ്, ഫോർട്ട് കൊച്ചി, എറണാകുളം',
      notes: 'വണ്ടികൾ പരേഡ് ഗ്രൗണ്ടിൽ മാത്രം പാർക്ക് ചെയ്യുക.',
      contactName: 'അനന്ദ് (അസോസിയേറ്റ്)',
      contactPhone: '+91 90000 00001',
      hospital: 'താലൂക്ക് ആശുപത്രി, ഫോർട്ട് കൊച്ചി',
      scenes: [
        scene('ml1', '5', '10:00', 'ചായക്കട – ആദ്യ കൂടിക്കാഴ്ച'),
        scene('ml2', '3', '07:30', 'ബീച്ച് – രാവിലെ മഴ'),
      ],
      cast: [actor('mlc1', 'നിഷ', 'അമ്മു', '06:30'), actor('mlc2', 'അരുൺ', 'രഘു', '09:00')],
    }),
  },
  {
    id: 'big-day',
    title: 'Huge day: 30 scenes, 20 cast',
    stresses: 'long lists, duplicate times, natural scene order (2 < 4A < 10)',
    sheet: sheet({
      productionTitle: 'Thiruvizha',
      shootDate: '2026-12-24',
      crewCall: '06:00',
      locationName: 'Thrissur Pooram Grounds',
      scenes: Array.from({ length: 30 }, (_, i) =>
        scene(`b${i}`, i % 7 === 0 ? `${i + 1}A` : String(30 - i), `${pad(7 + Math.floor(i / 3))}:${pad((i % 3) * 15)}`, `Festival crowd setup ${i + 1}`),
      ),
      cast: Array.from({ length: 20 }, (_, i) => actor(`bc${i}`, `Artist ${20 - i}`, `Role ${i + 1}`, `${pad(6 + (i % 6))}:${i % 2 ? '30' : '00'}`)),
    }),
  },
  {
    id: 'tbd',
    title: 'Plans not fixed yet',
    stresses: 'no date, no crew call, every time missing: TBD everywhere, lunch has nothing to hang on',
    sheet: sheet({
      productionTitle: 'Untitled Ad Film',
      locationName: 'Studio floor 2, Chitranjali',
      scenes: [scene('t1', '2', '', 'Product close-ups'), scene('t2', '1', '', 'Wide shot, family at table')],
      cast: [actor('tc1', 'Child artist', 'Kid', ''), actor('tc2', 'Anu', 'Mother', '')],
    }),
  },
  {
    id: 'rehearsal',
    title: 'Rehearsal day: cast only, lunch off',
    stresses: 'no scenes at all, lunch switched off',
    sheet: sheet({
      productionTitle: 'Nadakam',
      shootDate: '2026-12-26',
      crewCall: '09:00',
      lunchBreak: false,
      locationName: 'Kerala Sangeetha Nataka Akademi Hall',
      locationAddress: 'Chembukkavu, Thrissur',
      cast: [
        actor('r1', 'Sudhi', 'Kunjan', '10:00'),
        actor('r2', 'Ammini', 'Paru', '09:30'),
        actor('r3', 'Babu', 'Velu', '10:00'),
        actor('r4', 'Asha', 'Janu', '11:15'),
      ],
    }),
  },
  {
    id: 'odd-input',
    title: 'Odd characters and a phone with no number',
    stresses: 'HTML-looking text, emoji, a phone field with no digits (no tel: link)',
    sheet: sheet({
      productionTitle: 'Tom & Jerry <Live> "Remake" 🎬',
      shootDate: '2026-12-27',
      crewCall: '12:00',
      locationName: 'Lulu Mall, Edappally 🛍️',
      notes: 'Shoot only before mall opens <10 AM>! No "crowd" shots without permission & release forms.',
      contactName: 'Production desk',
      contactPhone: 'ask at gate',
      scenes: [scene('o1', '#1', '12:30', '<b>not bold</b> & stays as plain text 🎥')],
      cast: [actor('oc1', 'O’Brien-Nair', 'Café owner ☕', '12:00')],
    }),
  },
]

export const scenario = (id: string): Scenario => {
  const s = SCENARIOS.find((x) => x.id === id)
  if (!s) throw new Error(`No scenario ${id}`)
  return s
}
