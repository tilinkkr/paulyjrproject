import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'inverse'

/** Pure black and white. Every control steps on hover and presses on click. */
const variants: Record<Variant, string> = {
  primary: 'bg-black text-white border border-black hover:bg-black/85',
  secondary: 'bg-white text-black border border-black hover:bg-black hover:text-white',
  ghost: 'bg-transparent text-black border border-transparent hover:bg-black/[0.06]',
  inverse: 'bg-white text-black border border-white hover:bg-white/90',
}

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: ReactNode
}

/** At least 44px tall: comfortable for thumbs. */
export function Button({ variant = 'secondary', icon, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  )
}

export function IconButton({
  label,
  variant = 'ghost',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: Variant }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-95',
        variants[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

export const inputClass =
  'block w-full min-h-12 rounded-xl border border-black/25 bg-white px-3.5 text-base text-black placeholder:text-black/45 tabular-nums transition-colors hover:border-black/60 focus:border-black focus:outline-none focus:ring-1 focus:ring-black'

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  /** English label (also the accessible name, with the Malayalam line) */
  label: ReactNode
  /** Simple Malayalam label shown with it */
  ml?: string
  /** Marks the field as one of the few required ones */
  need?: boolean
  className?: string
  /** data-guide target id */
  guide?: string
}

/** The label wraps the input, so the accessible name always matches what's on screen. */
export function Field({ label, ml, need, className, guide, ...input }: FieldProps) {
  return (
    <label className={cx('block min-w-0', className)} data-guide={guide}>
      {/* fixed two-line label (English, then Malayalam) so fields side by side always line up */}
      <span className="mb-1.5 block">
        <span className="flex items-center gap-2 text-[13px] font-semibold">
          <span className="min-w-0 truncate">{label}</span>
          {need && (
            <span className="ml-auto shrink-0 rounded-full border border-black px-1.5 text-[10px] leading-4 font-bold tracking-wide uppercase">
              Required
            </span>
          )}
        </span>
        {ml && (
          <span lang="ml" className="block truncate text-[12.5px] leading-5 font-normal text-black/60">
            {ml}
          </span>
        )}
      </span>
      <input className={inputClass} required={need} {...input} />
    </label>
  )
}
