export function vivaAnchor(value: string): string {
  return value
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export function formatVivaMarkdown(markdown: string): string {
  return markdown.replace(
    /<details>\s*<summary>\s*<b>([\s\S]*?)<\/b>\s*<\/summary>([\s\S]*?)<\/details>/g,
    (_match, summary: string, body: string) => `\n\n~~~viva-answer\n${summary.trim()}\n${body.trim()}\n~~~\n\n`,
  )
}
