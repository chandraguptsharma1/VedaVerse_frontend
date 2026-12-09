import React, { useEffect, useRef, useState } from 'react'
import { Headphones, Volume2, VolumeX } from 'lucide-react'
import { useAudioStore } from '../store/useAudioStore'
import { audioManager } from '../audio/AudioManager'

/*
 * Compact sound button + popover for the HUD and the island header.
 * Enable / mute / master volume / nature / office activity / sound effects, persisted in localStorage.
 */

const SLIDERS = [
  { key: 'nature', label: 'Nature ambience' },
  { key: 'office', label: 'Office activity' },
  { key: 'sfx', label: 'Sound effects' },
]

function Slider({ label, value, onChange, disabled, tone }) {
  const island = tone === 'island'
  return (
    <label className={`flex items-center gap-2 text-[11px] ${disabled ? 'opacity-45' : ''}`}>
      <span className={`w-[92px] shrink-0 ${island ? 'text-white/85' : 'text-slate-300'}`}>{label}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="1"
        value={Math.round(value * 100)}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className={`w-full h-1 cursor-pointer ${island ? 'accent-white' : 'accent-sky-400'}`}
        aria-label={label}
      />
      <span className={`w-7 text-right tabular-nums ${island ? 'text-white/70' : 'text-slate-400'}`}>{Math.round(value * 100)}</span>
    </label>
  )
}

export default function SoundControls({ tone = 'hud' }) {
  const prefs = useAudioStore()
  const { enabled, muted, master, status, setPref, toggleMuted, setEnabled } = prefs
  const [open, setOpen] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => {
      if (root.current && !root.current.contains(e.target)) setOpen(false)
    }
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('pointerdown', close)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('pointerdown', close)
      window.removeEventListener('keydown', esc)
    }
  }, [open])

  const island = tone === 'island'
  const active = enabled && !muted
  const waiting = active && status === 'locked'
  const Icon = !enabled || muted ? VolumeX : Headphones
  const label = !enabled ? 'Sound off' : muted ? 'Muted' : waiting ? 'Tap anywhere to start sound' : 'Sound on'

  // Clicks are user gestures, so we can create / resume the AudioContext right here.
  const enableNow = (on) => {
    setEnabled(on)
    if (on) audioManager.unlock()
  }
  const toggleMuteNow = () => {
    toggleMuted()
    if (muted && enabled) audioManager.unlock()
  }

  const button = island
    ? 'border-white/50 bg-[#173e3b]/80 text-white hover:bg-[#173e3b]'
    : 'bg-slate-900/85 border-slate-700/80 text-slate-200 hover:bg-slate-800'
  const panel = island ? 'border-white/30 bg-[#173e3b]/95 text-white' : 'border-slate-700/80 bg-slate-950/95 text-slate-100'
  const chip = (on) =>
    on
      ? island
        ? 'bg-white text-[#164b48]'
        : 'bg-sky-500/25 text-sky-200 border-sky-500/40'
      : island
        ? 'text-white/80 hover:bg-white/15 border-white/30'
        : 'text-slate-300 hover:bg-slate-800 border-slate-700'

  return (
    <div ref={root} className="relative" style={{ textShadow: 'none' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`relative flex items-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] backdrop-blur-md transition-colors ${island ? 'rounded-full px-2.5 py-2' : ''} ${button}`}
        title={label}
        aria-label={`Sound settings (${label})`}
        aria-expanded={open}
      >
        <Icon className={island ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        {waiting && <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-amber-400 animate-pulse" />}
      </button>

      {open && (
        <div
          className={`absolute right-0 top-full mt-1.5 z-50 w-64 rounded-xl border p-3 shadow-xl backdrop-blur-md ${panel}`}
          role="dialog"
          aria-label="Sound settings"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold">
              <Headphones className="w-3.5 h-3.5" /> Island sound
            </span>
            <span className={`text-[10px] ${island ? 'text-white/70' : 'text-slate-400'}`}>
              {status === 'unsupported' ? 'Not supported' : status === 'running' && active ? 'Playing' : label}
            </span>
          </div>

          <div className="flex gap-1.5 mb-3">
            <button type="button" onClick={() => enableNow(!enabled)} aria-pressed={enabled} className={`flex-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${chip(enabled)}`}>
              {enabled ? 'Sound enabled' : 'Enable sound'}
            </button>
            <button
              type="button"
              onClick={toggleMuteNow}
              disabled={!enabled}
              aria-pressed={muted}
              className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium disabled:opacity-40 ${chip(muted)}`}
            >
              {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
              {muted ? 'Unmute' : 'Mute'}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <Slider tone={tone} label="Master volume" value={master} onChange={(v) => setPref('master', v)} disabled={!enabled} />
            <div className={`h-px ${island ? 'bg-white/15' : 'bg-slate-800'}`} />
            {SLIDERS.map((s) => (
              <Slider key={s.key} tone={tone} label={s.label} value={prefs[s.key]} onChange={(v) => setPref(s.key, v)} disabled={!enabled} />
            ))}
          </div>
          <p className={`mt-2.5 text-[10px] leading-snug ${island ? 'text-white/60' : 'text-slate-500'}`}>
            Spatial sound follows the camera: drag and zoom to move closer to the waves, the fire or a desk.
          </p>
        </div>
      )}
    </div>
  )
}
