"use client"

import { useEffect, useState } from "react"

export default function ScrollHint() {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    const hide = () => setVisible(false)
    const t = setTimeout(hide, 6000)
    window.addEventListener("scroll", hide, { passive: true })
    return () => {
      clearTimeout(t)
      window.removeEventListener("scroll", hide)
    }
  }, [])

  if (!visible) return null
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-gray-900 text-white text-sm md:text-base rounded-full px-4 py-2 shadow-md"
    >
      Tip: Scroll to see the magic
    </div>
  )
}
