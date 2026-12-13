# Tiny Call Sheet

**Live:** https://call-sheet-murex.vercel.app

A small, no-login call sheet for a single shoot day, made for Malayalam film sets. It answers the three questions people ask on set: **what time**, **where**, and **what's being shot**.

- **Home section:** one cinematic black-to-white screen with a single *Make a call sheet* button and five 3D clapperboard mascots ("Clappy") idling below. They drift slowly, blink, glance around, tap a foot, and sometimes clap or wave. Hover makes one wave and a click makes it clap. They pause off-screen and stand still with reduced motion.
- **Clappy the guide:** *Make a call sheet* asks, in plain spoken Malayalam with English underneath, whether you'd like help. Saying yes sends Clappy into the form. It draws itself in with the sketch-to-3d pencil reveal, then walks you through the 4 required things (date, crew call, location, one scene) and the optional ones, one field at a time. Each field it talks about is ringed, and Clappy claps when you fill it in. It never covers the form or the sheet: on desktop it lives in its own lane between them, and on phones it sits inside the guide card and the field scrolls into the clear area above it. *Help* starts it again.
- **Language:** buttons are English. Field hints, the guide and headings are also given in everyday Malayalam, the way crews talk (shoot, location, artist, lunch break stay in English).
- **Colour:** the app is pure black and white. Only the home mascots are coloured.

- **Shoot day header:** date, location name and address, and general crew call (shown big and first). Optional *Parking, set contact & hospital* fields: notes print bold in a shaded box under the location, and the AD phone and hospital show as `tel:` and Maps links on phones.
- **Scenes and cast:** add, edit and remove them. The sheet always shows them **sorted by time** (unscheduled items go last). Night shoots work: times are sorted from the crew call, so anything more than 4 hours before it counts as after midnight (crew call 6 PM puts a 1:30 AM scene after the 11 PM one, marked *next day*), while an early makeup call an hour before crew call still comes first.
- **Phone first:** a sticky top bar shows only the date and a CALL badge. A floating *Edit Details / View Sheet* pill sits at the bottom. **Edit Details comes first** and is where the studio opens; only a shared link opens on *View Sheet*, because the person receiving it just needs to read it. *View Sheet* is a black hero card (call time, date, location; the location opens Maps) and one chronological timeline. Long names, addresses and Malayalam wrap instead of being cut off. Tap targets are at least 44px and at least 8px apart. Checked at 320, 360, 375 and 414px (see *Mock scenarios* below). On desktop (`lg`) the guided editor (42%: three numbered cards) sits next to a live A4 sheet on a light grey desk (58%). Clicking a part of the sheet opens its card, and focusing a card outlines its part of the sheet.
- **Quick reuse:** locations you used before show as one-tap chips. A lunch-break marker sits 6 hours after crew call by default, and you can switch it off.
- **Autosave:** everything is saved to `localStorage` through a `useLocalStorage` hook that can't crash. If storage is blocked, full or corrupt, the app keeps working in memory.
- **Copy share link:** the whole sheet is compressed into `?sheet=…` (lz-string). Opening the link loads the sheet with no backend and lands on *Preview Sheet*.
- **Print / Save PDF:** prints only the call sheet, with no buttons or forms. The sheet follows a professional call-sheet layout: a three-column header (AD contact; title, date and a big general crew call; set address, first shot and lunch), the AD's note centred under it, then a ruled timeline from crew call through lunch with a *Scene* box on each row, the cast table, and the nearest hospital in the footer. Both tables share one fixed time column, so every time lines up down the page. The sample shoot fits one A4 page. The PDF file name defaults to the production title and date.
- **Paste Notes (AI Fill):** a drawer at the top of the editor. It turns rough notes into scene and cast rows using Zod-typed Structured Outputs (Groq or OpenAI), with an offline demo parser when no key is set.
- **Load Sample Shoot:** one click loads a sample day, entered out of order on purpose, so you can try sorting, sharing and printing straight away. Removing an item, clearing the sheet or replacing it with the sample can all be undone.

## Run locally

Requires Node 20+ (built and tested on Node 22).

```bash
npm install
npm run dev      # http://localhost:5173
npm run test     # Vitest + React Testing Library (62 tests)
npm run build    # tsc -b + vite build -> dist/
```

### Optional: real AI parsing

```bash
cp .env.example .env
# set GROQ_API_KEY=gsk_...   (optional: GROQ_MODEL, default openai/gpt-oss-20b)
# or  OPENAI_API_KEY=sk-...  (optional: OPENAI_MODEL, default gpt-4o-mini); Groq wins when both are set
npm run dev
```

The key is **only read on the server**: by a Vite dev middleware locally and by `api/parse-scenes.ts` on Vercel. It is never given a `VITE_` prefix, so it is never put into the browser bundle. With no key, the endpoint returns `501` and the helper quietly switches to the local demo parser. A line in the drawer says which parser ran.

## How it's built

| Concern | Where |
| --- | --- |
| State | `useReducer`-style reducer (`src/hooks/useCallSheet.ts`) whose state lives in `useLocalStorage`. No external state library. |
| Persistence | `src/hooks/useLocalStorage.ts`: `try/catch` around every `getItem`/`setItem`/`JSON.parse`, a schema-validated read, and cross-tab sync |
| Share links | `src/lib/shareUrl.ts` + `src/hooks/useCallSheetUrlState.ts`: compact tuples, lz-string, `URLSearchParams`, Zod re-validation, URL cleaned after load |
| Sorting | `src/lib/timeSort.ts`: `HH:MM` → minutes, missing times last, natural scene-number tie-break (2 < 4A < 10) |
| Print | `print:hidden` on everything except `#call-sheet`, plus `@page` margins in `src/index.css` |
| Routing | `src/hooks/useHashRoute.ts`: home and `#studio`, so the browser Back button returns home. A share link opens the studio. |
| 3D mascot | `src/three/character.ts`: procedural three.js model (physical materials with clearcoat, vertex-colour gradients, rig) and `pose()` with idle, wave, point, clap and cheer. `src/three/parade.ts`: the home lineup on one WebGL canvas, paused off-screen, about 40 fps. `src/three/guide.ts`: the guide. All three are lazy-loaded, with an SVG fallback when WebGL isn't available. |
| Sketch reveal | `src/vendor/sketch-to-3d/`: a trimmed copy of [dannystuart/sketch-to-3d](https://github.com/dannystuart/sketch-to-3d) (MIT, licence kept), with a `mono` black-ink palette added |
| Guide | `src/lib/guideSteps.ts` (steps, Malayalam and English text, what counts as done), `src/components/guide/GuideLayer.tsx` (ask dialog, placement, highlight, moods) |
| AI fill | `src/lib/aiSchema.ts` (Zod schema shared by client and server), `server/parseScenes.ts` (AI SDK `generateText` + `Output.object({ schema })`), `src/lib/aiHelper.ts` (client `safeParse` + fallbacks) |

**AI safety:** the model's reply is never regex-matched or `JSON.parse`d as free text. The Zod schema is sent to the model as a strict JSON Schema (Structured Outputs; on Groq, `structuredOutputs` + `strictJsonSchema`), the AI SDK checks the result, and the client checks it again with `ParsedSheetSchema.safeParse` before it reaches state. Times are then normalised to `HH:MM`. The offline demo parser only reads the user's own pasted text, and its output goes through the same schema.

## Tests

| File | Covers |
| --- | --- |
| `src/lib/timeSort.test.ts` | chronological order (`07:00`, `12:30`, `18:00`), empty and invalid times last, tie-breaks, time normalising and formatting |
| `src/hooks/useLocalStorage.test.ts` | `renderHook` + `act`: read, write, functional updates, corrupt JSON, `QuotaExceededError` on write, blocked `getItem`, `skipInitialRead`, `remove()` |
| `src/CallSheetApp.test.tsx` | home → Malayalam help question → guide steps (a field marks its step done) or straight to the form; typing a shoot day, scenes and cast with `userEvent` and checking the sheet is in time order; lunch marker placed by time and switchable; recent-location chip; undo; sample shoot; reload from storage; share link |
| `src/lib/timeline.test.ts` | lunch 6 hours after crew call (wraps midnight), one timeline interleaving crew, cast, scenes and lunch |
| `src/lib/aiHelper.test.tsx` | `fetch` mocked with `vi.fn()`: valid AI output is checked and imported through the AI Fill drawer; bad schema, `501` and network errors fall back to the demo parser |
| `src/lib/shareUrl.test.ts` | encode/decode round trip, link length, broken links return `null`, links made before the optional set-info fields still open |
| `src/scenarios.test.tsx` | the five scenario tests below, each run against the ten mock shoot days |

### The five scenario tests (`src/scenarios.test.tsx`)

| # | Test | What it proves |
| --- | --- | --- |
| 1 | Every scenario survives saving, a reload and a share link | All 10 mock days come back field for field from `localStorage` and from a `?sheet=` link, and the link really opens on *View Sheet*. This caught a real bug: a 33-character phone number was **wiped** on reload because the saved-data schema rejected long fields instead of trimming them. |
| 2 | Shoot-day order on every scenario | On the printed sheet and on the phone timeline, every scene, cast call and lunch row is in shoot-day order with TBD last, on all 10 days. The night shoot is spelled out: 7:30 PM, 10 PM, lunch at 12 AM, 12:30 AM, 2:15 AM, with *next day* on the after-midnight rows. |
| 3 | A crew member fills a whole day by hand on a phone | Starts on *Edit Details* (first tab), types the date, crew call, location, phone and notes, adds an after-midnight scene, switches to *View Sheet*, and checks the call time, date and location come first, the Maps and `tel:` links, and the timeline order. |
| 4 | Odd, long, Malayalam, empty and all-TBD data render safely | HTML-looking input stays plain text, a phone with no digits gets no `tel:` link, long text is never shortened, Malayalam shows in every field, all-TBD days get no lunch row and fall back to natural scene order, the empty day has a way out, and corrupt storage doesn't crash the app. |
| 5 | The 30-scene day keeps its order through remove, undo, an edit and a reload | Remove a scene and undo it, move the first scene to 9 PM and watch it drop to the end, reload, and the order and all 30 scenes are still there. |

## Mock scenarios

`src/test/scenarios.ts` holds ten mock shoot days, each built to stress one thing:

| Scenario | Stresses |
| --- | --- |
| `empty` | empty states on every screen |
| `minimal` | only the four required things and one scene |
| `sample` | every field filled, rows entered out of order |
| `night` | crew call 6 PM, scenes and lunch after midnight |
| `long-text` | 80-character title, an address with no spaces, a 300-character scene, long names, a 33-character phone |
| `malayalam` | Malayalam script in every field |
| `big-day` | 30 scenes and 20 cast, duplicate times, scene numbers like 1A and 29A |
| `tbd` | no date, no crew call, no times at all |
| `rehearsal` | cast only, lunch switched off |
| `odd-input` | `<b>`, quotes, `&` and emoji in text; a phone field with no digits |

**Phone layout check.** `src/test/layoutProbe.ts` is a dev-only probe (nothing in the app imports it). In the dev server console:

```js
localStorage.setItem('tiny-call-sheet:v1', JSON.stringify((await import('/src/test/scenarios.ts')).scenario('long-text').sheet))
// reload, then:
await (await import('/src/test/layoutProbe.ts')).gridProbe()
```

For *Edit Details* (every card opened) and *View Sheet*, it measures every grid and flex container in the top bar, editor, sheet view and bottom switcher. It reports any child that spills past its container's content box, any two children that overlap, text that is clipped, and tap targets under 44px or closer than 8px. All 10 scenarios were run at 320, 360, 375 and 414px wide. There are no spills, overlaps or small targets. What it found and what was fixed:
- **Location row:** the *Open in Maps* label squeezed the location into a narrow column, and long addresses were cut off. The label now sits under the address, which wraps.
- **Contact and hospital rows:** names were cut off with "…". They now wrap.
- **Phone timeline:** long rows had their time floating in the middle. Times are now top-aligned, and below 360px the small kind icons are hidden to give the text room.
- **Top bar:** the date was cut to "Tue,…". It now shows a short date ("Tue, Dec 22"), and below 360px the CALL word is screen-reader only.
- **Spacing:** the share and print icons, Help and Clear, *Use example* and the notes box, and the bin buttons beside the time inputs were all under 8px apart. They are now 8 to 12px apart.

## Deploy

The app is a static SPA (`dist/`). Only the optional AI endpoint needs a server.

**Vercel (recommended, includes the AI endpoint)**
1. Import the repo. Vercel detects Vite (build `npm run build`, output `dist`).
2. `api/parse-scenes.ts` is deployed as a Vercel Function automatically.
3. Optional: add `GROQ_API_KEY` (or `OPENAI_API_KEY`) and the matching model variable under *Project → Settings → Environment Variables*.

**Netlify**
- Build command `npm run build`, publish directory `dist`.
- The `/api` route isn't deployed there, so the AI helper runs in demo-parser mode. To get real AI parsing, wrap `handleParseScenes` from `server/parseScenes.ts` in a Netlify Function and redirect `/api/*` to it.

**GitHub Pages**
```bash
BASE_PATH=/<repo-name>/ npm run build   # project site; omit for user/org sites
```
Publish `dist/`, for example with the `actions/deploy-pages` workflow. Static hosting means the AI helper uses demo-parser mode.

> Share links point at whatever origin they were created on, so create them from the deployed URL.

## Notes and limits

- Opening a share link replaces the sheet saved in that browser (there is one sheet per browser). The previous sheet isn't kept.
- The 3D mascots need WebGL. Without it, a flat SVG Clappy stands in and everything else works the same.
- Times are stored as 24-hour `HH:MM` and shown as `h:mm AM/PM` in the viewer's locale. Overnight shoots past midnight sort as early-morning times.

## How AI coding tools were used

This project was built with **Claude Code** (an agentic coding assistant), working from a phased product, UX, architecture and testing brief. The assistant set up the project, wrote the code and tests, ran `vitest` and `tsc`/`vite build` until they passed, and checked the app in a real browser at phone (375px) and desktop (1280px) widths. That browser check covered the sample load, AI-helper fallback, share-link round trip and print-CSS ordering. A person stayed responsible for scope, design choices and review. As with any AI-assisted code, read it before relying on it in production.
