import { NextResponse } from "next/server"
import { put } from "@vercel/blob"

export const runtime = "nodejs" // ensure server APIs

export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get("file") as File | null
  const authorNameRaw = form.get("authorName")
  const authorName = typeof authorNameRaw === "string" ? authorNameRaw.trim() : ""
  const location = ((form.get("location") as string) || "").trim()

  if (!file) return NextResponse.json({ error: "No file" }, { status: 400 })
  if (!authorName) return NextResponse.json({ error: "authorName required" }, { status: 400 })

  const blob = await put(`pookalams/${Date.now()}-${file.name}`, file, {
    access: "public",
  })

  const origin =
    req.headers.get("origin") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    new URL(req.url).origin

  // Create record in Redis via internal API
  const res = await fetch(`${origin}/api/pookalams`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageUrl: blob.url, authorName, location }),
  })
  if (!res.ok) {
    return NextResponse.json({ error: "Failed to create record" }, { status: 500 })
  }
  const data = await res.json()
  return NextResponse.json({ ok: true, id: data.id, url: blob.url })
}
