import React, { useMemo, useState } from 'react'
import { Building2, ChevronDown, Clapperboard, DoorOpen, Film, LayoutDashboard, Palmtree, RotateCcw, Umbrella, X } from 'lucide-react'
import { useOfficeStore } from '../../store/useOfficeStore'
import { NAV_TARGETS, useStudioStore } from '../../store/useStudioStore'
import { STAGES, STAGE_BY_ID, deriveActivity, checkGate } from '../../studio/pipeline'
import { RB_CAMERAS, RB_INTERIOR_PRESETS, STUDIO_AGENTS, STUDIO_AGENT_IDS } from '../../scene/rellybee/layout'
import TimeControls from '../TimeControls'
import SoundControls from '../SoundControls'

const DEST_ICONS = { island: Palmtree, main: Building2, studio: Clapperboard, cinema: Film, beach: Umbrella }
const PRESET_LABEL = { overview: 'Studio overview', research: 'Research desk', editing: 'Editing station', booth: 'Recording booth', design: 'Design station', theatre: 'Screening theatre' }

/** Navigation between the island's destinations (+ studio camera presets). Always visible, mobile-friendly. */
export function LocationNav() {
  const place = useStudioStore((s) => s.place)
  const studioView = useStudioStore((s) => s.studioView)
  const goTo = useStudioStore((s) => s.goTo)
  const enterStudio = useStudioStore((s) => s.enterStudio)
  const view = useOfficeStore((s) => s.view)
  const [open, setOpen] = useState(true)
  const active = view === 'office' ? 'main' : place
  return (
    <nav
      className="fixed left-1/2 -translate-x-1/2 top-[3.5rem] sm:top-[4.4rem] z-30 flex flex-col items-center gap-1 max-w-[96vw] pointer-events-none"
      aria-label="Island destinations"
    >
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-amber-500/30 bg-[#1b1c20]/85 p-0.5 backdrop-blur-md shadow-lg overflow-x-auto max-w-full">
        {Object.entries(NAV_TARGETS).map(([id, t]) => {
          const Icon = DEST_ICONS[id]
          const on = active === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => goTo(id)}
              className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded-lg whitespace-nowrap transition-colors ${
                on ? 'bg-amber-400/25 text-amber-200' : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              aria-pressed={on}
              title={t.label}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className={on ? '' : 'hidden md:inline'}>{t.label}</span>
            </button>
          )
        })}
      </div>
      {studioView && (
        <div className="pointer-events-auto flex flex-col items-center">
          <button type="button" onClick={() => setOpen(!open)} className="sm:hidden text-[10px] text-amber-200/80 flex items-center gap-0.5">
            Studio cameras <ChevronDown className={`w-3 h-3 ${open ? '' : '-rotate-90'}`} />
          </button>
          {open && (
            <div className="flex items-center gap-0.5 rounded-xl border border-amber-500/30 bg-[#1b1c20]/85 p-0.5 backdrop-blur-md shadow-lg overflow-x-auto max-w-[96vw]">
              {RB_INTERIOR_PRESETS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => enterStudio(k)}
                  className={`px-2 py-1 text-[11px] rounded-lg whitespace-nowrap ${studioView === k ? 'bg-amber-400/25 text-amber-200' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
                >
                  {PRESET_LABEL[k]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!studioView && place === 'studio' && (
        <button
          type="button"
          onClick={() => enterStudio('overview')}
          className="pointer-events-auto flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-400 text-[#25262b] shadow-lg active:scale-95"
        >
          <DoorOpen className="w-3.5 h-3.5" /> Enter the studio
        </button>
      )}
    </nav>
  )
}

/** Header for the studio view (replaces the island landing hero while inside RellyBee). */
export default function StudioHud() {
  const studioView = useStudioStore((s) => s.studioView)
  const exitStudio = useStudioStore((s) => s.exitStudio)
  const resetCamera = useStudioStore((s) => s.resetCamera)
  const dashboardOpen = useStudioStore((s) => s.hud.dashboard)
  const setDashboard = useStudioStore((s) => s.setDashboard)
  const goTo = useStudioStore((s) => s.goTo)
  return (
    <>
      <header className="fixed top-0 inset-x-0 z-20 flex items-center justify-between px-[4%] py-3 text-white pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2">
          <button type="button" onClick={() => goTo('island')} className="rounded-full border border-white/40 bg-[#173e3b]/80 px-3 py-1.5 text-xs backdrop-blur-sm hover:bg-[#173e3b]">
            ← Island
          </button>
          <strong className="font-serif text-lg sm:text-2xl" style={{ textShadow: '0 2px 10px #0008' }}>
            <span className="text-amber-300">RellyBee</span>
            <span className="hidden sm:inline text-white/80 text-sm font-sans font-normal ml-2">Creative Studio</span>
          </strong>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <TimeControls tone="island" />
          <SoundControls tone="island" />
          <button type="button" onClick={resetCamera} className="rounded-full border border-white/40 bg-[#173e3b]/80 p-2 backdrop-blur-sm" aria-label="Reset camera" title="Reset camera">
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {studioView && (
            <button type="button" onClick={exitStudio} className="hidden sm:flex items-center gap-1 rounded-full border border-white/40 bg-[#173e3b]/80 px-3 py-1.5 text-xs backdrop-blur-sm">
              <DoorOpen className="w-3.5 h-3.5" /> Exit studio
            </button>
          )}
          <button
            type="button"
            onClick={() => setDashboard(!dashboardOpen)}
            className="flex items-center gap-1 rounded-full bg-amber-400 text-[#25262b] px-3 py-1.5 text-xs font-semibold shadow-lg active:scale-95"
          >
            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
          </button>
        </div>
      </header>
      <StudioInspector />
      {dashboardOpen && <StudioDashboard />}
    </>
  )
}

// ------------------------------------------------------------------------------------------------ inspector
function StudioInspector() {
  const id = useStudioStore((s) => s.selectedStudioAgent)
  const select = useStudioStore((s) => s.selectStudioAgent)
  const projects = useStudioStore((s) => s.projects)
  const demoProjects = useStudioStore((s) => s.demoProjects)
  const enterStudio = useStudioStore((s) => s.enterStudio)
  const milestones = useStudioStore((s) => s.milestones)
  const act = useMemo(() => (id ? deriveActivity([...projects, ...demoProjects])[id] : null), [id, projects, demoProjects])
  if (!id) return null
  const a = STUDIO_AGENTS[id]
  const camFor = { rb_rex: 'research', rb_ivy: 'research', rb_luna: 'research', rb_kai: 'editing', rb_pixel: 'design', rb_buzz: 'overview' }[id]
  const mine = STAGES.filter((s) => s.owner === id)
  return (
    <aside className="fixed z-30 right-2 bottom-2 w-[min(22rem,calc(100vw-1rem))] rounded-2xl border border-amber-500/40 bg-[#1b1c20]/95 text-slate-100 shadow-2xl backdrop-blur-md p-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 h-9 w-9 shrink-0 rounded-full border-2 border-white/30" style={{ background: a.color }} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-tight">{a.name} <span className="text-amber-300 font-normal">· {a.role}</span></h3>
          <p className="text-[11px] text-slate-400">{a.zone} · agent id <code>{a.id}</code> · office <code>rellybee</code></p>
        </div>
        <button type="button" onClick={() => select(null)} className="p-1 rounded-full hover:bg-slate-800" aria-label="Close inspector">
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-300">{a.blurb}</p>
      <div className="mt-2 rounded-lg bg-black/30 p-2 text-xs">
        <div className="text-slate-400 mb-0.5">Current assignment</div>
        {act ? (
          <div>
            <span className={act.demo ? 'text-orange-300' : 'text-amber-200'}>{act.stage}</span> — {act.title}
            {act.demo && <span className="ml-1 rounded bg-orange-600 px-1 text-[10px] font-bold text-white">DEMO</span>}
          </div>
        ) : (
          <div className="text-slate-400">Nothing assigned. {a.name} is on stand-by or a break.</div>
        )}
      </div>
      <div className="mt-2 text-[11px] text-slate-400">Owns stages: {mine.map((s) => s.label).join(' · ') || '—'}</div>
      <div className="mt-1 text-[11px] text-slate-500">
        Status shows the stage a person set on the dashboard. No automated work engine is connected to this studio yet.
        {milestones.some((m) => !m.demo) ? '' : ' No milestones recorded.'}
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => enterStudio(camFor)} className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-semibold text-[#25262b]">
          Go to workstation
        </button>
      </div>
    </aside>
  )
}

// ------------------------------------------------------------------------------------------------ dashboard
const SECTIONS = [
  { id: 'projects', title: 'Active content projects', stages: null },
  { id: 'research', title: 'Research queue', stages: ['research', 'ideas'] },
  { id: 'approval', title: 'Scripts & ideas awaiting approval', stages: ['director_approval'] },
  { id: 'editing', title: 'Editing status', stages: ['assets', 'editing'] },
  { id: 'render', title: 'Rendering jobs', stages: ['rendering'] },
  { id: 'review', title: 'Videos awaiting review', stages: ['review', 'rights', 'human_approval'] },
  { id: 'publish', title: 'Publishing queue', stages: ['publishing'] },
]

function ProjectCard({ p }) {
  const advance = useStudioStore((s) => s.advanceProject)
  const remove = useStudioStore((s) => s.removeProject)
  const lastError = useStudioStore((s) => s.lastError)
  const stage = STAGE_BY_ID[p.stageId]
  const [ev, setEv] = useState({})
  const [msg, setMsg] = useState(null)
  const gate = stage?.gate
  const owner = STUDIO_AGENTS[stage?.owner]
  const preview = gate ? checkGate(p, ev) : null
  const done = p.status === 'done'
  return (
    <li className="rounded-lg border border-slate-700/70 bg-slate-900/70 p-2.5 text-xs">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-100 truncate">
            {p.title} {p.demo && <span className="ml-1 rounded bg-orange-600 px-1 text-[10px] font-bold text-white">DEMO</span>}
          </div>
          <div className="text-slate-400">
            {done ? 'Finished' : <>Stage {STAGES.indexOf(stage) + 1}/{STAGES.length}: <span className="text-amber-200">{stage.label}</span> · owner {owner?.name}</>}
          </div>
          {p.evidence?.publishedUrl && <div className="text-emerald-300 truncate">Recorded publish URL: {p.evidence.publishedUrl}</div>}
        </div>
        <button type="button" onClick={() => remove(p.id)} className="text-slate-500 hover:text-rose-400" aria-label="Delete project">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {!done && (
        <div className="mt-2 space-y-1.5">
          {gate === 'director' && (
            <input className="w-full rounded bg-slate-800 px-2 py-1 outline-none" placeholder="Approved by (your name, acting as creative director)" onChange={(e) => setEv({ ...ev, approvedBy: e.target.value.trim() })} />
          )}
          {gate === 'human' && (
            <input className="w-full rounded bg-slate-800 px-2 py-1 outline-none" placeholder="Approved by (your name)" onChange={(e) => setEv({ ...ev, approvedBy: e.target.value.trim() })} />
          )}
          {gate === 'rights' && (
            <>
              <label className="flex items-start gap-1.5 text-slate-300">
                <input type="checkbox" className="mt-0.5" onChange={(e) => setEv({ ...ev, rightsConfirmed: e.target.checked })} />
                <span>Every clip, image, music track and quote used is owned, properly licensed, or otherwise legally permitted.</span>
              </label>
              <input className="w-full rounded bg-slate-800 px-2 py-1 outline-none" placeholder="Sources & licences (e.g. own footage; CC BY track X)" onChange={(e) => setEv({ ...ev, rightsNote: e.target.value })} />
            </>
          )}
          {gate === 'publish' && (
            <>
              <div className="rounded bg-amber-950/60 border border-amber-500/30 p-1.5 text-amber-200">
                No publishing integration is connected, so RellyBee cannot publish for you. Publish it yourself, then record it here.
              </div>
              <label className="flex items-start gap-1.5 text-slate-300">
                <input type="checkbox" className="mt-0.5" onChange={(e) => setEv({ ...ev, publishAuthorized: e.target.checked })} />
                <span>I explicitly authorize this video to be published on the channel.</span>
              </label>
              <input className="w-full rounded bg-slate-800 px-2 py-1 outline-none" placeholder="URL of the published video" onChange={(e) => setEv({ ...ev, publishedUrl: e.target.value })} />
            </>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!!preview}
              onClick={() => {
                const r = advance(p.id, ev)
                setMsg(r.error || null)
              }}
              className="rounded bg-amber-400 px-2 py-1 font-semibold text-[#25262b] disabled:opacity-40"
            >
              {gate === 'publish' ? 'Record as published' : gate ? 'Approve & continue' : 'Mark stage complete'}
            </button>
            {preview && gate && <span className="text-slate-500">{preview}</span>}
            {msg && <span className="text-rose-400">{msg}</span>}
          </div>
          {!p.demo && <div className="text-[10px] text-slate-500">A person sets stage status; no automated worker is attached yet.</div>}
        </div>
      )}
      <span className="sr-only">{lastError}</span>
    </li>
  )
}

function StudioDashboard() {
  const setDashboard = useStudioStore((s) => s.setDashboard)
  const projects = useStudioStore((s) => s.projects)
  const demoProjects = useStudioStore((s) => s.demoProjects)
  const demoOn = useStudioStore((s) => s.demoOn)
  const setDemo = useStudioStore((s) => s.setDemo)
  const create = useStudioStore((s) => s.createProject)
  const research = useStudioStore((s) => s.research)
  const fetchSuggestions = useStudioStore((s) => s.fetchResearchSuggestions)
  const [title, setTitle] = useState('')
  const all = [...projects, ...demoProjects]
  const active = all.filter((p) => p.status === 'active')
  const done = all.filter((p) => p.status === 'done')
  return (
    <section className="fixed inset-x-2 top-24 bottom-2 sm:inset-x-auto sm:right-2 sm:w-[30rem] z-40 overflow-y-auto rounded-2xl border border-amber-500/40 bg-[#17181c]/95 text-slate-100 shadow-2xl backdrop-blur-md p-3 custom-scroll">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">RellyBee <span className="text-amber-300">Studio Dashboard</span></h2>
        <button type="button" onClick={() => setDashboard(false)} className="p-1 rounded-full hover:bg-slate-800" aria-label="Close dashboard">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-2 rounded-lg border border-slate-700 bg-black/30 p-2 text-[11px] text-slate-300 space-y-0.5">
        <div><b className="text-amber-300">Data source:</b> projects you create here (stored in this browser) {demoOn && <span className="text-orange-300">+ DEMO samples</span>}</div>
        <div><b className="text-amber-300">Production backend:</b> not connected (no <code>/api/studio</code> service exists yet) — stage changes are manual.</div>
        <div><b className="text-amber-300">Separate from Vedaverse:</b> no revenue, MRR or subscriber figures are shown or invented here.</div>
        <label className="mt-1 flex items-center gap-1.5">
          <input type="checkbox" checked={demoOn} onChange={(e) => setDemo(e.target.checked)} />
          <span>Show labelled <b>demo</b> projects (visual sample only; silent, never counted as real work)</span>
        </label>
      </div>

      <form
        className="mt-2 flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault()
          if (create(title)) setTitle('')
        }}
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New content project title…" className="flex-1 rounded-lg bg-slate-800 px-2 py-1.5 text-xs outline-none" />
        <button type="submit" className="rounded-lg bg-amber-400 px-3 text-xs font-semibold text-[#25262b]">Add</button>
      </form>

      <div className="mt-3 grid grid-cols-3 gap-1.5 text-center text-[11px]">
        {[['Active', active.length], ['Finished', done.length], ['Demo', demoProjects.length]].map(([k, v]) => (
          <div key={k} className="rounded-lg bg-slate-800/70 py-1.5"><div className="text-base font-semibold text-amber-300">{v}</div>{k}</div>
        ))}
      </div>

      {SECTIONS.map((sec) => {
        const list = sec.stages ? active.filter((p) => sec.stages.includes(p.stageId)) : active
        return (
          <div key={sec.id} className="mt-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-200/90">{sec.title} <span className="text-slate-500">({list.length})</span></h3>
            {list.length ? <ul className="mt-1 space-y-1.5">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</ul> : <p className="mt-1 text-xs text-slate-500">Nothing here.</p>}
            {sec.id === 'research' && (
              <div className="mt-1.5 rounded-lg border border-slate-700/70 p-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Movie reference suggestions (titles/years only, from the existing media API)</span>
                  <button type="button" onClick={() => fetchSuggestions('')} className="rounded bg-slate-700 px-2 py-0.5 hover:bg-slate-600">Load</button>
                </div>
                {research.status === 'loading' && <p className="mt-1 text-slate-400">Loading…</p>}
                {research.status === 'empty' && <p className="mt-1 text-slate-400">No results (source: {research.source || 'none'} — the backend has no movie API configured).</p>}
                {research.status === 'error' && <p className="mt-1 text-rose-400">Backend not reachable ({research.error}).</p>}
                {research.status === 'ok' && (
                  <ul className="mt-1 space-y-0.5">
                    {research.items.map((m) => (
                      <li key={`${m.tmdb_id}${m.title}`} className="flex items-center justify-between gap-2">
                        <span className="truncate">{m.title} <span className="text-slate-500">{m.year}</span></span>
                        <button type="button" onClick={() => create(`Research: ${m.title}`, { reference: { title: m.title, year: m.year } })} className="shrink-0 text-amber-300 hover:underline">+ project</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        )
      })}

      <div className="mt-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-200/90">Published videos <span className="text-slate-500">({done.filter((p) => !p.demo).length})</span></h3>
        {done.length ? (
          <ul className="mt-1 space-y-1.5">{done.map((p) => <ProjectCard key={p.id} p={p} />)}</ul>
        ) : (
          <p className="mt-1 text-xs text-slate-500">No videos recorded as published.</p>
        )}
      </div>
      <div className="mt-3 rounded-lg border border-slate-700 bg-black/30 p-2 text-xs text-slate-400">
        <b className="text-amber-200/90">Channel analytics:</b> not connected. No subscriber, view or revenue numbers are shown until a real analytics source is connected.
      </div>
      <p className="mt-2 text-[10px] text-slate-500">
        Only use footage, music and images you own, have licensed, or are legally permitted to use. RellyBee never downloads films or publishes automatically.
        Employees: {STUDIO_AGENT_IDS.map((i) => STUDIO_AGENTS[i].name).join(', ')} · camera presets: {Object.values(RB_CAMERAS).map((c) => c.label).join(', ')}
      </p>
    </section>
  )
}
