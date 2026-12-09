import React, { useEffect, useState } from 'react'
import { useOfficeStore } from '../store/useOfficeStore'
import { STAGE_ICON, TIME_PREVIEWS, formatHours, formatIst, istHoursNow, stageFor } from '../scene/istTime'

/** Ticks every 15 s so the live IST clock stays current. */
function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000)
    return () => clearInterval(id)
  }, [])
  return now
}

/**
 * Indian time (Asia/Kolkata) + lighting stage, with Auto / Day / Sunset / Night preview buttons.
 * `tone="island"` matches the landing page; `tone="hud"` matches the dark office HUD.
 */
export default function TimeControls({ tone = 'hud', compact = false }) {
  const timePreview = useOfficeStore((s) => s.timePreview)
  const setTimePreview = useOfficeStore((s) => s.setTimePreview)
  const now = useNow()
  const live = timePreview === null
  const hours = live ? istHoursNow(now) : timePreview
  const stage = stageFor(hours)
  const label = live ? formatIst(now) : formatHours(hours)

  const island = tone === 'island'
  const shell = island
    ? 'border-white/40 bg-[#173e3b]/75 text-white'
    : 'border-slate-700/80 bg-slate-900/85 text-slate-100'
  const active = island ? 'bg-white text-[#164b48]' : 'bg-sky-500/25 text-sky-200'
  const idle = island ? 'text-white/80 hover:bg-white/15' : 'text-slate-400 hover:text-white hover:bg-slate-800'

  return (
    <div
      className={`flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] backdrop-blur-md ${shell}`}
      style={{ textShadow: 'none' }}
      title="Lighting follows Indian Standard Time (Asia/Kolkata). Pick a preview to see other times of day."
    >
      <span>{STAGE_ICON[stage]}</span>
      <span className="font-semibold whitespace-nowrap">{label} IST</span>
      {!compact && <span className="opacity-70 hidden md:inline">· {stage}</span>}
      <span
        className={`rounded-full px-1.5 py-px text-[9px] font-bold ${
          live ? 'bg-emerald-400/90 text-emerald-950' : 'bg-amber-300/90 text-amber-950'
        }`}
      >
        {live ? 'LIVE' : 'PREVIEW'}
      </span>
      <span className="flex items-center rounded-full ml-0.5">
        {TIME_PREVIEWS.map((p) => {
          const on = p.hours === timePreview
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setTimePreview(p.hours)}
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium transition-colors ${on ? active : idle}`}
              aria-pressed={on}
            >
              {p.label}
            </button>
          )
        })}
      </span>
    </div>
  )
}
