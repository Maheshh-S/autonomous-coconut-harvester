import { readAllViva, countQuestions, extractQuestions, toPlainText } from "@/lib/viva"
import VivaReader from "@/components/viva/VivaReader"

// Hidden team-only study route. Intentionally NOT listed in AppShell navigation;
// teammates reach it only via the direct link the owner shares.
export const metadata = {
  title: "Veraxis Viva Library",
  description: "Team viva and interview preparation for the Veraxis coconut harvesting platform.",
  robots: { index: false, follow: false },
}

export default async function VivaPage() {
  const all = await readAllViva()
  const docs = all.map(({ meta, md }) => ({
    meta,
    md,
    plain: toPlainText(md),
    count: countQuestions(md),
    questions: extractQuestions(md, meta),
  }))

  return <VivaReader docs={docs} />
}
