"use client"

import type { Components } from "react-markdown"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { CaretDoubleDown, CaretDoubleUp } from "@phosphor-icons/react"
import { isValidElement, useState, type ReactNode } from "react"
import { vivaAnchor } from "@/lib/viva-format"

function Answer({ children }: { children?: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [summary, ...body] = String(children ?? "").trim().split("\n")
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
        <div className="viva-answer-body"><ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{body.join("\n")}</ReactMarkdown></div>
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

export const markdownComponents: Components = {
  pre: ({ children }) => isValidElement(children) && children.type === Answer ? children : (
    <pre style={{ background: "#0d120c", color: "#d7f5c8", borderRadius: "var(--radius-md)", padding: 16, overflowX: "auto", fontSize: 13, lineHeight: 1.6, margin: "12px 0" }}>{children}</pre>
  ),
  code: ({ className, children }) => {
    if (className === "language-viva-answer") return <Answer>{children}</Answer>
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
    <div style={{ overflowX: "auto", margin: "12px 0" }}>
      <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 14, lineHeight: 1.5 }}>{children}</table>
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
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      style={{ color: "var(--color-accent-deep)", fontWeight: 600, textDecoration: "underline" }}
    >
      {children}
    </a>
  ),
  hr: () => <hr style={{ border: "none", borderTop: "1px solid var(--color-line)", margin: "24px 0" }} />,
}
