import React, { useEffect, useState } from 'react'
import { RotateCw, X } from 'lucide-react'

export default function LandscapePrompt() {
  const [isNarrowPortrait, setIsNarrowPortrait] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    const check = () => {
      const portrait = window.innerHeight > window.innerWidth && window.innerWidth < 640
      setIsNarrowPortrait(portrait)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  if (!isNarrowPortrait || dismissed) return null

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-slate-900/90 border border-sky-500/40 backdrop-blur-md text-xs text-slate-200 shadow-lg">
      <RotateCw className="w-3.5 h-3.5 text-sky-400 animate-spin" style={{ animationDuration: '4s' }} />
      <span>Rotate to landscape for the best 3D office view</span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="p-0.5 rounded-full hover:bg-slate-800 text-slate-400"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
