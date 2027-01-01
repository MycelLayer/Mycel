import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CompareRun } from './compare-text'

/**
 * Each insertion and deletion is a stop, so a replacement has two. Start
 * between the last and first stops and wrap in both directions. Position
 * zero means the reader has not visited a change in this comparison yet.
 */
export function useCompareNavigation(runs?: readonly CompareRun[]) {
  const stops = useMemo(() => runs?.flatMap((run, i) => run.kind === 'equal' ? [] : [i]) ?? [], [runs])
  const target = useRef<HTMLModElement>(null)
  const [selection, setSelection] = useState<{ position: number } | null>(null)
  const current = selection?.position ?? 0
  const total = stops.length

  useLayoutEffect(() => setSelection(null), [runs])
  useLayoutEffect(() => {
    const edit = target.current
    edit?.focus()
    return () => edit?.blur()
  }, [selection])

  function move(step: 1 | -1) {
    if (!total) return
    const next = current + step
    // A fresh selection also returns focus to a single edit on repeated visits.
    setSelection({ position: next < 1 ? total : next > total ? 1 : next })
  }

  return { current, total, move, target, activeIndex: stops[current - 1] }
}
