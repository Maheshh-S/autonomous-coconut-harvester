"use client"

import type { Components } from "react-markdown"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { CaretDoubleDown, CaretDoubleUp } from "@phosphor-icons/react"
import { isValidElement, useState, type ReactNode } from "react"
import { vivaAnchor } from "@/lib/viva-format"

function Answer({ children, components }: { children?: ReactNode; components: Components }) {
  const [open, setOpen] = useState(false)
  const [summary, ...body] = String(children ?? "").trim().split("\n")
  let answer = body.join("\n").trim()
  if (answer.startsWith('"') && answer.endsWith('"')) answer = answer.slice(1, -1)
  return (
    <div className="viva-answer">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="viva-answer-toggle"
      >
        <span className="viva-answer-label">{summary}</span>
        {open ? <CaretDoubleUp size={18} /> : <CaretDoubleDown size={18} />}
      </button>
      {open ? (
        <div className="viva-answer-body"><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{answer}</ReactMarkdown></div>
      ) : null}
    </div>
  )
}

function headingText(value: ReactNode): string {
  if (typeof value === "string" || typeof value === "number") return String(value)
  if (Array.isArray(value)) return value.map(headingText).join("")
  if (isValidElement<{ children?: ReactNode }>(value)) return headingText(value.props.children)
  return ""
}

export function createMarkdownComponents(onGuideLink?: (href: string) => void): Components {
  const components: Components = {
  pre: ({ children }) => {
    const code = isValidElement<{ className?: string }>(children) ? children.props.className : undefined
    if (code?.includes("language-viva-answer")) return children
    return <pre className="viva-code-block">{children}</pre>
  },
  code: ({ className, children }) => {
    if (className === "language-viva-answer") return <Answer components={components}>{children}</Answer>
    return <code className={className} style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: "0.88em", background: "var(--color-surface-3)", borderRadius: 5, padding: "1px 5px" }}>{children}</code>
  },
  img: ({ src, alt }) => {
    const s = typeof src === "string" ? src : ""
    const url = s.startsWith("images/") ? `/viva-images/${s.slice("images/".length)}` : s
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={alt ?? ""}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        style={{
          display: "block",
          width: "100%",
          maxWidth: "100%",
          height: "auto",
          margin: "14px auto",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-line)",
          background: "#fffdf5",
        }}
      />
    )
  },
  h1: ({ children }) => (
    <h1 className="viva-markdown-title">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="viva-markdown-h2">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 id={vivaAnchor(headingText(children))} tabIndex={-1} className="viva-question-heading">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="viva-prose">{children}</p>
  ),
  blockquote: ({ children }) => (
    <blockquote
      className="viva-callout"
    >
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="viva-list">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="viva-list">
      {children}
    </ol>
  ),
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong style={{ fontWeight: 700 }}>{children}</strong>,
  table: ({ children }) => (
    <div style={{ maxWidth: "100%", overflow: "hidden", margin: "12px 0" }}>
      <table style={{ borderCollapse: "collapse", tableLayout: "fixed", width: "100%", fontSize: 14, lineHeight: 1.5, overflowWrap: "anywhere" }}>{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th
      style={{
        textAlign: "left",
        padding: "8px 10px",
        borderBottom: "2px solid var(--color-line-strong)",
        background: "var(--color-surface-2)",
        color: "var(--color-text)",
        fontWeight: 700,
      }}
    >
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td style={{ padding: "8px 10px", borderBottom: "1px solid var(--color-line)", color: "var(--color-text)" }}>
      {children}
    </td>
  ),
  a: ({ href, children }) => {
    const guideLink = href?.match(/(?:^|\/)([\w-]+\.md)(?:#.*)?$/i)
    if (guideLink) return <a href={href} onClick={(event) => { event.preventDefault(); onGuideLink?.(guideLink[1]) }} style={{ color: "var(--color-accent-deep)", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2 }}>{children}</a>
    return <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noreferrer" style={{ color: "var(--color-accent-deep)", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 2 }}>{children}</a>
  },
  hr: () => <hr style={{ border: "none", borderTop: "1px solid var(--color-line)", margin: "24px 0" }} />,
  }
  return components
}

export const markdownComponents = createMarkdownComponents()
