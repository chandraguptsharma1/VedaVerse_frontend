import { create } from 'zustand'

/*
 * Sound preferences (persisted in localStorage) + runtime audio status for the HUD.
 * The audio engine (src/audio/AudioManager.js) subscribes to this store.
 */

const KEY = 'vedaverse.audio'
const DEFAULTS = { enabled: true, muted: false, master: 0.8, nature: 0.8, office: 0.7, sfx: 0.7 }

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (saved && typeof saved === 'object') {
      const out = { ...DEFAULTS }
      for (const k of Object.keys(DEFAULTS)) {
        if (typeof saved[k] === typeof DEFAULTS[k]) out[k] = saved[k]
      }
      for (const k of ['master', 'nature', 'office', 'sfx']) out[k] = Math.min(1, Math.max(0, out[k]))
      return out
    }
  } catch {}
  return { ...DEFAULTS }
}

function save(state) {
  try {
    const out = {}
    for (const k of Object.keys(DEFAULTS)) out[k] = state[k]
    localStorage.setItem(KEY, JSON.stringify(out))
  } catch {}
}

export const useAudioStore = create((set, get) => ({
  ...load(),
  /** 'locked' (waiting for a user gesture) | 'running' | 'suspended' | 'off' | 'unsupported' */
  status: 'locked',
  setStatus: (status) => set({ status }),
  setPref: (key, value) => {
    set({ [key]: value })
    save(get())
  },
  toggleMuted: () => get().setPref('muted', !get().muted),
  setEnabled: (enabled) => get().setPref('enabled', enabled),
}))

export const AUDIO_DEFAULTS = DEFAULTS

// Dev-only handle for debugging / automated checks (stripped from production builds).
if (import.meta.env.DEV && typeof window !== 'undefined') window.__audioStore = useAudioStore
