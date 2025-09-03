import { NextResponse } from "next/server"
import { Redis } from "@upstash/redis"

const redis = new Redis({
  url: process.env.KV_REST_API_URL!,
  token: process.env.KV_REST_API_TOKEN!,
})

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id
  const key = `pookalams:item:${id}`
  const newLikes = await redis.hincrby(key, "likes", 1)
  await redis.zadd("pookalams:likes", { score: Number(newLikes), member: id }, { upsert: true })
  return NextResponse.json({ likes: Number(newLikes) })
}
