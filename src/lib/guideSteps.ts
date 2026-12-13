import type { CallSheet } from './types'

export type CardId = 'basics' | 'scenes' | 'cast'

export interface GuideStep {
  id: string
  /** data-guide value of the element to highlight; null for steps with no single target */
  target: string | null
  card: CardId | null
  /** Plain, simple Malayalam: what to fill and why */
  ml: string
  /** Short English line under it, for crews who read English more easily */
  en: string
  required: boolean
  done?: (sheet: CallSheet) => boolean
  /** pickers (date, time): move on by itself once it's filled in. Never for typed text. */
  auto?: boolean
}

export interface RequiredItem {
  id: string
  ml: string
  en: string
  done: (sheet: CallSheet) => boolean
}

/** The only things a call sheet really needs. Everything else is optional. */
export const REQUIRED: RequiredItem[] = [
  { id: 'date', ml: 'ഷൂട്ട് ഡേറ്റ്', en: 'Shoot date', done: (s) => Boolean(s.shootDate) },
  { id: 'crewCall', ml: 'ക്രൂ കോൾ ടൈം', en: 'Crew call time', done: (s) => Boolean(s.crewCall) },
  { id: 'location', ml: 'ലൊക്കേഷൻ', en: 'Location', done: (s) => Boolean(s.locationName.trim()) },
  {
    id: 'scenes',
    ml: 'ഒരു സീനെങ്കിലും',
    en: 'At least one scene',
    done: (s) => s.scenes.some((x) => x.sceneNumber.trim() || x.description.trim()),
  },
]

export const missingRequired = (sheet: CallSheet) => REQUIRED.filter((r) => !r.done(sheet))

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'intro',
    target: null,
    card: 'basics',
    ml: 'തുടങ്ങാം! 4 കാര്യം മാത്രം മതി.',
    en: "Let's start. Only 4 things are needed.",
    required: false,
  },
  {
    id: 'production',
    target: 'production',
    card: 'basics',
    ml: 'പടത്തിന്റെ പേര് ഇട്ടോ. നിർബന്ധമില്ല.',
    en: "The film's name. Optional.",
    required: false,
    done: (s) => Boolean(s.productionTitle.trim()),
  },
  {
    id: 'date',
    target: 'date',
    card: 'basics',
    ml: 'ഷൂട്ട് എന്നാണ്? ഡേറ്റ് എടുക്ക്.',
    en: 'Pick the shoot date.',
    required: true,
    auto: true,
    done: (s) => Boolean(s.shootDate),
  },
  {
    id: 'crewCall',
    target: 'crewCall',
    card: 'basics',
    ml: 'ക്രൂ എത്ര മണിക്ക് എത്തണം?',
    en: 'What time does the crew arrive?',
    required: true,
    auto: true,
    done: (s) => Boolean(s.crewCall),
  },
  {
    id: 'location',
    target: 'location',
    card: 'basics',
    ml: 'ഷൂട്ട് എവിടെയാണ്? സ്ഥലത്തിന്റെ പേര്.',
    en: "Where's the shoot? The place name.",
    required: true,
    done: (s) => Boolean(s.locationName.trim()),
  },
  {
    id: 'address',
    target: 'address',
    card: 'basics',
    ml: 'അഡ്രസ് ഇട്ടാൽ Maps-ൽ വഴി കിട്ടും.',
    en: 'Address, for Maps. Optional.',
    required: false,
    done: (s) => Boolean(s.locationAddress.trim()),
  },
  {
    id: 'lunch',
    target: 'lunch',
    card: 'basics',
    ml: 'ലഞ്ച് ബ്രേക്ക് ഞാൻ ഇട്ടോളാം. വേണ്ടേൽ ഓഫ് ആക്ക്.',
    en: 'Lunch is added 6 h after crew call. Switch off if not needed.',
    required: false,
  },
  {
    id: 'scenes',
    target: 'scenes',
    card: 'scenes',
    ml: '“Add scene” ടാപ്പ് ചെയ്ത് സീനുകൾ ഇട്.',
    en: "Tap “Add scene”. I'll sort them by time.",
    required: true,
    done: (s) => s.scenes.some((x) => x.sceneNumber.trim() || x.description.trim()),
  },
  {
    id: 'cast',
    target: 'cast',
    card: 'cast',
    ml: 'ഇന്ന് വേണ്ട ആർട്ടിസ്റ്റുകളെ ചേർക്ക്.',
    en: "Add today's artists and their call times.",
    required: false,
    done: (s) => s.cast.some((x) => x.actorName.trim()),
  },
  {
    id: 'done',
    target: 'share',
    card: null,
    ml: 'റെഡി! ലിങ്ക് അയക്കാം, അല്ലെങ്കിൽ പ്രിന്റ് എടുക്കാം.',
    en: 'Ready! Share the link or print it.',
    required: false,
  },
]
