import { ArrowIcon, FilmIcon } from '../icons'
import { MascotParade } from './MascotParade'

interface HomeHeroProps {
  hasSheet: boolean
  onStart: () => void
  onSecondary: () => void
}

/** The one home section: plain white, one message, one main button, and the mascots standing right under it. */
export function HomeHero({ hasSheet, onStart, onSecondary }: HomeHeroProps) {
  return (
    <section aria-labelledby="home-title" className="flex min-h-svh flex-col bg-white text-black">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8">
        <span className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-lg bg-black text-white">
            <FilmIcon size={19} />
          </span>
          <span className="text-[15px] font-extrabold tracking-tight">Tiny Call Sheet</span>
        </span>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-6 text-center sm:px-8">
        <h1
          id="home-title"
          lang="ml"
          className="enter-up font-display text-[2.6rem] leading-[1.15] font-extrabold tracking-tight sm:text-6xl lg:text-[4.2rem]"
        >
          കോൾ ഷീറ്റ് ഇനി എളുപ്പം.
        </h1>
        <p className="enter-up mt-3 max-w-xl text-base text-black/65 [animation-delay:100ms] sm:text-lg">
          Crew call, location, scenes and cast on one sheet your whole unit can open on their phones.
        </p>

        <div className="enter-up mt-7 flex w-full max-w-md flex-col gap-3 [animation-delay:180ms] sm:w-auto sm:max-w-none sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onStart}
            className="group inline-flex min-h-14 items-center justify-center gap-3 rounded-full bg-black px-7 text-white transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <span className="text-[17px] font-bold">Make a call sheet</span>
            <ArrowIcon size={20} className="transition-transform duration-200 group-hover:translate-x-1" />
          </button>
          <button
            type="button"
            onClick={onSecondary}
            className="inline-flex min-h-14 items-center justify-center rounded-full border border-black/25 px-7 text-[16px] font-semibold transition-colors duration-150 hover:border-black active:scale-[0.97]"
          >
            {hasSheet ? 'Open my sheet' : 'See a sample sheet'}
          </button>
        </div>

        {/* the cast of mascots, standing together right under the buttons */}
        <div className="enter-up relative mt-4 h-[230px] w-full max-w-[760px] [animation-delay:260ms] sm:h-[280px]">
          <MascotParade />
        </div>
      </div>
    </section>
  )
}
