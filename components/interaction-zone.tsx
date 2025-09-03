"use client"

import type React from "react"

import useSWR, { mutate } from "swr"
import { useState } from "react"

type Item = {
  id: string
  authorName: string
  location?: string
  imageUrl: string
  likes: number
  createdAt: string
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function InteractionZone() {
  const { data, isLoading, error } = useSWR<{ items: Item[] }>("/api/pookalams", fetcher, { refreshInterval: 8000 })
  const [uploading, setUploading] = useState(false)
  const [authorName, setAuthorName] = useState("")
  const [location, setLocation] = useState("")

  const items = data?.items ?? []
  const featured = [...items].sort((a, b) => b.likes - a.likes || b.createdAt.localeCompare(a.createdAt))[0]
  const others = featured ? items.filter((it) => it.id !== featured.id) : items

  async function onUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fileInput = form.querySelector('input[type="file"]') as HTMLInputElement | null
    if (!authorName.trim()) {
      // Let browser validation handle, but also early return
      return
    }
    if (!fileInput || !fileInput.files || fileInput.files.length === 0) return
    const file = fileInput.files[0]
    const fd = new FormData()
    fd.append("file", file)
    fd.append("authorName", authorName.trim())
    if (location.trim()) fd.append("location", location.trim())
    try {
      setUploading(true)
      const res = await fetch("/api/upload", { method: "POST", body: fd })
      if (!res.ok) throw new Error("Upload failed")
      await mutate("/api/pookalams") // refresh list
      form.reset()
      setAuthorName("")
      setLocation("")
    } finally {
      setUploading(false)
    }
  }

  async function like(id: string) {
    // optimistic update
    mutate(
      "/api/pookalams",
      (prev?: { items: Item[] }) =>
        prev
          ? {
              items: prev.items.map((it) => (it.id === id ? { ...it, likes: it.likes + 1 } : it)),
            }
          : prev,
      false,
    )
    await fetch(`/api/pookalams/${encodeURIComponent(id)}/like`, { method: "POST" })
    await mutate("/api/pookalams")
  }

  return (
    <section aria-label="Interaction Zone" className="w-full">
      <div className="rounded-lg border border-gray-200 bg-white p-4 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <h3 className="text-xl md:text-2xl font-semibold text-black">Share your Pookalam</h3>
          <form onSubmit={onUpload} className="flex flex-col md:flex-row gap-2 md:items-center">
            <input
              type="text"
              placeholder="Your name (required)"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              required
              className="rounded-md border border-gray-300 bg-white text-black px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            <input
              type="text"
              placeholder="Location (optional)"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded-md border border-gray-300 bg-white text-black px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black"
            />
            <label className="inline-flex items-center gap-2 bg-gray-200 text-black rounded-md px-4 py-2 cursor-pointer hover:bg-gray-300 transition focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2">
              <input name="file" type="file" accept="image/*" className="sr-only" />
              Choose photo
            </label>
            <button
              type="submit"
              disabled={uploading}
              className="bg-gray-200 text-black rounded-md px-4 py-2 hover:bg-gray-300 transition disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
            >
              {uploading ? "Uploading…" : "Upload"}
            </button>
          </form>
        </div>

        {/* Featured */}
        {featured && (
          <div className="mt-6">
            <h4 className="text-lg font-medium text-black mb-3">Most liked</h4>
            <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured.imageUrl || "/placeholder.svg?height=400&width=800&query=featured%20pookalam"}
                alt={`Pookalam by ${featured.authorName}${featured.location ? `, ${featured.location}` : ""}`}
                className="w-full h-auto object-contain bg-white"
              />
              <div className="flex items-center justify-between gap-2 p-3">
                <p className="text-sm text-black">
                  By {featured.authorName}
                  {featured.location ? ` • ${featured.location}` : ""} • {featured.likes} like
                  {featured.likes === 1 ? "" : "s"}
                </p>
                <button
                  onClick={() => like(featured.id)}
                  className="bg-gray-200 text-black rounded-md px-3 py-1 hover:bg-gray-300 transition focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                >
                  Like
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Gallery */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {others.map((it) => (
            <article key={it.id} className="rounded-lg border border-gray-200 overflow-hidden bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={it.imageUrl || "/placeholder.svg?height=224&width=400&query=pookalam%20upload"}
                alt={`Pookalam by ${it.authorName}${it.location ? `, ${it.location}` : ""}`}
                className="w-full h-56 object-cover bg-white"
              />
              <div className="flex items-center justify-between p-3">
                <p className="text-sm text-black truncate">
                  By {it.authorName}
                  {it.location ? ` • ${it.location}` : ""}
                </p>
                <button
                  onClick={() => like(it.id)}
                  className="bg-gray-200 text-black rounded-md px-3 py-1 hover:bg-gray-300 transition focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
                >
                  Like • {it.likes}
                </button>
              </div>
            </article>
          ))}
          {!isLoading && items.length === 0 && (
            <p className="text-sm text-black/70">No uploads yet. Be the first to share your pookalam!</p>
          )}
          {error && <p className="text-sm text-red-600">Failed to load gallery.</p>}
        </div>
      </div>
      <p className="mt-2 text-xs text-black/60">Public: Photos and like counts are visible to everyone.</p>
    </section>
  )
}
