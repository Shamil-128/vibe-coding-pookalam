import { NextResponse } from "next/server"
import { Redis } from "@upstash/redis"

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
})

type Item = {
  id: string
  authorName: string
  location?: string
  imageUrl: string
  likes: number
  createdAt: string
}

const LEADER: Item = {
  id: "seed-smitha",
  authorName: "Smitha",
  location: "Kerala, India",
  imageUrl: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/2.jpg-dplPBw8DrUuJimIOG5OyBQ7kSNrBUv.jpeg",
  likes: 254,
  createdAt: new Date().toISOString(),
}

export async function GET() {
  try {
    const count = (await redis.zcard("pookalams:likes")) ?? 0
    if (count === 0) {
      await redis.hset("pookalams:item:seed-smitha", LEADER as any)
      await redis.zadd("pookalams:likes", { score: LEADER.likes, member: LEADER.id })
    }
    const ids = await redis.zrevrange<string[]>("pookalams:likes", 0, -1)
    const raw = await Promise.all(ids.map((id) => redis.hgetall<Item>(`pookalams:item:${id}`)))
    const items = raw.filter((r): r is Item => !!r)
    return NextResponse.json({ items })
  } catch (e) {
    // Fallback so the gallery never hard-fails in UI
    return NextResponse.json({ items: [LEADER], warning: "kv-unavailable" })
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body?.imageUrl) return NextResponse.json({ error: "imageUrl required" }, { status: 400 })
  const authorName = typeof body.authorName === "string" ? body.authorName.trim() : ""
  if (!authorName) return NextResponse.json({ error: "authorName required" }, { status: 400 })

  const id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  const item: Item = {
    id,
    authorName,
    location: (body.location || "").trim(),
    imageUrl: body.imageUrl,
    likes: 0,
    createdAt: new Date().toISOString(),
  }
  await redis.hset(`pookalams:item:${id}`, item as any)
  await redis.zadd("pookalams:likes", { score: 0, member: id })
  return NextResponse.json({ ok: true, id })
}
