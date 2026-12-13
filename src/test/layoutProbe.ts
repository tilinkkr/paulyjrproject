/**
 * Dev-only layout probe for phone checks (not bundled: nothing in the app imports it).
 * In the dev server console:  const { probe } = await import('/src/test/layoutProbe.ts'); await probe()
 * Reports, for View Sheet and Edit Details: sideways scroll, elements past the screen edge, and
 * tap targets under 44px.
 */
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

function clipped(el: Element): boolean {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p)
    if (/(hidden|auto|scroll|clip)/.test(o.overflowX)) return p.getBoundingClientRect().right <= innerWidth + 0.5
  }
  return false
}

function measure() {
  const W = innerWidth
  const out: string[] = []
  for (const el of document.querySelectorAll<HTMLElement>('body *')) {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue
    if (el.closest('.sr-only,[aria-hidden="true"],canvas,svg')) continue
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    if ((r.right > W + 0.5 || r.left < -0.5) && !clipped(el)) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} [${Math.round(r.left)}..${Math.round(r.right)}] "${(el.textContent ?? '').trim().slice(0, 30)}"`)
  }
  const small = [...document.querySelectorAll<HTMLElement>('a[href],button,input,select,textarea,[role="switch"]')]
    .filter((e) => {
      if (!e.offsetParent || e.closest('.sr-only')) return false
      const r = e.getBoundingClientRect()
      return r.width > 0 && Math.min(r.height, e.tagName === 'A' && getComputedStyle(e).display === 'inline' ? 44 : r.height) < 44
    })
    .map((e) => `${(e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.tagName).trim().slice(0, 28)}:${Math.round(e.getBoundingClientRect().height)}`)
  return { sideScroll: document.documentElement.scrollWidth > W, outside: [...new Set(out)].slice(0, 8), smallTaps: [...new Set(small)].slice(0, 8) }
}

export async function probe() {
  const result: Record<string, ReturnType<typeof measure>> = {}
  for (const [mode, name] of [['view', /view sheet/i], ['edit', /edit details/i]] as const) {
    const tab = [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => name.test(t.textContent ?? ''))
    tab?.click()
    await frame()
    if (mode === 'edit') {
      // open every collapsed card and the optional section so all fields are measured
      document.querySelectorAll<HTMLButtonElement>('#edit-pane button[aria-expanded="false"]').forEach((b) => b.click())
      await frame()
    }
    result[mode] = measure()
  }
  return { width: innerWidth, ...result }
}

const label = (el: Element) => {
  const id = el.id ? `#${el.id}` : ''
  const aria = el.getAttribute('aria-label')
  const txt = (aria || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  return `${el.tagName.toLowerCase()}${id} "${txt}"`
}
const visible = (el: HTMLElement) => {
  if (el.closest('.sr-only,[hidden]')) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}

/**
 * Pixel checks for every grid and flex container in the phone UI (top bar, edit pane, view panel,
 * mode switcher): a child past its container's content box, two children overlapping, text clipped
 * inside its box, and tap targets under 44px or closer than 8px. Each grid's computed columns are
 * listed too, so the layout at this width can be read off.
 */
export function gridReport() {
  const roots = ['header', '#edit-pane', '#view-panel', 'nav[aria-label="Switch view"]']
    .map((s) => document.querySelector<HTMLElement>(s))
    .filter((r): r is HTMLElement => !!r && visible(r))
  const problems: string[] = []
  const grids: string[] = []
  let containers = 0
  for (const root of roots) {
    for (const box of [root, ...root.querySelectorAll<HTMLElement>('*')]) {
      if (!visible(box) || box.closest('svg')) continue
      const cs = getComputedStyle(box)
      const isGrid = cs.display.includes('grid')
      if (!isGrid && !cs.display.includes('flex')) continue
      containers++
      const r = box.getBoundingClientRect()
      const inner = {
        left: r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
        right: r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight),
      }
      const scrolls = /(auto|scroll)/.test(cs.overflowX)
      const kids = [...box.children].filter(
        (k): k is HTMLElement => k instanceof HTMLElement && visible(k) && !/(absolute|fixed)/.test(getComputedStyle(k).position),
      )
      if (isGrid && kids.length) grids.push(`${label(box)} cols=[${cs.gridTemplateColumns}] gap=${cs.columnGap}`)
      const rects = kids.map((k) => k.getBoundingClientRect())
      kids.forEach((k, i) => {
        const kr = rects[i]
        const ml = parseFloat(getComputedStyle(k).marginLeft)
        const mr = parseFloat(getComputedStyle(k).marginRight)
        if (!scrolls && (kr.right > inner.right + 0.5 + Math.max(0, -mr) || kr.left < inner.left - 0.5 + Math.min(0, ml)))
          problems.push(`SPILL ${label(k)} [${kr.left.toFixed(1)}..${kr.right.toFixed(1)}] outside ${label(box)} [${inner.left.toFixed(1)}..${inner.right.toFixed(1)}]`)
        for (let j = i + 1; j < kids.length; j++) {
          const o = rects[j]
          const w = Math.min(kr.right, o.right) - Math.max(kr.left, o.left)
          const h = Math.min(kr.bottom, o.bottom) - Math.max(kr.top, o.top)
          if (w > 0.5 && h > 0.5) problems.push(`OVERLAP ${label(k)} × ${label(kids[j])} (${w.toFixed(1)}×${h.toFixed(1)}px) in ${label(box)}`)
        }
      })
    }
    // text cut off inside its own box (ignoring inputs, which scroll, and deliberate one-line truncation)
    for (const el of root.querySelectorAll<HTMLElement>('*')) {
      if (!visible(el) || /^(INPUT|TEXTAREA|SELECT|svg|path|CANVAS)$/i.test(el.tagName)) continue
      const cs = getComputedStyle(el)
      if (cs.overflowX === 'visible' || /(auto|scroll)/.test(cs.overflowX)) continue
      if (el.scrollWidth > el.clientWidth + 1)
        problems.push(`${cs.textOverflow === 'ellipsis' ? 'TRUNCATED' : 'CLIPPED'} ${label(el)} (${el.scrollWidth} > ${el.clientWidth}px)`)
    }
  }
  // tap targets
  const taps = [...document.querySelectorAll<HTMLElement>('header a[href],header button,#edit-pane a[href],#edit-pane button,#edit-pane input,#edit-pane textarea,#edit-pane [role="switch"],#view-panel a[href],#view-panel button,nav button')]
    .filter(visible)
  const tr = taps.map((t) => t.getBoundingClientRect())
  taps.forEach((t, i) => {
    if (tr[i].height < 43.5 && !(t.tagName === 'INPUT' && (t as HTMLInputElement).type === 'checkbox'))
      problems.push(`TAP ${label(t)} is ${tr[i].width.toFixed(0)}×${tr[i].height.toFixed(1)}px`)
    for (let j = i + 1; j < taps.length; j++) {
      const a = tr[i], b = tr[j]
      if (t.contains(taps[j]) || taps[j].contains(t)) continue
      const dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right))
      const dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom))
      if (Math.max(dx, dy) < 8 && !(dx === 0 && dy === 0 && false) && Math.hypot(dx, dy) < 8)
        problems.push(`CLOSE ${label(t)} ↔ ${label(taps[j])} gap ${Math.hypot(dx, dy).toFixed(1)}px`)
    }
  })
  return { width: innerWidth, containers, problems: [...new Set(problems)], grids }
}

/** gridReport for Edit Details (all cards open) and View Sheet. */
export async function gridProbe() {
  const out: Record<string, ReturnType<typeof gridReport>> = {}
  for (const [mode, name] of [['edit', /edit details/i], ['view', /view sheet/i]] as const) {
    ;[...document.querySelectorAll<HTMLElement>('[role="tab"]')].find((t) => name.test(t.textContent ?? ''))?.click()
    await frame()
    if (mode === 'edit') {
      document.querySelectorAll<HTMLButtonElement>('#edit-pane button[aria-expanded="false"]').forEach((b) => b.click())
      await frame()
    }
    out[mode] = gridReport()
  }
  return out
}
