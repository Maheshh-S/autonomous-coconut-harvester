"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { CLASS_COLORS, normClass, type CoconutResult } from "./types"

type Sel = { img: number; box: number } | null

/**
 * Coconut sandbox view: per-image interactive boxes (from the additive coords
 * the detect endpoint now returns), class chips, and an "annotated" toggle
 * showing the model's own plotted image. Summary counts on top.
 */
export default function DemoCoconutView({
  results,
  onBoxClick,
}: {
  results: CoconutResult[]
  onBoxClick?: (info: string) => void
}) {
  const [sel, setSel] = useState<Sel>(null)
  const [showAnnotated, setShowAnnotated] = useState(false)
  const annotatedTouched = useRef(false)

  // If the backend predates box coordinates, fall back to the model's own
  // annotated images automatically so boxes are always visible.
  useEffect(() => {
    if (annotatedTouched.current || results.length === 0) return
    const first = results[0]?.detections[0]
    if (first && first.x1 == null && results[0]?.annotated) {
      setShowAnnotated(true)
    }
  }, [results])

  const summary = useMemo(() => {
    const counts: Record<string, number> = {}
    let total = 0
    let confSum = 0
    for (const r of results) {
      for (const d of r.detections) {
        const c = normClass(d.ripeness)
        counts[c] = (counts[c] ?? 0) + 1
        total += 1
        confSum += d.confidence
      }
    }
    return { counts, total, meanConf: total ? confSum / total : 0 }
  }, [results])

  const selDet = sel != null ? results[sel.img]?.detections[sel.box] : undefined
  const selImg = sel != null ? results[sel.img] : undefined

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text">
        <span>
          <b>{summary.total}</b> coconuts detected
        </span>
        <span>
          mean confidence <b>{(summary.meanConf * 100).toFixed(1)}%</b>
        </span>
        {Object.entries(summary.counts).map(([c, n]) => (
          <span key={c} className="inline-flex items-center gap-1">
            <span
              className="inline-block h-3 w-3 rounded"
              style={{ background: CLASS_COLORS[c] ?? "#a1a1aa" }}
            />
            {c}: <b>{n}</b>
          </span>
        ))}
        <label className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-2 text-xs text-text">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            checked={showAnnotated}
            onChange={(e) => {
              annotatedTouched.current = true
              setShowAnnotated(e.target.checked)
            }}
          />
          Show model's annotated images
        </label>
      </div>

      {sel != null && selDet && selImg ? (
        <div className="mb-3 rounded-lg border-2 border-accent bg-accent-weak px-3 py-2 text-sm text-accent-deep">
          <span className="font-bold">Selected coconut</span>: file{" "}
          <span className="font-mono font-semibold">{selImg.name}</span> · class{" "}
          <span className="font-mono font-semibold">{normClass(selDet.ripeness)}</span> · confidence{" "}
          <span className="font-mono font-semibold">{selDet.confidence.toFixed(3)}</span>
          {selDet.x1 != null ? (
            <>
              {" "}· bbox{" "}
              <span className="font-mono font-semibold">
                ({selDet.x1}, {selDet.y1}) → ({selDet.x2}, {selDet.y2})
              </span>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {results.map((r, ii) => (
          <figure key={r.key} className="overflow-hidden rounded-lg border border-line bg-surface">
            <div className="relative">
              {showAnnotated && r.annotated ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`data:image/jpeg;base64,${r.annotated}`}
                  alt={r.name}
                  className="w-full"
                  draggable={false}
                />
              ) : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.url} alt={r.name} className="w-full" draggable={false} />
                  {r.detections.map((d, bi) => {
                    if (d.x1 == null || d.y1 == null || d.x2 == null || d.y2 == null) return null
                    const cls = normClass(d.ripeness)
                    const color = CLASS_COLORS[cls] ?? "#a1a1aa"
                    const isSel = sel?.img === ii && sel?.box === bi
                    return (
                      <button
                        key={bi}
                        type="button"
                        aria-label={`${cls} coconut, confidence ${(d.confidence * 100).toFixed(0)} percent, image ${ii + 1}`}
                        title={`${cls} · conf ${d.confidence.toFixed(2)}`}
                        onClick={() => {
                          setSel({ img: ii, box: bi })
                          onBoxClick?.(
                            `box clicked: ${r.name} ${cls} conf=${d.confidence.toFixed(3)}`
                          )
                        }}
                        className="absolute border-2"
                        style={{
                          left: `${(d.x1 / r.w) * 100}%`,
                          top: `${(d.y1 / r.h) * 100}%`,
                          width: `${((d.x2 - d.x1) / r.w) * 100}%`,
                          height: `${((d.y2 - d.y1) / r.h) * 100}%`,
                          borderColor: isSel ? "#facc15" : color,
                          background: isSel ? "rgba(250,204,21,0.18)" : "transparent",
                          animation: "demo-box-in 300ms ease-out both",
                          animationDelay: `${Math.min(bi * 60, 900)}ms`,
                        }}
                      >
                        <span
                          className="absolute left-0 top-0 whitespace-nowrap rounded-br px-1 text-[10px] font-bold text-black"
                          style={{ background: color }}
                        >
                          {cls} {(d.confidence * 100).toFixed(0)}%
                        </span>
                      </button>
                    )
                  })}
                </>
              )}
            </div>
            <figcaption className="flex flex-wrap items-center gap-1.5 px-3 py-2 text-xs text-text-dim">
              <span className="font-mono">{r.name}</span>
              <span className="text-text-dim">
                {r.w}×{r.h} · {r.detections.length} found
                {r.ms != null ? ` · ${r.ms.toFixed(0)} ms` : ""}
              </span>
              {r.error ? <span className="text-crit">{r.error}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>

      <p className="mt-3 text-xs text-text-dim">
        Boxes come from the ripeness model (effective threshold 0.25 in the inspection
        funnel). Click any box to inspect its class and confidence.
      </p>
    </div>
  )
}
