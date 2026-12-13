import { useCallback, useEffect, useState } from 'react'
import { buildShareUrl, readSheetFromSearch, SHARE_PARAM } from '../lib/shareUrl'
import type { CallSheet } from '../lib/types'

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the legacy path */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}

/**
 * Reads a call sheet from `?sheet=` once on load (so a shared link opens straight into
 * that sheet with no backend), then cleans the URL so later refreshes use localStorage.
 */
export function useCallSheetUrlState() {
  const [sharedSheet] = useState<CallSheet | null>(() =>
    typeof window === 'undefined' ? null : readSheetFromSearch(window.location.search),
  )
  const [hadShareParam] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has(SHARE_PARAM),
  )

  useEffect(() => {
    if (!hadShareParam) return
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete(SHARE_PARAM)
      window.history.replaceState(window.history.state, '', url.toString())
    } catch {
      /* non-fatal */
    }
  }, [hadShareParam])

  const copyShareLink = useCallback(async (sheet: CallSheet) => {
    const url = buildShareUrl(sheet)
    const copied = await copyText(url)
    return { url, copied }
  }, [])

  return {
    sharedSheet,
    /** true if the URL carried a sheet param that could not be decoded */
    invalidShareLink: hadShareParam && !sharedSheet,
    copyShareLink,
  }
}
