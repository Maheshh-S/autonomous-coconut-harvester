"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CaretDoubleDown,
  CaretDoubleUp,
  CheckCircle,
  Command,
  List,
  MagnifyingGlass,
  Question,
  X,
} from "@phosphor-icons/react"
import { markdownComponents } from "./markdown"
import type { VivaFile, VivaQuestionIndex } from "@/lib/viva"
import { formatVivaMarkdown } from "@/lib/viva-format"

type Doc = { meta: VivaFile; md: string; plain: string; count: number; questions: VivaQuestionIndex[] }
type PendingJump = { sectionId: string; anchor: string } | null

const LS_KEY = "viva-progress-v1"

function loadProgress(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LS_KEY)
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {}
  } catch {
    return {}
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest("input, textarea, select, [contenteditable='true']"))
}

export default function VivaReader({ docs }: { docs: Doc[] }) {
  const [activeId, setActiveId] = useState(docs[0]?.meta.id ?? "readme")
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState(false)
  const [done, setDone] = useState<Record<string, boolean>>({})
  const [navOpen, setNavOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [progress, setProgress] = useState(0)
  const [pendingJump, setPendingJump] = useState<PendingJump>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const markdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setDone(loadProgress()))
    return () => window.cancelAnimationFrame(frame)
  }, [])

  const index = useMemo(() => docs.flatMap((doc) => doc.questions), [docs])
  const searchResults = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return null
    return index
      .map((question) => ({
        ...question,
        searchable: `${question.title} ${question.plain} ${question.sectionTitle} ${question.owner}`.toLowerCase(),
      }))
      .filter((question) => words.every((word) => question.searchable.includes(word)))
      .slice(0, 12)
  }, [index, query])

  const active = docs.find((doc) => doc.meta.id === activeId) ?? docs[0]
  const doneCount = docs.filter((doc) => done[doc.meta.id]).length

  const select = useCallback((id: string) => {
    setActiveId(id)
    setNavOpen(false)
    setQuery("")
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [])

  const jumpTo = useCallback((question: VivaQuestionIndex) => {
    setActiveId(question.sectionId)
    setQuery("")
    setNavOpen(false)
    setPendingJump({ sectionId: question.sectionId, anchor: question.anchor })
  }, [])

  useEffect(() => {
    if (!pendingJump || pendingJump.sectionId !== activeId) return
    const timer = window.setTimeout(() => {
      const heading = document.getElementById(pendingJump.anchor)
      heading?.scrollIntoView({ behavior: "auto", block: "start" })
      heading?.focus({ preventScroll: true })
      setPendingJump(null)
    }, 60)
    return () => window.clearTimeout(timer)
  }, [activeId, pendingJump])

  useEffect(() => {
    const onScroll = () => {
      const range = document.documentElement.scrollHeight - window.innerHeight
      setProgress(range > 0 ? Math.min(100, Math.max(0, Math.round((window.scrollY / range) * 100))) : 100)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [activeId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) {
        if (event.key === "Escape") (event.target as HTMLElement).blur()
        return
      }
      if ((event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !event.metaKey && !event.ctrlKey)) {
        event.preventDefault()
        searchRef.current?.focus()
      } else if (event.key === "?" && !event.metaKey && !event.ctrlKey) {
        event.preventDefault()
        setShortcutsOpen((value) => !value)
      } else if (event.key === "Escape") {
        setShortcutsOpen(false)
        setNavOpen(false)
        setQuery("")
      } else if (event.key.toLowerCase() === "j" || event.key.toLowerCase() === "k") {
        const offset = event.key.toLowerCase() === "j" ? 1 : -1
        const current = docs.findIndex((doc) => doc.meta.id === activeId)
        const next = docs[current + offset]
        if (next) select(next.meta.id)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeId, docs, select])

  function toggleDone(id: string) {
    setDone((previous) => {
      const next = { ...previous, [id]: !previous[id] }
      try { localStorage.setItem(LS_KEY, JSON.stringify(next)) } catch { /* progress stays in memory */ }
      return next
    })
  }

  function toggleAllAnswers() {
    const next = !expanded
    markdownRef.current?.querySelectorAll<HTMLButtonElement>(".viva-answer-toggle").forEach((button) => {
      if ((button.getAttribute("aria-expanded") === "true") !== next) button.click()
    })
    setExpanded(next)
  }

  const navList = (
    <nav aria-label="Viva topics" className="viva-topic-list">
      {docs.map((doc, position) => {
        const isActive = doc.meta.id === activeId
        const isDone = done[doc.meta.id]
        return (
          <button
            key={doc.meta.id}
            type="button"
            aria-current={isActive ? "page" : undefined}
            onClick={() => select(doc.meta.id)}
            className={`viva-topic${isActive ? " is-active" : ""}`}
          >
            <span className={`viva-topic-number${isDone ? " is-done" : ""}`}>{isDone ? <CheckCircle size={18} weight="fill" /> : String(position + 1).padStart(2, "0")}</span>
            <span className="viva-topic-text">
              <span>{doc.meta.shortTitle}</span>
              <small>{doc.meta.owner} · {doc.count} questions</small>
            </span>
            {isActive ? <ArrowRight className="viva-topic-arrow" size={15} /> : null}
          </button>
        )
      })}
    </nav>
  )

  const activeIndex = docs.findIndex((doc) => doc.meta.id === activeId)

  return (
    <div className="viva-page">
      <div className="viva-progress-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
      <header className="viva-topbar">
        <a href="#viva-content" className="viva-wordmark"><span className="viva-brand-icon"><BookOpen size={18} weight="bold" /></span><span>VERAXIS <i>VIVA LIBRARY</i></span></a>
        <div className="viva-top-actions">
          <span className="viva-progress-label">{doneCount}/{docs.length} topics revised</span>
          <button type="button" className="viva-quiet-button" onClick={() => setShortcutsOpen(true)} aria-label="Show keyboard shortcuts"><Question size={17} /> <kbd>?</kbd></button>
        </div>
      </header>

      <div className="viva-intro">
        <div>
          <p className="viva-kicker">PROJECT DEFENCE · TEAM STUDY GUIDE</p>
          <h1>Know the system.<br /><em>Own every answer.</em></h1>
          <p className="viva-intro-copy">Start with the exam write-up, then follow the project from survey images through models, backend, and harvest-mission simulation. The core software is implemented; drone flight and robot motion are simulated, and physical hardware integration is proposed.</p>
        </div>
        <div className="viva-intro-note"><span>START WITH</span><strong>Exam write-up</strong><small>Aim · objectives · methodology · result. Then use the short project story.</small></div>
      </div>

      <div className="viva-toolbar">
        <label className="viva-search-wrap">
          <MagnifyingGlass size={19} aria-hidden="true" />
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a question or term…" aria-label="Search viva questions" />
          {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={17} /></button> : <kbd><Command size={13} /> K</kbd>}
        </label>
        <button type="button" className="viva-toolbar-action" onClick={toggleAllAnswers} aria-expanded={expanded}>
          {expanded ? <CaretDoubleUp size={17} /> : <CaretDoubleDown size={17} />}{expanded ? "Close all answers" : "Open all answers"}
        </button>
        <button type="button" className="viva-toolbar-action viva-mobile-sections" onClick={() => setNavOpen((value) => !value)} aria-expanded={navOpen}>
          <List size={18} /> Topics
        </button>
      </div>

      {searchResults ? (
        <section className="viva-search-results" aria-live="polite" aria-label="Matching questions">
          <div className="viva-search-head"><strong>{searchResults.length ? `${searchResults.length} matching questions` : "No matching questions"}</strong><span>Search includes spoken answers and follow-ups</span></div>
          {searchResults.length ? <ul>{searchResults.map((result) => <li key={`${result.sectionId}-${result.anchor}`}><button type="button" onClick={() => jumpTo(result)}><span><b>{result.title}</b><small>{result.sectionTitle} · {result.owner}</small></span><ArrowRight size={17} /></button></li>)}</ul> : <p>Try a project term such as “epoch”, “Haversine”, “inventory snapshot”, or “WebSocket”.</p>}
        </section>
      ) : null}

      <div className="viva-layout">
        {navOpen ? <div className="viva-mobile-topic-panel">{navList}</div> : null}
        <aside className="viva-sidebar">
          <div className="viva-sidebar-label"><span>STUDY PATH</span><span>{docs.length} PARTS</span></div>
          {navList}
          {active.questions.length ? <div className="viva-question-nav"><p>IN THIS PART</p>{active.questions.map((question) => <button key={question.anchor} type="button" onClick={() => jumpTo(question)}>{question.title.replace(/^(Q\d+\.)\s*/, "$1 ")}</button>)}</div> : null}
          <div className="viva-shortcut-hint"><span><kbd>J</kbd><kbd>K</kbd></span><small>Move between topics</small></div>
        </aside>

        <main id="viva-content" className="viva-content">
          <div className="viva-doc-meta">
            <span className="viva-owner">{active.meta.owner}</span>
            <span>{active.count ? `${active.count} questions` : "Orientation and quick reference"}</span>
            <button type="button" className={`viva-done-button${done[active.meta.id] ? " is-done" : ""}`} aria-pressed={done[active.meta.id] ?? false} onClick={() => toggleDone(active.meta.id)}>
              <CheckCircle size={17} weight={done[active.meta.id] ? "fill" : "regular"} />{done[active.meta.id] ? "Revisit topic" : "Mark topic revised"}
            </button>
          </div>
          <div ref={markdownRef} className="viva-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{formatVivaMarkdown(active.md)}</ReactMarkdown>
          </div>
          <footer className="viva-pagination">
            <button type="button" disabled={activeIndex <= 0} onClick={() => select(docs[activeIndex - 1].meta.id)}><ArrowLeft size={17} />Previous topic</button>
            <span>{String(activeIndex + 1).padStart(2, "0")} <i>/</i> {String(docs.length).padStart(2, "0")}</span>
            <button type="button" disabled={activeIndex >= docs.length - 1} onClick={() => select(docs[activeIndex + 1].meta.id)}>Next topic<ArrowRight size={17} /></button>
          </footer>
        </main>
      </div>

      {shortcutsOpen ? <div className="viva-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShortcutsOpen(false) }}><section className="viva-shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="viva-shortcuts-title"><button type="button" className="viva-dialog-close" onClick={() => setShortcutsOpen(false)} aria-label="Close shortcuts"><X size={19} /></button><p className="viva-kicker">MOVE FASTER</p><h2 id="viva-shortcuts-title">Keyboard shortcuts</h2><dl><div><dt><kbd>/</kbd> or <kbd>⌘ K</kbd></dt><dd>Focus question search</dd></div><div><dt><kbd>J</kbd></dt><dd>Next topic</dd></div><div><dt><kbd>K</kbd></dt><dd>Previous topic</dd></div><div><dt><kbd>?</kbd></dt><dd>Show or hide this guide</dd></div><div><dt><kbd>Esc</kbd></dt><dd>Close search or this guide</dd></div></dl><button type="button" className="viva-unlock" onClick={() => setShortcutsOpen(false)}>Back to studying <ArrowUp size={16} /></button></section></div> : null}
    </div>
  )
}
