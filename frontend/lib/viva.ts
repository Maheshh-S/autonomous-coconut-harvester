import type { ReactNode } from "react"
import { vivaAnchor } from "@/lib/viva-format"

// Server data layer for the hidden /viva reader. Reads the copied MD files from
// frontend/content/viva (source of truth: interview-viva/ at repo root; copies
// are refreshed by hand when the source changes). Images are mirrored to
// public/viva-images and referenced from Markdown as images/<name>.<format>.

export type VivaFile = {
  id: string
  title: string
  shortTitle: string
  owner: string
  file: string
}

export type VivaQuestionIndex = {
  sectionId: string
  sectionTitle: string
  owner: string
  title: string
  anchor: string
  plain: string
}

export const VIVA_FILES: VivaFile[] = [
  { id: "exam", title: "Exam write-up: aim, objectives, method, results", shortTitle: "Exam write-up", owner: "Everyone", file: "00-exam-writeup.md" },
  { id: "readme", title: "Start here: pitch, traps and cheat sheet", shortTitle: "Start here", owner: "Everyone", file: "README.md" },
  { id: "story", title: "Story & timeline: why each version changed", shortTitle: "Story & timeline", owner: "Whole team", file: "01-story-and-timeline.md" },
  { id: "models", title: "Models & training: YOLOv8 deep dive", shortTitle: "Models & training", owner: "Perception", file: "02-models-training.md" },
  { id: "hardware", title: "Hardware plan: drone, edge boards, climber, prices", shortTitle: "Hardware plan", owner: "Hardware", file: "03-hardware.md" },
  { id: "backend", title: "Backend: routes, data flow and algorithms", shortTitle: "Backend", owner: "Backend", file: "04-backend.md" },
  { id: "frontend", title: "Frontend: twin viewer, robot UI and i18n", shortTitle: "Frontend", owner: "Frontend", file: "05-frontend.md" },
  { id: "deployment", title: "Deployment: Docker, cloud topology, packages", shortTitle: "Deployment", owner: "DevOps", file: "06-deployment.md" },
  { id: "papers", title: "Research papers: all 22, what we took from each", shortTitle: "Research papers", owner: "Literature", file: "07-research-papers.md" },
  { id: "glossary", title: "Glossary and common viva quick answers", shortTitle: "Glossary & quick answers", owner: "Everyone", file: "08-glossary-and-common-viva.md" },
]

import { readFile } from "node:fs/promises"
import { join } from "node:path"

const CONTENT_DIR = join(process.cwd(), "content", "viva")

export async function readVivaFile(file: string): Promise<string> {
  return readFile(join(CONTENT_DIR, file), "utf8")
}

export async function readAllViva(): Promise<{ meta: VivaFile; md: string }[]> {
  return Promise.all(
    VIVA_FILES.map(async (meta) => ({ meta, md: await readVivaFile(meta.file) }))
  )
}

/** Count questions per file for sidebar badges (### Q / ### [n] headings). */
export function countQuestions(md: string): number {
  const m = md.match(/^### (Q|\[\d+\])/gm)
  return m ? m.length : 0
}

export function extractQuestions(md: string, meta: VivaFile): VivaQuestionIndex[] {
  const matches = [...md.matchAll(/^### (.+)$/gm)]
    .filter((match) => /^(?:Q\d+\.|\[\d+\])/.test(match[1]))
  return matches.map((match, index) => {
    const start = (match.index ?? 0) + match[0].length
    const end = matches[index + 1]?.index ?? md.length
    return {
      sectionId: meta.id,
      sectionTitle: meta.shortTitle,
      owner: meta.owner,
      title: match[1].replace(/[*_`]/g, "").trim(),
      anchor: vivaAnchor(match[1]),
      plain: toPlainText(md.slice(start, end)),
    }
  })
}

/** Plain-text search index entry per file for the reader's search box. */
export function toPlainText(md: string): string {
  return md
    .replace(/[*_`>#|]/g, " ")
    .replace(/<summary>([\s\S]*?)<\/summary>/g, " $1 ")
    .replace(/<details>|<\/details>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export type MarkdownComponents = Record<
  string,
  (props: Record<string, unknown>) => ReactNode
>
