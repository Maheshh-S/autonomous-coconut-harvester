"use client"

import { useEffect, useRef } from "react"
import type { LogEntry, LogKind } from "./types"

const TONE: Record<LogKind, string> = {
  info: "text-sky-300",
  ok: "text-emerald-300",
  warn: "text-amber-300",
  error: "text-rose-300",
}

/** Streaming backend log: every model call, timing and placement decision. */
export default function DemoLogPanel({
  logs,
  onClear,
}: {
  logs: LogEntry[]
  onClear: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (el) el.scrollTop = el.scrollHeight
  }, [logs.length])

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-dim">
          Backend log
        </span>
        <button
          type="button"
          aria-label="Clear log"
          onClick={onClear}
          className="min-h-9 cursor-pointer rounded border border-line-strong px-3 text-xs text-text transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
        >
          Clear
        </button>
      </div>
      <div
        ref={ref}
        role="log"
        aria-label="Backend activity log"
        className="max-h-72 min-h-36 flex-1 space-y-1.5 overflow-y-auto rounded-lg bg-[#0d120c] p-3.5 font-mono text-[13px] leading-relaxed shadow-inner"
      >
        {logs.length === 0 ? (
          <p className="text-zinc-400">No activity yet. Upload images and run detection.</p>
        ) : (
          logs.map((l) => (
            <p key={l.id} className={TONE[l.kind]}>
              <span className="text-zinc-400">[{l.ts}]</span> {l.msg}
            </p>
          ))
        )}
      </div>
    </div>
  )
}
