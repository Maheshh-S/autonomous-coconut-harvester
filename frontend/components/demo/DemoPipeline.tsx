"use client"

import { Cpu, FolderOpen, GridFour, ImageSquare } from "@phosphor-icons/react"
import type { DemoStep, DemoStepIcon, StepStatus, TileChip } from "./types"

const ICONS: Record<DemoStepIcon, typeof Cpu> = {
  folder: FolderOpen,
  grid: GridFour,
  cpu: Cpu,
  image: ImageSquare,
}

const STATION_TONE: Record<StepStatus, string> = {
  idle: "border-line-strong text-text-faint",
  active: "border-accent bg-accent-weak text-accent-deep",
  done: "border-accent bg-accent text-white",
  error: "border-crit bg-crit text-white",
}

function fillPct(status: StepStatus): number {
  return status === "done" ? 100 : status === "active" ? 55 : status === "error" ? 100 : 0
}

/**
 * The process, made visible. Station rail with an animated connector fill,
 * then one chip per image that flips queued → running → done as inference
 * proceeds. Motion is communication only (state transitions), and the
 * keyframes live behind prefers-reduced-motion in globals.css.
 */
export default function DemoPipeline({
  steps,
  tiles,
}: {
  steps: DemoStep[]
  tiles: TileChip[]
}) {
  return (
    <div>
      {/* Station rail */}
      <div className="flex items-start">
        {steps.map((s, i) => {
          const Icon = s.icon ? ICONS[s.icon] : FolderOpen
          const isLast = i === steps.length - 1
          return (
            <div key={i} className={`flex items-start ${isLast ? "" : "flex-1"}`}>
              <div className="flex min-w-28 flex-1 flex-col items-center gap-2 text-center">
                <span
                  aria-current={s.status === "active" ? "step" : undefined}
                  className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all duration-300 ${STATION_TONE[s.status]} ${s.status === "active" ? "motion-safe:animate-pulse" : ""}`}
                >
                  <Icon size={22} weight="bold" />
                </span>
                <span className="text-sm font-semibold leading-snug text-text">{s.label}</span>
                {s.detail ? (
                  <span className="-mt-1 max-w-full text-xs leading-snug text-text-dim" title={s.detail}>
                    {s.detail}
                  </span>
                ) : null}
              </div>
              {!isLast ? (
                <div className="mx-1 mt-6 h-1 flex-1 overflow-hidden rounded-full bg-surface-3" aria-hidden>
                  <div
                    className={`h-full rounded-full transition-[width] duration-700 ease-out ${steps[i + 1].status === "error" ? "bg-crit" : "bg-accent"}`}
                    style={{ width: `${fillPct(steps[i + 1].status)}%` }}
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Per-image chips */}
      {tiles.length > 0 ? (
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-dim">
            Per-image inference
          </p>
          <ul className="flex flex-wrap gap-2">
            {tiles.map((t, i) => (
              <li
                key={`${t.name}-${i}`}
                title={t.name}
                style={{ animation: "demo-chip-in 240ms ease-out both", animationDelay: `${i * 45}ms` }}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors duration-200 ${t.status === "done" ? "border-accent-dim bg-accent-weak text-accent-deep" : ""} ${t.status === "running" ? "border-accent bg-surface text-text" : ""} ${t.status === "queued" ? "border-line-strong bg-surface text-text-dim" : ""} ${t.status === "error" ? "border-crit bg-crit/10 text-crit" : ""}`}
              >
                <span
                  aria-hidden
                  className={`h-2 w-2 rounded-full ${t.status === "done" ? "bg-accent" : ""} ${t.status === "running" ? "bg-accent motion-safe:animate-pulse" : ""} ${t.status === "queued" ? "bg-line-strong" : ""} ${t.status === "error" ? "bg-crit" : ""}`}
                />
                <span className="max-w-44 truncate font-mono">{t.name}</span>
                {t.status === "done" ? (
                  <span className="font-semibold">
                    {t.count} found{t.ms != null ? ` · ${t.ms.toFixed(0)} ms` : ""}
                  </span>
                ) : t.status === "running" ? (
                  <span>running…</span>
                ) : t.status === "error" ? (
                  <span>failed</span>
                ) : (
                  <span>queued</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}
