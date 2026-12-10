import { create } from 'zustand'
import { STAGES, STAGE_BY_ID, advance, deriveActivity, isCelebration, newProject } from '../studio/pipeline'
import { useOfficeStore } from './useOfficeStore'

/*
 * RellyBee studio state. Fully separate from the Vedaverse business metrics (revenue, MRR, opportunities…).
 *
 * Data modes (always shown in the UI):
 *   local   — projects you create in the dashboard, kept in this browser (localStorage). Real, user-entered.
 *   demo    — optional sample projects, every one stamped DEMO. Excluded from sounds and from counts of real work.
 *   (backend) — a documented /api/studio/* contract (studio/studioApi.js) that is NOT implemented by this backend yet.
 */

const KEY = 'rellybee.projects.v1'
const API = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

function loadProjects() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((p) => !p.demo) : []
  } catch {
    return []
  }
}
function saveProjects(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.filter((p) => !p.demo)))
  } catch {}
}

const DEMO_TITLES = [
  ['Demo: Why heist movies love bees', 'script'],
  ['Demo: Monsoon cinema essay', 'editing'],
  ['Demo: Fictional film breakdown', 'review'],
]

export const NAV_TARGETS = {
  island: { label: 'Island Overview', kind: 'island' },
  main: { label: 'Vedaverse Main Office', kind: 'main' },
  studio: { label: 'RellyBee Creative Studio', kind: 'studio' },
  cinema: { label: 'Outdoor Cinema', kind: 'outdoor' },
  beach: { label: 'Beach & Relaxation', kind: 'outdoor' },
}

export const useStudioStore = create((set, get) => ({
  // ---- navigation / camera (consumed by OfficeScene's CameraController)
  place: 'island', // island | main | studio | cinema | beach
  studioView: null, // null = outside; otherwise a preset in RB_CAMERAS (interior → roof lifted)
  nav: { name: null, nonce: 0 },
  hud: { dashboard: false },

  /** Navigate to one of the five destinations (or a studio interior preset). */
  goTo: (target) => {
    const main = useOfficeStore.getState()
    if (target === 'main') {
      set({ place: 'main', studioView: null })
      if (main.view === 'office') main.setCameraPreset('overview')
      else main.setView('entering') // the existing walk-in transition
      return
    }
    // anything outside the main office needs its roof back on (island state) so the HUD swaps cleanly
    if (main.view !== 'island') main.setView('island')
    if (target === 'island') set({ place: 'island', studioView: null, nav: { name: 'island', nonce: get().nav.nonce + 1 } })
    else if (target === 'studio') set({ place: 'studio', studioView: null, nav: { name: 'rb:exterior', nonce: get().nav.nonce + 1 } })
    else if (target === 'cinema' || target === 'beach') set({ place: target, studioView: null, nav: { name: `rb:${target}`, nonce: get().nav.nonce + 1 } })
  },
  /** Enter the studio (roof lifts) and fly to an interior camera preset. */
  enterStudio: (view = 'overview') => {
    const main = useOfficeStore.getState()
    if (main.view !== 'island') main.setView('island')
    set({ place: 'studio', studioView: view, nav: { name: `rb:${view}`, nonce: get().nav.nonce + 1 } })
  },
  exitStudio: () => set({ place: 'studio', studioView: null, nav: { name: 'rb:exterior', nonce: get().nav.nonce + 1 } }),
  resetCamera: () => {
    const { studioView, place } = get()
    if (studioView) get().enterStudio('overview')
    else get().goTo(place === 'main' ? 'main' : place === 'island' ? 'island' : place)
  },
  setDashboard: (open) => set((s) => ({ hud: { ...s.hud, dashboard: open } })),

  // ---- employees
  selectedStudioAgent: null,
  selectStudioAgent: (id) => set({ selectedStudioAgent: id }),

  // ---- data
  projects: loadProjects(),
  demoProjects: [],
  demoOn: false,
  milestones: [], // { id, at, projectId, title, stage, demo }
  backend: 'local', // 'local' | 'unavailable' (documented API not present) — for display
  research: { status: 'idle', source: null, items: [] },
  lastError: null,

  allProjects: () => [...get().projects, ...get().demoProjects],

  createProject: (title, { note = '', reference = null } = {}) => {
    if (!String(title).trim()) return null
    const p = newProject({ title, note, reference })
    const projects = [p, ...get().projects]
    saveProjects(projects)
    set({ projects })
    return p
  },
  removeProject: (id) => {
    const projects = get().projects.filter((p) => p.id !== id)
    saveProjects(projects)
    set({ projects, demoProjects: get().demoProjects.filter((p) => p.id !== id) })
  },
  /** A person moves a project to the next stage. Gates are enforced by pipeline.checkGate. */
  advanceProject: (id, evidence = {}) => {
    const list = get().demoOn ? [...get().projects, ...get().demoProjects] : get().projects
    const cur = list.find((p) => p.id === id)
    if (!cur) return { error: 'Project not found' }
    const res = advance(cur, evidence, cur.demo ? 'demo' : 'person')
    if (res.error) {
      set({ lastError: res.error })
      return res
    }
    const swap = (arr) => arr.map((p) => (p.id === id ? res.project : p))
    if (cur.demo) set({ demoProjects: swap(get().demoProjects), lastError: null })
    else {
      const projects = swap(get().projects)
      saveProjects(projects)
      set({ projects, lastError: null })
    }
    if (isCelebration(res.completedStage)) {
      const m = { id: `m_${Date.now()}`, at: Date.now(), projectId: id, title: res.project.title, stage: res.completedStage, demo: !!cur.demo }
      set({ milestones: [m, ...get().milestones].slice(0, 20) })
      // celebration only fires for a milestone a person recorded; audio below only plays it for real (non-demo) ones
    }
    return res
  },
  setDemo: (on) => {
    if (!on) return set({ demoOn: false, demoProjects: [] })
    const demoProjects = DEMO_TITLES.map(([title, stageId], i) => {
      const p = newProject({ title, source: 'demo' })
      p.stageId = stageId
      p.createdAt -= i * 3600e3
      return p
    })
    set({ demoOn: true, demoProjects })
  },

  /** Optional: movie metadata suggestions from the EXISTING backend media API (titles/years only). */
  fetchResearchSuggestions: async (query = '') => {
    set({ research: { status: 'loading', source: null, items: [] } })
    try {
      const params = new URLSearchParams({ sort_by: 'popularity.desc' })
      if (query.trim()) params.set('query', query.trim())
      const res = await fetch(`${API}/api/media/movies/latest?${params}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      const items = (data.results || []).slice(0, 12).map((m) => ({ title: m.title, year: m.year, overview: m.overview, tmdb_id: m.tmdb_id }))
      set({ research: { status: items.length ? 'ok' : 'empty', source: data.source || null, items } })
    } catch (e) {
      set({ research: { status: 'error', source: null, items: [], error: String(e.message || e) } })
    }
  },
}))

/** Snapshot for the 3D screens / agents (only what the studio actually holds). */
export function studioScreenState(s = useStudioStore.getState()) {
  const projects = [...s.projects, ...s.demoProjects]
  const active = projects.filter((p) => p.status === 'active')
  const counts = {}
  for (const p of active) counts[p.stageId] = (counts[p.stageId] || 0) + 1
  const byStage = (id) => active.find((p) => p.stageId === id)
  const rend = byStage('rendering')
  const edit = byStage('editing') || rend
  const scr = byStage('review')
  const rec = byStage('voiceover')
  const demoOnly = (p) => !!p?.demo
  return {
    demo: s.demoOn && [rend, edit, scr, rec].some(demoOnly),
    backend: s.backend,
    projects: active.map((p) => ({ title: p.title, stage: STAGE_BY_ID[p.stageId].label, stageId: p.stageId, status: p.status, demo: !!p.demo })),
    counts,
    published: projects.filter((p) => p.status === 'done' && !p.demo).length,
    analytics: null,
    recording: !!rec,
    rendering: rend ? { title: rend.title, progress: null } : null,
    renderDone: false,
    screening: scr ? scr.title : null,
    editing: edit ? edit.title : null,
    realWork: active.some((p) => !p.demo),
  }
}

export { STAGES, deriveActivity }

// Dev-only handles for debugging / automated screenshots.
if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__rb = useStudioStore
  window.__office = useOfficeStore
}
