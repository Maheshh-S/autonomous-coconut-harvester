"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { PlacedTile } from "@/lib/mosaicLayout"
import type { TreeTileResult } from "./types"

type Sel = { tile: number; box: number } | null

const MIN_SCALE = 0.02
const MAX_SCALE = 20

/**
 * Sandbox farm view: ONE continuous mosaic (rows grow downward for any image
 * count, no pagination), with free pan/zoom like the real FarmViewer:
 * drag to pan, wheel/pinch to zoom, double-click or Fit to frame the farm.
 * Tiles come from the shared computeMosaicLayout; boxes are clickable.
 */
export default function DemoFarmView({
  placed,
  results,
  cols,
  onBoxClick,
}: {
  placed: PlacedTile[]
  /** Aligned 1:1 with `placed`. */
  results: TreeTileResult[]
  cols: number
  onBoxClick?: (info: string) => void
}) {
  const [sel, setSel] = useState<Sel>(null)
  const [view, setView] = useState({ tx: 0, ty: 0, s: 1 })
  // Click-to-activate (matches the real twin): wheel zoom only after a click
  // into the farm; plain scroll keeps scrolling the page.
  const [activated, setActivated] = useState(false)
  const activatedRef = useRef(false)
  const setActivatedBoth = useCallback((v: boolean) => {
    activatedRef.current = v
    setActivated(v)
  }, [])
  const wrapRef = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const pinchDist = useRef<number | null>(null)
  const dragStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const moved = useRef(false)

  const totalW = useMemo(
    () => placed.reduce((m, t) => Math.max(m, t.x + t.w), 0),
    [placed]
  )
  const totalH = useMemo(
    () => placed.reduce((m, t) => Math.max(m, t.y + t.h), 0),
    [placed]
  )
  const totalRows = useMemo(
    () => (placed.length ? Math.max(...placed.map((t) => t.row)) + 1 : 0),
    [placed]
  )

  const fit = useCallback(() => {
    const el = wrapRef.current
    if (!el || totalW === 0 || totalH === 0) return
    const cw = el.clientWidth
    const ch = el.clientHeight
    const s = Math.min(cw / totalW, ch / totalH, 1)
    setView({
      s,
      tx: (cw - totalW * s) / 2,
      ty: (ch - totalH * s) / 2,
    })
  }, [totalW, totalH])

  // Frame the farm whenever the tile set changes.
  useEffect(() => {
    fit()
    setSel(null)
  }, [fit, placed.length])

  // Wheel zoom (trackpad-aware, anchored at the cursor).
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!activatedRef.current) return
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      setView((v) => {
        const factor =
          Math.abs(e.deltaY) >= 40
            ? e.deltaY < 0
              ? 1.12
              : 1 / 1.12
            : Math.exp(-e.deltaY * 0.0032)
        const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s * factor))
        const k = s / v.s
        return { s, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }
      })
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [])

  // Deactivate on outside click / Escape, handing scroll back to the page.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = wrapRef.current
      if (el && !el.contains(e.target as Node)) setActivatedBoth(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActivatedBoth(false)
    }
    document.addEventListener("pointerdown", onDown, true)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onDown, true)
      document.removeEventListener("keydown", onKey)
    }
  }, [setActivatedBoth])

  const zoomBy = (factor: number) => {
    const el = wrapRef.current
    const cx = (el?.clientWidth ?? 0) / 2
    const cy = (el?.clientHeight ?? 0) / 2
    setView((v) => {
      const s = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.s * factor))
      const k = s / v.s
      return { s, tx: cx - (cx - v.tx) * k, ty: cy - (cy - v.ty) * k }
    })
  }

  // Pointer pan + pinch (buttons keep working too).
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setActivatedBoth(true)
    ;(e.target as HTMLElement).setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 1) {
      dragStart.current = { x: e.clientX, y: e.clientY, tx: view.tx, ty: view.ty }
      moved.current = false
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size === 2 && pinchDist.current) {
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (d > 0) {
        const ratio = d / pinchDist.current
        pinchDist.current = d
        zoomBy(ratio)
      }
      moved.current = true
      return
    }
    const ds = dragStart.current
    if (ds && pointers.current.size === 1) {
      const dx = e.clientX - ds.x
      const dy = e.clientY - ds.y
      if (Math.abs(dx) + Math.abs(dy) > 4) moved.current = true
      setView((v) => ({ ...v, tx: ds.tx + dx, ty: ds.ty + dy }))
    }
  }

  const endPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size < 2) pinchDist.current = null
    if (pointers.current.size === 0) dragStart.current = null
  }

  const selBox = sel != null ? results[sel.tile]?.boxes[sel.box] : undefined
  const selTile = sel != null ? results[sel.tile] : undefined

  const occupied = new Set(placed.map((t) => `${t.row},${t.col}`))
  const cellW = placed.length ? Math.max(...placed.map((t) => t.w)) : 0
  const cellH = placed.length ? Math.max(...placed.map((t) => t.h)) : 0
  const colX = useMemo(() => {
    const m = new Map<number, number>()
    for (const t of placed) m.set(t.col, Math.min(m.get(t.col) ?? Infinity, t.x))
    return m
  }, [placed])
  const rowY = useMemo(() => {
    const m = new Map<number, number>()
    for (const t of placed) m.set(t.row, Math.min(m.get(t.row) ?? Infinity, t.y))
    return m
  }, [placed])

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-dim">
          Farm view: drag to pan, scroll/pinch to zoom, click any box
        </span>
        <span className="ml-auto flex items-center gap-2 text-xs text-text">
          <button type="button" aria-label="Zoom out" className="min-h-9 min-w-9 cursor-pointer rounded border border-line-strong text-sm transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            onClick={() => zoomBy(1 / 1.25)}>−</button>
          <span className="w-14 text-center" aria-live="polite">{Math.round(view.s * 100)}%</span>
          <button type="button" aria-label="Zoom in" className="min-h-9 min-w-9 cursor-pointer rounded border border-line-strong text-sm transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            onClick={() => zoomBy(1.25)}>+</button>
          <button type="button" aria-label="Fit farm to view" className="min-h-9 cursor-pointer rounded border border-line-strong px-3 transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            onClick={fit}>Fit</button>
        </span>
      </div>

      <div
        ref={wrapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onDoubleClick={fit}
        title={activated ? undefined : "Click to activate map zoom and pan"}
        style={{
          boxShadow: activated ? "inset 0 0 0 2px var(--color-accent)" : "none",
          transition: "box-shadow 200ms ease-out",
        }}
        className="relative h-[560px] touch-none select-none overflow-hidden rounded-lg bg-surface-sunken cursor-grab active:cursor-grabbing"
      >
        <div
          className="absolute origin-top-left"
          style={{
            width: totalW,
            height: totalH,
            transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.s})`,
          }}
        >
          {placed.map((t, i) => (
            <div key={t.id} className="absolute" style={{ left: t.x, top: t.y, width: t.w, height: t.h }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.image_url ?? ""} alt={results[i]?.name ?? ""} className="h-full w-full" draggable={false} />
              <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                #{i + 1} · r{t.row} c{t.col}
              </span>
              {(results[i]?.boxes ?? []).map((b, bi) => {
                const isSel = sel?.tile === i && sel?.box === bi
                return (
                  <button
                    key={bi}
                    type="button"
                    aria-label={`Tree detection, confidence ${(b.confidence * 100).toFixed(0)} percent, tile ${i + 1}`}
                    title={`tree · conf ${b.confidence.toFixed(2)}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (moved.current) return
                      setSel({ tile: i, box: bi })
                      onBoxClick?.(
                        `box clicked: ${results[i]?.name} #${bi + 1} conf=${b.confidence.toFixed(3)}`
                      )
                    }}
                    className="absolute border-2"
                    style={{
                      left: b.x1,
                      top: b.y1,
                      width: Math.max(2, b.x2 - b.x1),
                      height: Math.max(2, b.y2 - b.y1),
                      borderColor: isSel ? "#facc15" : "#4ade80",
                      background: isSel ? "rgba(250,204,21,0.18)" : "rgba(74,222,128,0.10)",
                      animation: "demo-box-in 300ms ease-out both",
                      animationDelay: `${Math.min(i * 60 + bi * 8, 1200)}ms`,
                    }}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-emerald-700 px-1 text-[10px] font-bold text-white">
                      {(b.confidence * 100).toFixed(0)}%
                    </span>
                  </button>
                )
              })}
            </div>
          ))}

          {/* Hatched holes: empty trailing cells in this mosaic. */}
          {Array.from({ length: totalRows * cols }, (_, k) => {
            const r = Math.floor(k / cols)
            const c = k % cols
            if (occupied.has(`${r},${c}`) || cellW === 0) return null
            const x = colX.get(c)
            const y = rowY.get(r)
            if (x == null || y == null) return null
            return (
              <div
                key={`hole-${r}-${c}`}
                className="absolute flex items-center justify-center border border-dashed border-zinc-600 text-xs text-zinc-300"
                style={{
                  left: x,
                  top: y,
                  width: cellW,
                  height: cellH,
                  background:
                    "repeating-linear-gradient(45deg, rgba(255,255,255,0.05) 0 8px, transparent 8px 16px)",
                }}
              >
                empty r{r} c{c}
              </div>
            )
          })}
        </div>
      </div>

      {sel != null && selBox && selTile ? (
        <div className="mt-2 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-sm text-text">
          <span className="font-bold">Selected box</span>: file{" "}
          <span className="font-mono">{selTile.name}</span> · class{" "}
          <span className="font-mono">tree</span> · confidence{" "}
          <span className="font-mono">{selBox.confidence.toFixed(3)}</span> · bbox{" "}
          <span className="font-mono">
            ({selBox.x1}, {selBox.y1}) → ({selBox.x2}, {selBox.y2})
          </span>{" "}
          · centre ({Math.round((selBox.x1 + selBox.x2) / 2)},{" "}
          {Math.round((selBox.y1 + selBox.y2) / 2)})
        </div>
      ) : (
        <p className="mt-2 text-xs text-text-dim">
          Green boxes are YOLO tree detections (confidence label on top). Click one to inspect it.
          Double-click the farm to refit.
        </p>
      )}
    </div>
  )
}
