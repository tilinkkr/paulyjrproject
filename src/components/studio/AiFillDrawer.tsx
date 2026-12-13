import { useRef, useState } from 'react'
import { EXAMPLE_SCENE_LIST, parseSceneList, type ParseOutcome } from '../../lib/aiHelper'
import { MAX_INPUT_CHARS, type ParsedSheet } from '../../lib/aiSchema'
import { plural } from '../../lib/format'
import { formatTime } from '../../lib/timeSort'
import { ChevronIcon, SparklesIcon } from '../icons'
import { Button, cx } from '../ui'

/**
 * "Paste Notes (AI Fill)": paste a rough schedule (English or Malayalam notes), review what was
 * found, then add it. The model's answer is schema-checked (Zod) before anything touches the sheet.
 */
export function AiFillDrawer({ onImport }: { onImport: (parsed: ParsedSheet) => void }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<ParseOutcome | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const parse = async () => {
    setError(null)
    if (!text.trim()) {
      setError('Paste your notes first.')
      inputRef.current?.focus()
      return
    }
    setLoading(true)
    try {
      const result = await parseSceneList(text)
      if (!result.data.scenes.length && !result.data.cast.length) {
        setError('No scenes or cast found. Try lines like “Sc 1 INT. CAFE - 8:00 AM”.')
      } else setOutcome(result)
    } catch (err) {
      setError((err as Error)?.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  const add = () => {
    if (!outcome) return
    onImport(outcome.data)
    setOutcome(null)
    setText('')
    setOpen(false)
  }

  const scenes = outcome?.data.scenes ?? []
  const cast = outcome?.data.cast ?? []

  return (
    <section className="rounded-3xl border border-black bg-white" aria-label="Paste notes, AI fill">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="ai-fill-body"
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-14 w-full items-center gap-3 rounded-3xl px-4 text-left transition-colors hover:bg-black/[0.03]"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-black text-white">
          <SparklesIcon size={17} />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-[15px] font-bold">Paste Notes (AI Fill)</span>
          <span className="block text-[13px] text-black/60">Paste a rough schedule and the form fills itself</span>
        </span>
        <ChevronIcon className={cx('shrink-0 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      <div id="ai-fill-body" hidden={!open} className="border-t border-black/15 px-4 pt-3 pb-4">
        {!outcome ? (
          <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <label htmlFor="ai-fill-input" className="text-[13px] font-semibold">
                Your notes <span lang="ml" className="font-normal text-black/60">നിങ്ങളുടെ നോട്ട്സ്</span>
              </label>
              <button
                type="button"
                className="min-h-11 shrink-0 px-2 text-xs font-bold underline underline-offset-2"
                onClick={() => {
                  setText(EXAMPLE_SCENE_LIST)
                  setError(null)
                }}
              >
                Use example
              </button>
            </div>
            <textarea
              id="ai-fill-input"
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_INPUT_CHARS}
              rows={5}
              placeholder={'Sc 1 INT. COFFEE SHOP - 8:00 AM, Sc 2 EXT. ALLEY - 10:30 AM\nCast: Maya as Elena at 7:30 AM'}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'ai-fill-error' : undefined}
              className="block w-full resize-y rounded-xl border border-black/25 px-3 py-2.5 font-mono text-[15px] leading-relaxed placeholder:text-black/45 hover:border-black/60 focus:border-black focus:ring-1 focus:ring-black focus:outline-none"
            />
            {error && (
              <p id="ai-fill-error" role="alert" className="mt-2 text-sm font-bold">
                {error}
              </p>
            )}
            <div className="mt-3 flex justify-end">
              <Button variant="primary" onClick={parse} disabled={loading} icon={<SparklesIcon size={16} />}>
                {loading ? 'Reading your notes…' : 'Fill from notes'}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <p className={cx('rounded-xl border px-3 py-2 text-sm', outcome.source === 'ai' ? 'border-black/20' : 'border-black border-dashed')}>
              <strong>{outcome.source === 'ai' ? 'Read by AI (checked against the form’s schema)' : 'Read by the offline demo parser'}</strong>
              {outcome.notice && <span className="block text-black/60">{outcome.notice}</span>}
            </p>
            <div>
              <h3 className="text-xs font-bold tracking-wide uppercase">Found {plural(scenes.length, 'scene')}</h3>
              <ul className="mt-1 divide-y divide-black/15 rounded-xl border border-black/20">
                {scenes.map((s, i) => (
                  <li key={i} className="flex gap-3 px-3 py-2 text-sm">
                    <span className="w-[4.4rem] shrink-0 font-bold tabular-nums">{formatTime(s.time)}</span>
                    <span className="shrink-0 font-black tabular-nums">Sc {s.sceneNumber || '?'}</span>
                    <span className="min-w-0 break-words">{s.description}</span>
                  </li>
                ))}
                {!scenes.length && <li className="px-3 py-2 text-sm text-black/55">None</li>}
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold tracking-wide uppercase">Found {plural(cast.length, 'cast member')}</h3>
              <ul className="mt-1 divide-y divide-black/15 rounded-xl border border-black/20">
                {cast.map((c, i) => (
                  <li key={i} className="flex gap-3 px-3 py-2 text-sm">
                    <span className="w-[4.4rem] shrink-0 font-bold tabular-nums">{formatTime(c.callTime)}</span>
                    <span className="font-bold">{c.actorName}</span>
                    {c.characterName && <span className="text-black/60">as {c.characterName}</span>}
                  </li>
                ))}
                {!cast.length && <li className="px-3 py-2 text-sm text-black/55">None</li>}
              </ul>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setOutcome(null)}>
                Back
              </Button>
              <Button variant="primary" onClick={add}>
                Add to call sheet
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
