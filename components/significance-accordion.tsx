"use client"

import useSWR from "swr"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

type Section = { id: string; title: string; body: string }

const fetcher = (url: string) => fetch(url).then((r) => r.text())

function parseNumberedSections(text: string): Section[] {
  const lines = text.split(/\r?\n/)

  const sections: Section[] = []
  let currentTitle: string | null = null
  let currentBody: string[] = []
  let count = 0

  // Matches: "1. Title", "2) Title", "3 - Title", "4 — Title", "5: Title"
  const headerRe = /^\s*(\d+)[.)\-:\u2013\u2014]\s*(.+)\s*$/ // \u2013 en dash, \u2014 em dash

  for (const raw of lines) {
    const line = raw.trimEnd()

    const m = line.match(headerRe)
    if (m) {
      // flush previous
      if (currentTitle !== null) {
        sections.push({
          id: `sec-${count}`,
          title: currentTitle.trim(),
          body: currentBody.join("\n").trim(),
        })
      }
      count += 1
      currentTitle = m[2].trim()
      currentBody = []
    } else {
      // accumulate body (preserve blank lines)
      if (currentTitle === null) {
        continue
      }
      currentBody.push(line)
    }
  }

  // flush last
  if (currentTitle !== null) {
    sections.push({
      id: `sec-${count || 1}`,
      title: currentTitle.trim(),
      body: currentBody.join("\n").trim(),
    })
  }

  // Filter out empty sections defensively
  return sections.filter((s) => s.title.length > 0 && s.body.length > 0)
}

export default function SignificanceAccordion() {
  const { data, error, isLoading } = useSWR("/content/significance.txt", fetcher)

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Loading significance…</div>
  }
  if (error || !data) {
    return <div className="text-sm text-destructive">Could not load significance content.</div>
  }

  const items = parseNumberedSections(data)
  const filtered = items.filter((s) => s.title.trim().toLowerCase() !== "introduction")

  if (filtered.length === 0) {
    return (
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="content" className="rounded-lg border bg-card">
          <AccordionTrigger className="hover:no-underline rounded-lg px-4 py-3 text-base font-medium bg-[#B40603] text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEFD4C] focus-visible:ring-offset-2 data-[state=open]:bg-[#a00503]">
            Significance of Pookalam in Onam
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 whitespace-pre-wrap leading-relaxed text-sm">{data}</div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    )
  }

  return (
    <Accordion type="single" collapsible className="w-full space-y-3">
      {filtered.map((sec) => (
        <AccordionItem key={sec.id} value={sec.id} className="rounded-lg border bg-card">
          <AccordionTrigger className="hover:no-underline rounded-lg px-4 py-3 text-base font-medium bg-[#B40603] text-white shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEFD4C] focus-visible:ring-offset-2 data-[state=open]:bg-[#a00503]">
            {sec.title}
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 text-sm leading-relaxed">
              {sec.body.split(/\n\s*\n/).map((para, idx) => (
                <p key={idx} className="text-pretty">
                  {para.trim()}
                </p>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
