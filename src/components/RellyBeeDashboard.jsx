import React, { useState } from 'react'
import { CheckCircle2, Clapperboard, Coffee, Film, Play, Plus, ShieldCheck, X } from 'lucide-react'
import { useRellyBeeStore } from '../store/useRellyBeeStore'
import { RB_AGENTS } from '../scene/rellybeeLayout'

export default function RellyBeeDashboard() {
  const {
    mode,
    channelConnected,
    agents,
    projects,
    selectedAgentId,
    dashboardOpen,
    setDashboardOpen,
    selectAgent,
    createProject,
    advanceProject,
    approveProject,
    toggleAgent,
  } = useRellyBeeStore()

  const [title, setTitle] = useState('')
  const [formatType, setFormatType] = useState('Shorts + Long')
  const [busy, setBusy] = useState(false)

  if (!dashboardOpen) return null

  const selectedAgent = agents.find((a) => a.agent_id === selectedAgentId) || {
    agent_id: selectedAgentId,
    ...(RB_AGENTS[selectedAgentId] || RB_AGENTS.rex),
    status: 'idle',
    paused: false,
    current_task: 'Standing by at studio desk',
  }

  const countBy = (list) => projects.filter((p) => list.includes(p.stage)).length

  return (
    <aside className="fixed top-14 left-2 bottom-14 z-30 w-[min(92vw,390px)] rounded-2xl bg-stone-950/92 border border-amber-500/35 backdrop-blur-xl shadow-2xl flex flex-col text-xs text-amber-50">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-stone-800">
        <div className="flex items-center gap-2">
          <Clapperboard className="w-4 h-4 text-amber-400" />
          <div>
            <div className="font-semibold text-sm text-amber-200">RellyBee Creative Studio</div>
            <div className="text-[10px] text-amber-400/80 uppercase tracking-wider">
              {channelConnected ? 'Live Channel Connected' : 'Development / Demo Workflow'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDashboardOpen(false)}
          className="p-1 rounded-lg hover:bg-stone-800 text-stone-400"
          aria-label="Close RellyBee Dashboard"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3">
        {/* Independent Studio Pipeline Counts (No fabricated revenue/views) */}
        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="p-2 rounded-lg bg-stone-900/90 border border-stone-800">
            <div className="text-[10px] text-stone-400">Research/Script</div>
            <div className="text-sm font-bold text-amber-300">
              {countBy(['movie_research', 'idea_generation', 'director_approval', 'scriptwriting'])}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-stone-900/90 border border-stone-800">
            <div className="text-[10px] text-stone-400">Edit/Render/QA</div>
            <div className="text-sm font-bold text-sky-300">
              {countBy(['voiceover', 'visual_assets', 'video_editing', 'rendering', 'screening_review'])}
            </div>
          </div>
          <div className="p-2 rounded-lg bg-stone-900/90 border border-stone-800">
            <div className="text-[10px] text-stone-400">Publish Queue</div>
            <div className="text-sm font-bold text-emerald-300">
              {countBy(['copyright_check', 'human_approval', 'publishing', 'analytics'])}
            </div>
          </div>
        </div>

        {/* Channel Analytics Notice */}
        <div className="px-2.5 py-2 rounded-lg bg-stone-900/70 border border-stone-800 text-[11px] text-stone-300">
          {channelConnected
            ? 'YouTube webhook connected. Analytics sync after authorized publishing.'
            : 'Channel analytics not connected yet (Development/Demo mode — zero fabricated views or subscribers).'}
        </div>

        {/* 6 Creative Employees */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">Creative Team (6)</div>
          <div className="grid grid-cols-3 gap-1.5">
            {Object.entries(RB_AGENTS).map(([id, cfg]) => {
              const live = agents.find((a) => a.agent_id === id)
              const sel = selectedAgentId === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectAgent(id, true)}
                  className={`p-1.5 rounded-lg border text-left transition-colors ${
                    sel
                      ? 'bg-amber-500/20 border-amber-400/60 text-white'
                      : 'bg-stone-900/70 border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="font-semibold text-[11px]">{cfg.name}</div>
                  <div className="text-[10px] text-stone-400 truncate">{live?.paused ? 'Break' : live?.status || 'Ready'}</div>
                </button>
              )
            })}
          </div>

          <div className="p-2.5 rounded-xl bg-stone-900/80 border border-stone-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-amber-200">
                {selectedAgent.name} — {selectedAgent.role}
              </div>
              <div className="text-[10px] text-stone-400 truncate">{selectedAgent.current_task}</div>
            </div>
            <button
              type="button"
              onClick={() => toggleAgent(selectedAgent.agent_id)}
              className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-[11px] flex items-center gap-1 shrink-0"
            >
              {selectedAgent.paused ? <Play className="w-3 h-3 text-emerald-400" /> : <Coffee className="w-3 h-3 text-amber-400" />}
              <span>{selectedAgent.paused ? 'Resume' : 'Break'}</span>
            </button>
          </div>
        </div>

        {/* New Movie Project Form */}
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!title.trim() || busy) return
            setBusy(true)
            try {
              await createProject(title.trim(), formatType)
              setTitle('')
            } finally {
              setBusy(false)
            }
          }}
          className="p-2.5 rounded-xl bg-stone-900/80 border border-stone-800 space-y-2"
        >
          <div className="text-[11px] font-semibold text-amber-200 flex items-center gap-1">
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>New Licensed / Commentary Film Project</span>
          </div>
          <input
            type="text"
            placeholder="e.g. Solaris Bay — Original Commentary & Breakdown"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-stone-950 border border-stone-800 text-stone-100 placeholder-stone-500 text-[11px]"
          />
          <div className="flex gap-1.5">
            <select
              value={formatType}
              onChange={(e) => setFormatType(e.target.value)}
              className="px-2 py-1.5 rounded-lg bg-stone-950 border border-stone-800 text-stone-200 text-[11px]"
            >
              <option>Shorts + Long</option>
              <option>YouTube Shorts</option>
              <option>Long Video</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-medium text-[11px]"
            >
              {busy ? 'Creating...' : 'Start Research'}
            </button>
          </div>
        </form>

        {/* Active Production Projects */}
        <div className="space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">Production Queue</div>
          {projects.length === 0 ? (
            <p className="text-stone-400 text-[11px]">No active projects yet. Start a commentary/breakdown project above.</p>
          ) : (
            projects.map((p) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-stone-900/85 border border-stone-800 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold uppercase">
                    {String(p.stage).replace(/_/g, ' ')}
                  </span>
                  <span className="text-[10px] text-stone-400">{p.format_type}</span>
                </div>
                <div className="font-semibold text-stone-100 flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="truncate">{p.title}</span>
                </div>
                <div className="text-[10px] text-stone-400">
                  Owner: <span className="text-amber-300">{RB_AGENTS[p.assigned_agent]?.name || p.assigned_agent}</span> ·{' '}
                  {p.mode === 'development_demo' ? 'Demo Workflow' : 'Live'}
                </div>

                {p.stage === 'human_approval' && !p.human_approved ? (
                  <button
                    type="button"
                    onClick={() => approveProject(p.id)}
                    className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-[11px] flex items-center justify-center gap-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Authorize & Approve Publishing</span>
                  </button>
                ) : p.stage !== 'analytics' ? (
                  <button
                    type="button"
                    onClick={() => advanceProject(p.id)}
                    className="w-full py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-amber-200 font-medium text-[11px]"
                  >
                    Advance Stage →
                  </button>
                ) : (
                  <div className="flex items-center gap-1 text-[10px] text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed Workflow</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  )
}
