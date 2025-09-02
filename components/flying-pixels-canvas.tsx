"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"

type FlyingPixelsCanvasProps = {
  src: string
  wrapperRef: React.RefObject<HTMLDivElement>
  sample?: number
  maxParticles?: number
  bgColor?: string
  mode?: "image" | "pookalam"
  padding?: number
  onProgress?: (p: number) => void
  onAssembledChange?: (assembled: boolean) => void
  revealSrc?: string
  fadeStart?: number
  fadeEnd?: number
}

type Particle = {
  x0: number
  y0: number
  x1: number
  y1: number
  color: string
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3)
}

const PALETTE = {
  YELLOW: "#FEFD4C",
  ORANGE: "#FEB936",
  BEVEL: "#DFCF83",
  RED: "#E20A05",
  MAROON: "#B40603",
  DEEP_SHADOW: "#750302",
  OLIVE: "#6A721B",
  DEEP_GREEN: "#106505",
  WHITE: "#FFFFFD",
}

function rad(deg: number) {
  return (deg * Math.PI) / 180
}

function drawRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, rIn: number, rOut: number, color: string) {
  ctx.beginPath()
  ctx.arc(cx, cy, rOut, 0, Math.PI * 2)
  ctx.arc(cx, cy, rIn, 0, Math.PI * 2, true)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function drawRadialTrapezoid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  a0: number,
  a1: number,
  color: string,
) {
  const x0 = cx + rIn * Math.cos(a0)
  const y0 = cy + rIn * Math.sin(a0)
  const x1 = cx + rOut * Math.cos(a0)
  const y1 = cy + rOut * Math.sin(a0)
  const x2 = cx + rOut * Math.cos(a1)
  const y2 = cy + rOut * Math.sin(a1)
  const x3 = cx + rIn * Math.cos(a1)
  const y3 = cy + rIn * Math.sin(a1)

  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.lineTo(x3, y3)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function renderPookalam(off: HTMLCanvasElement, padding = 32) {
  const ctx = off.getContext("2d")
  if (!ctx) return
  const w = off.width
  const h = off.height
  ctx.clearRect(0, 0, w, h)

  const cx = w / 2
  const cy = h / 2
  const R = Math.min(w, h) / 2 - padding

  // Normalized radii
  const pinwheel_outer = 0.083333 * R
  const yellow_ring_in = 0.0875 * R
  const yellow_ring_out = 0.141667 * R
  const yellow_ring_center = (yellow_ring_in + yellow_ring_out) / 2
  const yellow_circle_r = ((26 / 480) * R) / 2 // diameter 26 -> radius 13 (normalized)
  const spiral_in = 0.15 * R
  const spiral_out = 0.458333 * R
  const saw_in = 0.458333 * R
  const saw_out = 0.508333 * R
  const cubes_in = 0.541667 * R
  const cubes_out = 0.75 * R
  const chain_in = 0.775 * R
  const chain_out = 0.895833 * R
  const border_red_in = 0.895833 * R
  const border_red_out = 0.921 * R // approx 430->442 on R=480
  const border_green_in = 0.921 * R // approx 442
  const border_green_out = 1.0 * R

  // 1) Center pinwheel: 8 wedges alternating YELLOW and MAROON, outlined RED
  for (let i = 0; i < 8; i++) {
    const centerAngle = rad(-90 + i * 45)
    const half = rad(22.5)
    const a0 = centerAngle - half
    const a1 = centerAngle + half
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, pinwheel_outer, a0, a1)
    ctx.closePath()
    ctx.fillStyle = i % 2 === 0 ? PALETTE.YELLOW : PALETTE.MAROON
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = PALETTE.RED
    ctx.stroke()
  }

  // 2) Yellow circle ring: 12 circles with highlight/shadow
  for (let i = 0; i < 12; i++) {
    const angle = rad(-90 + i * 30)
    const x = cx + yellow_ring_center * Math.cos(angle)
    const y = cy + yellow_ring_center * Math.sin(angle)
    ctx.beginPath()
    ctx.fillStyle = PALETTE.YELLOW
    ctx.arc(x, y, yellow_circle_r, 0, Math.PI * 2)
    ctx.fill()
    // highlight (top-left)
    ctx.beginPath()
    ctx.strokeStyle = PALETTE.ORANGE
    ctx.lineWidth = Math.max(2, yellow_circle_r * 0.18)
    ctx.arc(x, y, yellow_circle_r * 0.9, rad(-160), rad(-80))
    ctx.stroke()
    // shadow (bottom-right)
    ctx.beginPath()
    ctx.strokeStyle = PALETTE.MAROON
    ctx.lineWidth = Math.max(2, yellow_circle_r * 0.18)
    ctx.arc(x, y, yellow_circle_r * 0.9, rad(20), rad(100))
    ctx.stroke()
  }

  // 3) Spiral band: 36 radial trapezoids, color cycle with slight cumulative offset
  const colors = [PALETTE.YELLOW, PALETTE.RED, PALETTE.WHITE, PALETTE.ORANGE]
  const segments = 36
  let offset = 0
  for (let i = 0; i < segments; i++) {
    const baseA0 = rad(i * 10 + offset)
    const baseA1 = rad((i + 1) * 10 + offset)
    drawRadialTrapezoid(ctx, cx, cy, spiral_in, spiral_out, baseA0, baseA1, colors[i % colors.length])

    // inner bevel near inner radius
    ctx.save()
    ctx.clip() // clip to last path
    ctx.strokeStyle = PALETTE.BEVEL
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(cx, cy, spiral_in + 2, baseA0, baseA1)
    ctx.stroke()
    ctx.restore()

    // outline
    ctx.lineWidth = 2
    ctx.strokeStyle = PALETTE.MAROON
    ctx.beginPath()
    ctx.arc(cx, cy, spiral_in, baseA0, baseA1)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, spiral_out, baseA0, baseA1)
    ctx.stroke()

    if ((i + 1) % 3 === 0) offset += 5 // cumulative offset approx +5° every 3 segments
  }

  // 4) Saw-tooth on green band: draw green base then 72 white teeth
  drawRing(ctx, cx, cy, saw_in, saw_out, PALETTE.OLIVE)
  const teeth = 72
  const toothAngle = 360 / teeth
  for (let i = 0; i < teeth; i++) {
    const aMid = rad(-90 + i * toothAngle)
    const a0 = aMid - rad(toothAngle / 2)
    const a1 = aMid + rad(toothAngle / 2)
    const bx0 = cx + saw_in * Math.cos(a0)
    const by0 = cy + saw_in * Math.sin(a0)
    const bx1 = cx + saw_in * Math.cos(a1)
    const by1 = cy + saw_in * Math.sin(a1)
    const tx = cx + saw_out * Math.cos(aMid)
    const ty = cy + saw_out * Math.sin(aMid)
    ctx.beginPath()
    ctx.moveTo(bx0, by0)
    ctx.lineTo(tx, ty)
    ctx.lineTo(bx1, by1)
    ctx.closePath()
    ctx.fillStyle = PALETTE.WHITE
    ctx.fill()
  }

  // 5) Cube-like blocks: 12 pseudo-3D blocks with highlight and shadow
  const blocks = 12
  const blockSpan = 360 / blocks
  for (let i = 0; i < blocks; i++) {
    const aCenter = -90 + i * blockSpan
    const a0 = rad(aCenter - blockSpan / 2 + 3)
    const a1 = rad(aCenter + blockSpan / 2 - 3)

    // Right face (maroon)
    drawRadialTrapezoid(ctx, cx, cy, cubes_in, cubes_out, rad(aCenter + 5), a1, PALETTE.MAROON)
    // Left face (orange)
    drawRadialTrapezoid(ctx, cx, cy, cubes_in, cubes_out, a0, rad(aCenter), PALETTE.ORANGE)
    // Top face (yellow) slightly inner
    drawRadialTrapezoid(ctx, cx, cy, cubes_in + 4, cubes_out - 6, a0 + rad(2), a1 - rad(2), PALETTE.YELLOW)

    // Outline
    ctx.lineWidth = 2
    ctx.strokeStyle = PALETTE.MAROON
    ctx.beginPath()
    ctx.arc(cx, cy, cubes_in, a0, a1)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, cubes_out, a0, a1)
    ctx.stroke()

    // Highlight on top-left edge
    ctx.strokeStyle = PALETTE.WHITE
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(cx, cy, (cubes_in + cubes_out) / 2, rad(aCenter - 10), rad(aCenter - 2))
    ctx.stroke()

    // Subtle shadow outward
    ctx.save()
    ctx.shadowColor = PALETTE.DEEP_SHADOW
    ctx.shadowBlur = 6
    ctx.shadowOffsetX = 0
    ctx.shadowOffsetY = 0
    drawRadialTrapezoid(ctx, cx, cy, cubes_out - 8, cubes_out - 2, a0, a1, "rgba(0,0,0,0.0)")
    ctx.restore()
  }

  // 6) Chain band: 36 rounded beads alternating greens/yellow/red with outline
  const beads = 36
  const beadSpanDeg = 360 / beads
  const midR = (chain_in + chain_out) / 2
  const thickness = chain_out - chain_in
  ctx.lineCap = "round"
  for (let i = 0; i < beads; i++) {
    const start = rad(-90 + i * beadSpanDeg + 2)
    const end = rad(-90 + (i + 1) * beadSpanDeg - 2)
    const colorIndex = i % 3
    const fillColor =
      colorIndex === 0
        ? i % 6 === 0
          ? PALETTE.DEEP_GREEN
          : PALETTE.OLIVE
        : colorIndex === 1
          ? PALETTE.YELLOW
          : PALETTE.RED

    // Outline
    ctx.strokeStyle = PALETTE.MAROON
    ctx.lineWidth = thickness + 3
    ctx.beginPath()
    ctx.arc(cx, cy, midR, start, end)
    ctx.stroke()

    // Fill
    ctx.strokeStyle = fillColor
    ctx.lineWidth = thickness
    ctx.beginPath()
    ctx.arc(cx, cy, midR, start, end)
    ctx.stroke()
  }

  // 7) Outer borders: thin red ring then thick green with subtle outer feather
  drawRing(ctx, cx, cy, border_red_in, border_red_out, PALETTE.MAROON)
  drawRing(ctx, cx, cy, border_green_in, border_green_out, PALETTE.DEEP_GREEN)

  // feather at very outer edge
  const grad = ctx.createRadialGradient(cx, cy, border_green_out - 4, cx, cy, border_green_out + 8)
  grad.addColorStop(0, "rgba(0,0,0,0)")
  grad.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(cx, cy, border_green_out + 8, 0, Math.PI * 2)
  ctx.fill()
}

export default function FlyingPixelsCanvas({
  src,
  wrapperRef,
  sample = 6,
  maxParticles = 8000,
  bgColor = "#ffffff",
  mode = "image",
  padding = 32,
  onProgress,
  onAssembledChange,
  revealSrc,
  fadeStart = 0.86,
  fadeEnd = 0.98,
}: FlyingPixelsCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [progress, setProgress] = useState(0)
  const particlesRef = useRef<Particle[]>([])
  const imageRef = useRef<HTMLImageElement | null>(null)
  const offscreenRef = useRef<HTMLCanvasElement | null>(null)
  const sizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 })
  const assembledRef = useRef<boolean>(false)
  const crossfade = clamp((progress - fadeStart) / Math.max(0.0001, fadeEnd - fadeStart), 0, 1)

  const resizeCanvas = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
    const cssW = window.innerWidth
    const cssH = window.innerHeight
    canvas.style.width = `${cssW}px`
    canvas.style.height = `${cssH}px`
    canvas.width = Math.floor(cssW * dpr)
    canvas.height = Math.floor(cssH * dpr)
    sizeRef.current = { width: canvas.width, height: canvas.height }
  }

  const recomputeProgress = () => {
    if (!wrapperRef.current) return
    const rect = wrapperRef.current.getBoundingClientRect()
    const maxScroll = rect.height - window.innerHeight
    const scrolled = clamp(-rect.top, 0, Math.max(1, maxScroll))
    const p = clamp(maxScroll > 0 ? scrolled / maxScroll : 0, 0, 1)
    setProgress(p)
    onProgress?.(p)
    const assembledNow = p >= 0.995
    if (assembledNow !== assembledRef.current) {
      assembledRef.current = assembledNow
      onAssembledChange?.(assembledNow)
    }
  }

  const buildParticles = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const viewW = canvas.width
    const viewH = canvas.height

    let drawW = viewW
    let drawH = viewH

    const off = (offscreenRef.current ||= document.createElement("canvas"))
    if (mode === "image") {
      const img = imageRef.current
      if (!img) return
      const imgAspect = img.width / img.height
      drawW = viewW
      drawH = Math.floor(viewW / imgAspect)
      if (drawH > viewH) {
        drawH = viewH
        drawW = Math.floor(viewH * imgAspect)
      }
      off.width = drawW
      off.height = drawH
      const octx = off.getContext("2d")
      if (!octx) return
      octx.clearRect(0, 0, drawW, drawH)
      octx.drawImage(img, 0, 0, drawW, drawH)
    } else {
      off.width = viewW
      off.height = viewH
      const octx = off.getContext("2d")
      if (!octx) return
      octx.clearRect(0, 0, viewW, viewH)
      renderPookalam(off, padding)
    }

    const octx = off.getContext("2d")
    if (!octx) return
    const { data } = octx.getImageData(0, 0, off.width, off.height)

    const offsetX = Math.floor((viewW - off.width) / 2)
    const offsetY = Math.floor((viewH - off.height) / 2)

    const pts: Particle[] = []
    let seen = 0

    for (let y = 0; y < off.height; y += sample) {
      for (let x = 0; x < off.width; x += sample) {
        const idx = (y * off.width + x) * 4
        const r = data[idx]
        const g = data[idx + 1]
        const b = data[idx + 2]
        const a = data[idx + 3]

        if (a < 180) continue

        const color = `rgba(${r},${g},${b},${a / 255})`
        const x1 = offsetX + x
        const y1 = offsetY + y

        const edge = Math.floor(Math.random() * 4)
        let x0 = 0
        let y0 = 0
        if (edge === 0) {
          x0 = Math.random() * viewW
          y0 = -Math.random() * viewH - 50
        } else if (edge === 1) {
          x0 = viewW + Math.random() * viewW + 50
          y0 = Math.random() * viewH
        } else if (edge === 2) {
          x0 = Math.random() * viewW
          y0 = viewH + Math.random() * viewH + 50
        } else {
          x0 = -Math.random() * viewW - 50
          y0 = Math.random() * viewH
        }

        const candidate: Particle = { x0, y0, x1, y1, color }
        seen++

        if (pts.length < maxParticles) {
          pts.push(candidate)
        } else {
          const j = Math.floor(Math.random() * seen)
          if (j < maxParticles) {
            pts[j] = candidate
          }
        }
      }
    }

    particlesRef.current = pts
  }

  const draw = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const { width, height } = sizeRef.current
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, width, height)

    const eased = easeOutCubic(progress)
    const pts = particlesRef.current
    if (!pts.length) return

    const dpr = window.devicePixelRatio || 1
    const sz = Math.max(1, Math.floor((sample / 1.7) * dpr))

    ctx.save()
    ctx.globalAlpha = 1 - crossfade

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const x = p.x0 + (p.x1 - p.x0) * eased
      const y = p.y0 + (p.y1 - p.y0) * eased
      ctx.fillStyle = p.color
      ctx.fillRect(x, y, sz, sz)
    }

    ctx.restore()
  }

  const drawPookalam = () => {
    const off = offscreenRef.current
    if (!off) return
    renderPookalam(off, padding)
  }

  useEffect(() => {
    if (mode !== "image") {
      resizeCanvas()
      buildParticles()
      draw()
      return
    }
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.decoding = "async"
    img.src = src
    imageRef.current = img
    const onload = () => {
      resizeCanvas()
      buildParticles()
      draw()
    }
    img.onload = onload
    return () => {
      img.onload = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, mode, padding])

  useEffect(() => {
    const onResize = () => {
      resizeCanvas()
      if (mode === "image") {
        buildParticles()
      } else if (mode === "pookalam") {
        drawPookalam()
      }
      draw()
    }
    resizeCanvas()
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  useEffect(() => {
    const onScroll = () => recomputeProgress()
    recomputeProgress()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wrapperRef])

  useEffect(() => {
    draw()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress])

  return (
    <div aria-hidden className="sticky top-0 h-screen w-screen relative">
      <img
        src={revealSrc || src}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-contain"
        style={{ opacity: crossfade, transition: "opacity 120ms linear" }}
      />
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        role="img"
        aria-label="Decorative pixel animation forming an image"
      />
    </div>
  )
}
