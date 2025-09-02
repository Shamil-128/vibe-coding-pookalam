"use client"

import { useEffect, useRef } from "react"

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  color: string
  size: number
}

export default function FireworksCanvas({
  running,
  palette = ["#FEFD4C", "#FEB936", "#E20A05", "#106505", "#FFFFFD"],
  className = "",
}: {
  running: boolean
  palette?: string[]
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener("resize", resize)

    const gravity = 0.08
    const particles: Particle[] = []
    let lastTime = performance.now()

    function burst(cx: number, cy: number) {
      const count = 60 + Math.floor(Math.random() * 40)
      const baseSpeed = 2.2 + Math.random() * 1.8
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.05
        const speed = baseSpeed * (0.6 + Math.random() * 0.8)
        const color = palette[Math.floor(Math.random() * palette.length)]
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.2,
          life: 0,
          maxLife: 50 + Math.random() * 30,
          color,
          size: 1 + Math.random() * 2,
        })
      }
    }

    function hexToRgb(hex: string) {
      const h = hex.replace("#", "")
      const bigint = Number.parseInt(h, 16)
      const r = (bigint >> 16) & 255
      const g = (bigint >> 8) & 255
      const b = bigint & 255
      return `${r},${g},${b}`
    }

    function loop(now: number) {
      const dt = Math.min(32, now - lastTime)
      lastTime = now
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      if (running && Math.random() < 0.06) {
        const cx = (Math.random() * canvas.width) / dpr
        const cy = ((Math.random() * canvas.height) / dpr) * 0.6
        burst(cx, cy)
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life += dt * 0.06
        p.x += p.vx
        p.y += p.vy
        p.vy += gravity * 0.16
        const alpha = Math.max(0, 1 - p.life / p.maxLife)
        if (alpha <= 0 || p.life >= p.maxLife) {
          particles.splice(i, 1)
          continue
        }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${hexToRgb(p.color)},${alpha.toFixed(3)})`
        ctx.fill()
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      window.removeEventListener("resize", resize)
    }
  }, [running, dpr, palette])

  return <canvas ref={ref} className={`block h-full w-full ${className}`} aria-hidden="true" />
}
