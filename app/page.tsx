"use client"

import { useRef, useState } from "react"
import FlyingPixelsCanvas from "@/components/flying-pixels-canvas"
import dynamic from "next/dynamic"
import SignificanceAccordion from "@/components/significance-accordion"
import InteractionZone from "@/components/interaction-zone"
import ScrollHint from "@/components/scroll-hint"

const FireworksCanvas = dynamic(() => import("@/components/fireworks-canvas"), { ssr: false })

export default function Page() {
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const [assembled, setAssembled] = useState(false)
  const [progress, setProgress] = useState(0)

  const PALETTE = {
    YELLOW: "#FEFD4C",
    ORANGE: "#FEB936",
    RED: "#E20A05",
    MAROON: "#B40603",
    DEEP_GREEN: "#106505",
    WHITE: "#FFFFFD",
  }

  return (
    <main className="bg-white text-foreground">
      <ScrollHint />
      {/* First screen: blank white */}
      <section className="h-screen w-full bg-white" aria-label="Blank white opening screen" />

      {/* Second screen: sticky animation with on-canvas crossfade and in-place finale */}
      <section
        ref={wrapperRef}
        className="relative h-[220vh] w-full bg-white"
        aria-label="Scroll to reveal image as flying pixels"
      >
        {/* Sticky canvas: flying pixels with crossfade into crisp image */}
        <FlyingPixelsCanvas
          src={
            "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/pookalam%203-FKmQ7VHH9LCQOWgoHqKasiojVw1AVc.png"
          }
          revealSrc={
            "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/pookalam%203-FKmQ7VHH9LCQOWgoHqKasiojVw1AVc.png"
          }
          wrapperRef={wrapperRef}
          sample={4}
          maxParticles={20000}
          bgColor="#ffffff"
          mode="image"
          padding={36}
          fadeStart={0.86}
          fadeEnd={0.98}
          onProgress={(p) => setProgress(p)}
          onAssembledChange={(done) => setAssembled(done)}
        />
        {/* Overlay fireworks ONLY */}
        <div className="pointer-events-none sticky top-0 h-screen w-screen">
          <div className="absolute inset-0">
            <FireworksCanvas
              running={assembled}
              palette={[PALETTE.YELLOW, PALETTE.ORANGE, PALETTE.RED, PALETTE.DEEP_GREEN, PALETTE.WHITE]}
              className="absolute inset-0"
            />
          </div>
        </div>
      </section>

      {/* Festival heading below the transitioned image */}
      <section className="mx-auto w-full max-w-5xl px-6 pt-10 pb-4 md:pt-14" aria-label="Festival heading">
        <div className="text-center">
          <h1
            className="text-balance font-sans text-3xl font-semibold tracking-wide md:text-5xl"
            style={{ color: PALETTE.MAROON, textShadow: `0 2px 0 ${PALETTE.YELLOW}` }}
          >
            Happy Onam
          </h1>
          <p className="mt-3 text-sm md:text-base text-zinc-700">
            May your home be filled with joy, prosperity, and the fragrance of flowers.
          </p>
        </div>
      </section>

      {/* About Pookalam Section (appears after the reveal) */}
      <section className="mx-auto w-full max-w-3xl px-6 py-12 md:py-16" aria-labelledby="about-pookalam-title">
        <header className="mb-6">
          <h2
            id="about-pookalam-title"
            className="text-pretty font-sans text-2xl font-semibold md:text-3xl"
            style={{ color: PALETTE.MAROON }}
          >
            The Significance of Pookalam in Onam
          </h2>
        </header>

        <div className="space-y-5 text-base leading-relaxed text-gray-800">
          {/* Introduction */}
          <p>
            Onam, the grand harvest festival of Kerala, is celebrated with immense joy and cultural fervor. It is not
            just a festival but a symbol of the rich traditions, unity, and values of the Malayali community. Among the
            various customs and rituals associated with Onam—such as Onasadya (feast), Vallamkali (boat race), and
            Pulikali (tiger dance)—one of the most striking and visually enchanting traditions is the Pookalam.
          </p>
          <p>
            A Pookalam is a floral carpet or intricate design made using fresh flowers, usually placed in front of
            houses, temples, and public spaces during the ten days of Onam. Beyond its visual beauty, the Pookalam
            carries deep cultural, social, and spiritual significance.
          </p>

          {/* Button-like, single-open accordion component */}
          <SignificanceAccordion />
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 pb-16" aria-labelledby="interaction-zone-title">
        <h2
          id="interaction-zone-title"
          className="text-pretty font-sans text-2xl md:text-3xl font-semibold mb-4 text-black"
        >
          Interaction Zone
        </h2>
        <p className="text-sm text-black/70 mb-4">
          Share your home‑made pookalam and like your favorites. The most‑liked pookalam is featured below.
        </p>
        <InteractionZone />
      </section>
    </main>
  )
}
