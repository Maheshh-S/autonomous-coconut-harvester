"use client"

/**
 * /demo-lab: isolated model sandbox.
 *
 * Purpose: demo each YOLO model separately with whatever images an examiner
 * hands us, without touching the real plantation. This page calls ONLY the
 * stateless /detect/trees and /detect/coconuts endpoints (zero DB writes, no
 * survey missions, no permanent tree IDs) and keeps every result in browser
 * memory via object URLs. Refreshing the page wipes the slate clean.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Shuffle } from "@phosphor-icons/react"
import {
  detectCoconuts,
  detectTrees,
  type CoconutDetectionBox,
  type TreeDetectionBox,
} from "@/lib/api/detection"
import { computeMosaicLayout, type PlacedTile } from "@/lib/mosaicLayout"
import type { MosaicTile } from "@/components/FarmMosaic"
import DemoPipeline from "@/components/demo/DemoPipeline"
import DemoLogPanel from "@/components/demo/DemoLogPanel"
import DemoFarmView from "@/components/demo/DemoFarmView"
import DemoCoconutView from "@/components/demo/DemoCoconutView"
import {
  naturalCompare,
  nowTs,
  placeInGrid,
  type CoconutResult,
  type DemoStep,
  type LogEntry,
  type Traversal,
  type TileChip,
  type TreeTileResult,
} from "@/components/demo/types"

type Mode = "tree" | "coconut"

const TREE_PRESET = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `/demo-lab/trees/tile${i}.jpg`)
const COCONUT_PRESET = [1, 2, 3].map((i) => `/demo-lab/coconut/c${i}.jpg`)

function loadDims(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight })
    img.onerror = () => reject(new Error("image decode failed"))
    img.src = url
  })
}

export default function DemoLabPage() {
  const [mode, setMode] = useState<Mode>("tree")

  // ---- tree-mode inputs ----
  const [landW, setLandW] = useState(100)
  const [landH, setLandH] = useState(100)
  const [rows, setRows] = useState(2)
  const [cols, setCols] = useState(4)
  const [traversal, setTraversal] = useState<Traversal>("SERIAL")

  // ---- shared run state ----
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const logId = useRef(0)
  const urlsRef = useRef<string[]>([])

  const log = useCallback((kind: LogEntry["kind"], msg: string) => {
    logId.current += 1
    const id = logId.current
    setLogs((prev) => [...prev.slice(-300), { id, ts: nowTs(), kind, msg }])
  }, [])

  // ---- tree state ----
  const [treeFiles, setTreeFiles] = useState<File[]>([])
  const [treeResults, setTreeResults] = useState<TreeTileResult[]>([])
  const [treeProcessed, setTreeProcessed] = useState(0)

  // ---- coconut state ----
  const [coconutResults, setCoconutResults] = useState<CoconutResult[]>([])
  const [coconutProcessed, setCoconutProcessed] = useState(0)
  const [coconutTotal, setCoconutTotal] = useState(0)
  const [coconutNames, setCoconutNames] = useState<string[]>([])

  // ---- folder picker (webkitdirectory where supported) ----
  const folderRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    folderRef.current?.setAttribute("webkitdirectory", "")
  }, [])

  const revokeUrls = useCallback(() => {
    for (const u of urlsRef.current) URL.revokeObjectURL(u)
    urlsRef.current = []
  }, [])

  const resetAll = useCallback(() => {
    revokeUrls()
    setTreeFiles([])
    setTreeResults([])
    setTreeProcessed(0)
    setCoconutResults([])
    setCoconutProcessed(0)
    setCoconutTotal(0)
    setCoconutNames([])
    log("info", "Sandbox reset. Nothing persisted, nothing sent to the real plantation.")
  }, [log, revokeUrls])

  const switchMode = (m: Mode) => {
    setMode(m)
    log("info", `Switched to ${m.toUpperCase()} model sandbox.`)
  }

  // ---------- ingest helpers ----------
  async function filesToDims(
    files: File[]
  ): Promise<{ file: File; url: string; w: number; h: number }[]> {
    const sorted = [...files].sort((a, b) => naturalCompare(a.name, b.name))
    const out: { file: File; url: string; w: number; h: number }[] = []
    for (const f of sorted) {
      const url = URL.createObjectURL(f)
      urlsRef.current.push(url)
      try {
        const { w, h } = await loadDims(url)
        out.push({ file: f, url, w, h })
      } catch {
        log("warn", `Skipped unreadable image: ${f.name}`)
      }
    }
    return out
  }

  async function presetFiles(urls: string[]): Promise<File[]> {
    const files: File[] = []
    for (const u of urls) {
      try {
        const res = await fetch(u)
        const blob = await res.blob()
        const name = u.split("/").pop() ?? u
        files.push(new File([blob], name, { type: blob.type || "image/jpeg" }))
      } catch {
        log("warn", `Preset sample unavailable: ${u}`)
      }
    }
    return files
  }

  // ---------- tree run ----------
  async function runTrees(files: File[], grid?: { rows: number; cols: number; traversal: Traversal }) {
    const gRows = grid?.rows ?? rows
    const gCols = grid?.cols ?? cols
    const gTraversal = grid?.traversal ?? traversal
    if (files.length === 0) return
    setRunning(true)
    setTreeProcessed(0)
    const t0 = performance.now()
    const items = await filesToDims(files)
    setTreeFiles(items.map((i) => i.file))

    const capacity = Math.max(1, gRows * gCols)
    const allRows = Math.ceil(items.length / gCols)
    log("ok", `Received ${items.length} image(s), sorted naturally (tile2 < tile10).`)
    log(
      "info",
      `Grid ${gRows}x${gCols} start on ${landW}m x ${landH}m land, traversal ${gTraversal}. ` +
        `${allRows} row(s) total${items.length > capacity ? ": extra rows appended below (single scrollable farm)" : ""}.`
    )
    if (items.length < capacity) {
      log("warn", `Only ${items.length} of ${capacity} cells filled. Remaining cells shown as holes.`)
    }

    const results: TreeTileResult[] = []
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      try {
        const s = performance.now()
        const data = await detectTrees(it.file)
        const ms = performance.now() - s
        const boxes = (data.trees ?? []) as TreeDetectionBox[]
        results.push({
          key: `${i}-${it.file.name}`,
          name: it.file.name,
          url: it.url,
          w: it.w,
          h: it.h,
          boxes,
          ms,
          error: null,
          raw: data,
        })
        log(
          "ok",
          `POST /detect/trees ${it.file.name} (${it.w}x${it.h}) -> ${boxes.length} tree box(es) in ${ms.toFixed(0)} ms`
        )
      } catch (e) {
        results.push({
          key: `${i}-${it.file.name}`,
          name: it.file.name,
          url: it.url,
          w: it.w,
          h: it.h,
          boxes: [],
          ms: null,
          error: e instanceof Error ? e.message : "detection failed",
          raw: null,
        })
        log("error", `detect failed for ${it.file.name}: ${e instanceof Error ? e.message : e}`)
      }
      setTreeResults([...results])
      setTreeProcessed(i + 1)
    }

    const totalBoxes = results.reduce((n, r) => n + r.boxes.length, 0)
    const confs = results.flatMap((r) => r.boxes.map((b) => b.confidence))
    const meanConf = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0
    log(
      "ok",
      `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s: ${totalBoxes} tree detection(s), ` +
        `mean confidence ${(meanConf * 100).toFixed(1)}%. Sandbox only. Real DB untouched.`
    )
    setRunning(false)
  }

  // ---------- coconut run ----------
  async function runCoconuts(files: File[]) {
    if (files.length === 0) return
    setRunning(true)
    setCoconutProcessed(0)
    setCoconutTotal(files.length)
    const t0 = performance.now()
    const items = await filesToDims(files)
    setCoconutNames(items.map((i) => i.file.name))
    log("ok", `Received ${items.length} close-up image(s) (sorted naturally).`)

    const results: CoconutResult[] = []
    for (let i = 0; i < items.length; i++) {
      const it = items[i]
      try {
        const s = performance.now()
        const data = await detectCoconuts(it.file)
        const ms = performance.now() - s
        const detections = (data.detections ?? []) as CoconutDetectionBox[]
        results.push({
          key: `${i}-${it.file.name}`,
          name: it.file.name,
          url: it.url,
          w: it.w,
          h: it.h,
          detections,
          annotated: data.annotated_image ?? null,
          ms,
          error: null,
          raw: data,
        })
        log(
          "ok",
          `POST /detect/coconuts ${it.file.name} (${it.w}x${it.h}) -> ${detections.length} coconut(s) in ${ms.toFixed(0)} ms`
        )
      } catch (e) {
        results.push({
          key: `${i}-${it.file.name}`,
          name: it.file.name,
          url: it.url,
          w: it.w,
          h: it.h,
          detections: [],
          annotated: null,
          ms: null,
          error: e instanceof Error ? e.message : "detection failed",
          raw: null,
        })
        log("error", `detect failed for ${it.file.name}: ${e instanceof Error ? e.message : e}`)
      }
      setCoconutResults([...results])
      setCoconutProcessed(i + 1)
    }

    const total = results.reduce((n, r) => n + r.detections.length, 0)
    log(
      "ok",
      `Done in ${((performance.now() - t0) / 1000).toFixed(1)} s: ${total} coconut detection(s) across ${results.length} image(s).`
    )
    setRunning(false)
  }

  // ---------- steps ----------
  const treeSteps: DemoStep[] = useMemo(() => {
    const received = treeFiles.length > 0
    const validated = received && treeResults.length > 0
    const inferred =
      treeResults.length > 0 &&
      (running ? treeProcessed < treeFiles.length : treeProcessed >= treeFiles.length && treeFiles.length > 0)
    return [
      {
        label: "Files received & sorted",
        icon: "folder",
        detail: received ? `${treeFiles.length} image(s), natural filename order` : "waiting for upload",
        status: treeFiles.length ? "done" : "idle",
      },
      {
        label: "Grid validated",
        icon: "grid",
        detail: received
          ? `${rows}x${cols} start, rows grow downward, ${landW}x${landH} m land`
          : "set rows/cols, then upload",
        status: validated ? "done" : received ? "active" : "idle",
      },
      {
        label: "Tree inference, conf 0.40",
        icon: "cpu",
        detail:
          treeFiles.length > 0
            ? `${treeProcessed} of ${treeFiles.length} tile(s) processed`
            : "POST /detect/trees per tile",
        status: running && treeFiles.length ? "active" : inferred ? "done" : "idle",
      },
      {
        label: "Farm rendered",
        icon: "image",
        detail: treeResults.length ? `${treeResults.reduce((n, r) => n + r.boxes.length, 0)} boxes placed` : "boxes appear here",
        status: treeResults.length && !running ? "done" : "idle",
      },
    ]
  }, [treeFiles.length, treeResults, running, treeProcessed, rows, cols, landW, landH])

  const coconutSteps: DemoStep[] = useMemo(() => {
    return [
      {
        label: "Images received",
        icon: "folder",
        detail: coconutTotal ? `${coconutTotal} close-up(s)` : "waiting for upload",
        status: coconutTotal ? "done" : "idle",
      },
      {
        label: "Ripeness inference, filter 0.25",
        icon: "cpu",
        detail:
          coconutTotal > 0
            ? `${coconutProcessed} of ${coconutTotal} processed`
            : "POST /detect/coconuts per image",
        status: running && coconutTotal ? "active" : coconutProcessed >= coconutTotal && coconutTotal > 0 ? "done" : "idle",
      },
      {
        label: "Classes & boxes rendered",
        icon: "image",
        detail: coconutResults.length
          ? `${coconutResults.reduce((n, r) => n + r.detections.length, 0)} coconut(s) classified`
          : "Mature / Potential / Premature",
        status: coconutResults.length && !running ? "done" : "idle",
      },
    ]
  }, [coconutTotal, coconutProcessed, coconutResults, running])

  const treeTiles: TileChip[] = useMemo(
    () =>
      treeFiles.map((f, i) => ({
        name: f.name,
        status:
          i < treeProcessed
            ? treeResults[i]?.error
              ? "error"
              : "done"
            : running && i === treeProcessed
              ? "running"
              : "queued",
        count: treeResults[i]?.boxes.length,
        ms: treeResults[i]?.ms ?? null,
      })),
    [treeFiles, treeResults, treeProcessed, running]
  )

  const coconutTiles: TileChip[] = useMemo(
    () =>
      coconutNames.map((name, i) => ({
        name,
        status:
          i < coconutProcessed
            ? coconutResults[i]?.error
              ? "error"
              : "done"
            : running && i === coconutProcessed
              ? "running"
              : "queued",
        count: coconutResults[i]?.detections.length,
        ms: coconutResults[i]?.ms ?? null,
      })),
    [coconutNames, coconutResults, coconutProcessed, running]
  )

  // ---------- farm placement (current page) ----------
  const placed: PlacedTile[] = useMemo(() => {
    const tiles: MosaicTile[] = treeResults.map((r, i) => {
      const { row, col } = placeInGrid(i, cols, traversal)
      return {
        id: i,
        grid_row: row,
        grid_col: col,
        image_url: r.url,
        image_width: r.w,
        image_height: r.h,
        capture_order: i + 1,
      }
    })
    return computeMosaicLayout(tiles, 2)
  }, [treeResults, cols, traversal])

  const treeTotals = useMemo(() => {
    const boxes = treeResults.reduce((n, r) => n + r.boxes.length, 0)
    const confs = treeResults.flatMap((r) => r.boxes.map((b) => b.confidence))
    return {
      boxes,
      meanConf: confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0,
      wallMs: treeResults.reduce((n, r) => n + (r.ms ?? 0), 0),
    }
  }, [treeResults])

  async function onTreeFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"))
    if (files.length === 0) {
      log("warn", "No image files found in that selection.")
      return
    }
    await runTrees(files)
  }

  async function onCoconutFiles(list: FileList | null) {
    if (!list || list.length === 0) return
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"))
    if (files.length === 0) {
      log("warn", "No image files found in that selection.")
      return
    }
    await runCoconuts(files)
  }

  const manifestRef = useRef<{ trees: string[]; coconuts: string[] } | null>(null)

  async function loadManifest() {
    if (manifestRef.current) return manifestRef.current
    const res = await fetch("/demo-lab/pool/manifest.json")
    const data = (await res.json()) as { trees: string[]; coconuts: string[] }
    manifestRef.current = data
    return data
  }

  function pickRandom<T>(arr: T[], n: number): T[] {
    const copy = [...arr]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy.slice(0, Math.min(n, copy.length))
  }

  async function randomTreeDemo() {
    const manifest = await loadManifest()
    const n = 3 + Math.floor(Math.random() * 8) // 3..10 tiles
    const rCols = 2 + Math.floor(Math.random() * 4) // 2..5 cols
    const rTraversal: Traversal = Math.random() < 0.5 ? "SERIAL" : "BOUSTROPHEDON"
    const rRows = Math.ceil(n / rCols)
    const picked = pickRandom(manifest.trees, n)
    setCols(rCols)
    setRows(rRows)
    setTraversal(rTraversal)
    log(
      "info",
      `Random demo: ${picked.length} of ${manifest.trees.length} pooled tiles, ` +
        `grid ${rRows}x${rCols}, traversal ${rTraversal}.`
    )
    const files = await presetFiles(picked.map((f) => `/demo-lab/pool/trees/${f}`))
    if (files.length) await runTrees(files, { rows: rRows, cols: rCols, traversal: rTraversal })
  }

  async function randomCoconutDemo() {
    const manifest = await loadManifest()
    const n = 2 + Math.floor(Math.random() * 5) // 2..6 close-ups
    const picked = pickRandom(manifest.coconuts, n)
    log(
      "info",
      `Random demo: ${picked.length} of ${manifest.coconuts.length} pooled close-ups.`
    )
    const files = await presetFiles(picked.map((f) => `/demo-lab/pool/coconuts/${f}`))
    if (files.length) await runCoconuts(files)
  }

  async function loadPreset() {
    if (mode === "tree") {
      const files = await presetFiles(TREE_PRESET)
      if (files.length) await runTrees(files)
    } else {
      const files = await presetFiles(COCONUT_PRESET)
      if (files.length) await runCoconuts(files)
    }
  }

  const numCls =
    "min-h-11 w-20 rounded border border-line-strong bg-surface px-2 py-1 text-sm text-text transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 text-text">
      {/* Header / explainer */}
      <header className="mb-5">
        <h1 className="text-2xl font-bold">Model Demo Lab (sandbox)</h1>
        <p className="mt-1 max-w-3xl text-sm text-text-dim">
          Isolated playground for the two YOLO models. Upload any images (tree tiles
          from above, or coconut close-ups) and watch detection happen step by step.
          <span className="text-warn-ink">
            {" "}Runs entirely in this tab: no surveys, tree IDs or inventory are
            touched, and refresh wipes everything.
          </span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Model">
          {(["tree", "coconut"] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => switchMode(m)}
              className={`min-h-11 cursor-pointer rounded-full px-5 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                mode === m
                  ? "bg-accent text-white"
                  : "border border-line-strong text-text hover:bg-surface-2"
              }`}
            >
              {m === "tree" ? "Tree model (survey)" : "Coconut model (ripeness)"}
            </button>
          ))}
        </div>
      </header>

      {mode === "tree" ? (
        <>
          {/* Controls */}
          <section className="tile mb-4">
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-xs text-text-dim">
                Land width (m)
                <input type="number" min={1} value={landW} onChange={(e) => setLandW(Math.max(1, Number(e.target.value) || 1))} className={numCls + " mt-1 block"} />
              </label>
              <label className="text-xs text-text-dim">
                Land height (m)
                <input type="number" min={1} value={landH} onChange={(e) => setLandH(Math.max(1, Number(e.target.value) || 1))} className={numCls + " mt-1 block"} />
              </label>
              <label className="text-xs text-text-dim">
                Rows
                <input type="number" min={1} max={20} value={rows} onChange={(e) => setRows(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={numCls + " mt-1 block"} />
              </label>
              <label className="text-xs text-text-dim">
                Columns
                <input type="number" min={1} max={20} value={cols} onChange={(e) => setCols(Math.min(20, Math.max(1, Number(e.target.value) || 1)))} className={numCls + " mt-1 block"} />
              </label>
              <label className="text-xs text-text-dim">
                Traversal
                <select value={traversal} onChange={(e) => setTraversal(e.target.value as Traversal)} className="mt-1 block min-h-11 cursor-pointer rounded border border-line-strong bg-surface px-2 py-1 text-sm text-text transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface">
                  <option value="SERIAL">SERIAL (reading order)</option>
                  <option value="BOUSTROPHEDON">BOUSTROPHEDON (lawnmower)</option>
                </select>
              </label>
              <div className="ml-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={running}
                  onClick={() => folderRef.current?.click()}
                  className="min-h-11 cursor-pointer rounded bg-accent px-5 text-sm font-bold text-white transition-colors duration-200 hover:bg-accent-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {running ? "Running…" : "Upload & run"}
                </button>
                <input
                  ref={folderRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void onTreeFiles(e.target.files)
                    e.target.value = ""
                  }}
                />
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void loadPreset()}
                  className="min-h-11 cursor-pointer rounded border border-accent-deep px-5 text-sm font-semibold text-accent-deep transition-colors duration-200 hover:bg-accent-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Load samples
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => void randomTreeDemo()}
                  aria-label="Random demo: random tiles, grid and traversal"
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border border-accent px-5 text-sm font-semibold text-accent-deep transition-colors duration-200 hover:bg-accent-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Shuffle size={16} weight="bold" /> Random demo
                </button>
                <button
                  type="button"
                  disabled={running}
                  onClick={resetAll}
                  className="min-h-11 cursor-pointer rounded border border-line-strong px-5 text-sm text-text transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reset
                </button>
              </div>
            </div>
            <p className="mt-2 text-xs text-text-dim">
              Rows grow downward for any count · land {landW}×{landH} m → one tile ≈{" "}
              {(landW / Math.max(1, cols)).toFixed(1)} m × {(landH / Math.max(1, rows)).toFixed(1)} m
              (display scale only). Model: YOLOv8n tree detector, conf 0.40.
            </p>
          </section>

          {/* Process pipeline */}
      <section className="tile mb-4">
        <DemoPipeline steps={treeSteps} tiles={treeTiles} />
        {treeResults.length > 0 ? (
          <p className="mt-4 border-t border-line pt-3 text-sm text-text">
            <b>{treeTotals.boxes}</b> trees detected, mean confidence{" "}
            <b>{(treeTotals.meanConf * 100).toFixed(1)}%</b>, model time{" "}
            {(treeTotals.wallMs / 1000).toFixed(1)} s
          </p>
        ) : null}
      </section>
      <section className="tile mb-4">
        <DemoLogPanel logs={logs} onClear={() => setLogs([])} />
      </section>

      {/* Farm view */}
          <section className="tile">
            {placed.length > 0 ? (
              <DemoFarmView
                placed={placed}
                results={treeResults}
                cols={cols}
                onBoxClick={(info) => log("info", info)}
              />
            ) : (
              <p className="py-10 text-center text-sm text-text-dim">
                Upload a folder of farm images (or load samples). Tiles will be placed
                row by row and detections drawn on top.
              </p>
            )}
            {treeResults.length > 0 ? (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-text-dim hover:text-text">
                  Raw backend responses
                </summary>
                <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-[#0d120c] p-3.5 font-mono text-[12px] leading-relaxed text-zinc-300">
                  {JSON.stringify(
                    treeResults.map((r) => ({ file: r.name, ms: r.ms, response: r.raw })),
                    null,
                    2
                  )}
                </pre>
              </details>
            ) : null}
          </section>
        </>
      ) : (
        <>
          <section className="tile mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                multiple
                accept="image/*"
                id="demo-coco-input"
                className="hidden"
                onChange={(e) => {
                  void onCoconutFiles(e.target.files)
                  e.target.value = ""
                }}
              />
              <button
                type="button"
                disabled={running}
                onClick={() => document.getElementById("demo-coco-input")?.click()}
                className="min-h-11 cursor-pointer rounded bg-accent px-5 text-sm font-bold text-white transition-colors duration-200 hover:bg-accent-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
              >
                {running ? "Running…" : "Upload & run"}
              </button>
              <button
                type="button"
                disabled={running}
                onClick={() => void loadPreset()}
                className="min-h-11 cursor-pointer rounded border border-accent-deep px-5 text-sm font-semibold text-accent-deep transition-colors duration-200 hover:bg-accent-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
              >
                Load samples
              </button>
              <button
                type="button"
                disabled={running}
                onClick={() => void randomCoconutDemo()}
                aria-label="Random demo: random coconut close-ups"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border border-accent px-5 text-sm font-semibold text-accent-deep transition-colors duration-200 hover:bg-accent-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Shuffle size={16} weight="bold" /> Random demo
              </button>
              <button
                type="button"
                disabled={running}
                onClick={resetAll}
                className="min-h-11 cursor-pointer rounded border border-line-strong px-5 text-sm text-text transition-colors duration-200 hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reset
              </button>
              <span className="text-xs text-text-dim">
                Model: YOLOv8n ripeness (Mature / Potential / Premature), effective filter 0.25.
              </span>
            </div>
          </section>

          <section className="tile mb-4">
            <DemoPipeline steps={coconutSteps} tiles={coconutTiles} />
          </section>
          <section className="tile mb-4">
            <DemoLogPanel logs={logs} onClear={() => setLogs([])} />
          </section>

          <section className="tile">
            {coconutResults.length > 0 ? (
              <DemoCoconutView
                results={coconutResults}
                onBoxClick={(info) => log("info", info)}
              />
            ) : (
              <p className="py-10 text-center text-sm text-text-dim">
                Upload close-up coconut photos. The ripeness model will box each fruit
                and label it Mature, Potential or Premature.
              </p>
            )}
            {coconutResults.length > 0 ? (
              <details className="mt-3">
                <summary className="cursor-pointer text-xs text-text-dim hover:text-text">
                  Raw backend responses
                </summary>
                <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-[#0d120c] p-3.5 font-mono text-[12px] leading-relaxed text-zinc-200">
                  {JSON.stringify(
                    coconutResults.map((r) => ({ file: r.name, ms: r.ms, response: r.raw })),
                    null,
                    2
                  )}
                </pre>
              </details>
            ) : null}
          </section>
        </>
      )}

      {/* How it works, how it was made, how to judge it */}
      <section className="tile mt-4">
        <h2 className="text-lg font-bold text-text">How this works, and how it was made</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="font-semibold text-text">Built by us, running live</h3>
            <p className="mt-1 text-sm leading-relaxed text-text-dim">
              We built this lab to show our two detectors working on any image you hand
              us. Every run below is the real backend model answering in real time.
              Nothing here touches the plantation database, so experiment freely:
              upload photos, roll the random demo, click every box.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-text">How detection happens</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-text-dim">
              <li>Your image bytes are posted to the backend as a single file upload.</li>
              <li>The backend decodes the image and runs one YOLOv8 forward pass.</li>
              <li>Boxes, classes and confidences come back as JSON.</li>
              <li>This page draws the boxes at the exact pixel coordinates the model returned. Results live only in this tab.</li>
            </ol>
          </div>
          <div>
            <h3 className="font-semibold text-text">Trained by us on real data</h3>
            <p className="mt-1 text-sm leading-relaxed text-text-dim">
              We trained both detectors ourselves. On Google Colab GPUs we fine-tuned
              COCO-pretrained YOLOv8n on 17,640 public Roboflow images (CC BY 4.0:
              10,343 tree and 7,297 ripeness) for 50 epochs at 640px, kept the best
              checkpoint by validation score, and shipped the weights to Hugging Face.
              The backend now serves them on CPU at roughly 56 to 66 ms per image.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-text">What the scores mean</h3>
            <p className="mt-1 text-sm leading-relaxed text-text-dim">
              We measured both models on held-out validation images they never trained
              on, which is the honest test of generalisation. Tree detector:
              mAP@0.5 0.877 with precision 0.841, meaning about 84 of every 100 boxes
              it draws are real trees. Ripeness detector: mAP@0.5 0.783 average with
              precision 0.760 across Mature, Potential and Premature. This sandbox
              isolates detection on purpose: the full system builds matching,
              inventory and robot stages on top of these same boxes.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-dim">Tree detector</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-text">0.877</p>
            <p className="text-sm text-text-dim">mAP@0.5 on validation · precision 0.841 · conf 0.40 · ~56 ms/image</p>
          </div>
          <div className="rounded-lg border border-line bg-surface-2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-dim">Ripeness detector</p>
            <p className="mt-1 text-3xl font-bold tracking-tight text-text">0.783</p>
            <p className="text-sm text-text-dim">mAP@0.5 average · precision 0.760 · filter 0.25 · ~66 ms/image</p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-text-dim">
          <span className="font-semibold text-text">Reading the numbers:</span>{" "}
          mAP@0.5 scores how well predicted boxes overlap the real objects (1.0 is
          perfect). Confidence is the model's own certainty per box; conf 0.40 and
          filter 0.25 are the cutoffs below which weak predictions are discarded.
        </p>
        <p className="mt-2 text-sm text-text-dim">
          Demo tip: run the samples once, click a few boxes, then upload your own
          photos. If the examiner brings no images, press "Random demo" to roll a
          fresh subset, grid and traversal from the held-out validation pool.
        </p>
      </section>
    </main>
  )
}
