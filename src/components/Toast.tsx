import { useEffect } from 'react'

export interface ToastMessage {
  id: number
  text: string
  action?: { label: string; onClick: () => void }
}

/** Bottom toast. On phones it sits above the thumb switcher. */
export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(onDismiss, toast.action ? 6000 : 3800)
    return () => window.clearTimeout(t)
  }, [toast, onDismiss])

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 lg:bottom-6 print:hidden"
    >
      {toast && (
        <div key={toast.id} className="pop-in pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-black py-1.5 pr-1.5 pl-5 text-sm font-medium text-white shadow-[0_12px_30px_-10px_rgba(0,0,0,0.6)]">
          <span className="py-2">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              className="min-h-11 rounded-full bg-white px-4 font-bold text-black transition-transform active:scale-[0.97]"
              onClick={() => {
                toast.action?.onClick()
                onDismiss()
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
