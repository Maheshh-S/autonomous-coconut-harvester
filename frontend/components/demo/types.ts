// Sandbox-only types + helpers. Nothing here imports survey/tree/robot state:
// the demo lab calls only the stateless /detect/* endpoints and keeps every
// result in browser memory (object URLs), so the real plantation DB is untouched.
import type {
  CoconutDetectionBox,
  TreeDetectionBox,
} from "@/lib/api/detection"

export type LogKind = "info" | "ok" | "warn" | "error"

export type LogEntry = {
  id: number
  ts: string
  kind: LogKind
  msg: string
}

export type StepStatus = "idle" | "active" | "done" | "error"

export type DemoStepIcon = "folder" | "grid" | "cpu" | "image"

export type DemoStep = {
  label: string
  detail?: string
  status: StepStatus
  icon?: DemoStepIcon
}

export type TileChipStatus = "queued" | "running" | "done" | "error"

export type TileChip = {
  name: string
  status: TileChipStatus
  count?: number
  ms?: number | null
}

export type Traversal = "SERIAL" | "BOUSTROPHEDON"

export type TreeTileResult = {
  key: string
  name: string
  url: string
  w: number
  h: number
  boxes: TreeDetectionBox[]
  ms: number | null
  error: string | null
  raw: unknown
}

export type CoconutResult = {
  key: string
  name: string
  url: string
  w: number
  h: number
  detections: CoconutDetectionBox[]
  annotated: string | null
  ms: number | null
  error: string | null
  raw: unknown
}

/** Natural filename order: tile2 before tile10 (same rule as the survey page). */
export function naturalCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}

/** Grid cell for image index under the chosen traversal (mirrors planner semantics). */
export function placeInGrid(
  index: number,
  cols: number,
  traversal: Traversal
): { row: number; col: number } {
  const row = Math.floor(index / cols)
  const within = index % cols
  if (traversal === "BOUSTROPHEDON" && row % 2 === 1) {
    return { row, col: cols - 1 - within }
  }
  return { row, col: within }
}

/** Normalise a raw model label to the display class. */
export function normClass(raw: string): "Mature" | "Potential" | "Premature" | string {
  const l = raw.trim().toLowerCase()
  if (l === "mature") return "Mature"
  if (l === "potential") return "Potential"
  if (l === "premature") return "Premature"
  return raw
}

export const CLASS_COLORS: Record<string, string> = {
  Mature: "#22c55e",
  Potential: "#eab308",
  Premature: "#38bdf8",
}

export function nowTs(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, "0")
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
