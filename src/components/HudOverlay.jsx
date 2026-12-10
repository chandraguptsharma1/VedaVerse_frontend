import React, { useState } from 'react'
import {
  Activity,
  Briefcase,
  Check,
  Crosshair,
  Film,
  Flame,
  Gamepad2,
  Home,
  Monitor,
  RotateCcw,
  Users,
  Clapperboard,
  Coffee,
  Copy,
  FileCode2,
  IndianRupee,
  Layers,
  Palmtree,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  Radio,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import TimeControls from './TimeControls'
import SoundControls from './SoundControls'
import AgentProfile from './AgentProfile'
import { useStudioStore } from '../store/useStudioStore'

const VEDAVERSE_DOCK = [
  { id: 'island', label: 'Island', icon: Palmtree },
  { id: 'overview', label: 'Vedaverse', icon: Home },
  { id: 'rellybee', label: 'RellyBee', icon: Clapperboard },
  { id: 'workstations', label: 'Desks', icon: Monitor },
  { id: 'desk', label: 'Agent desk', icon: Crosshair },
  { id: 'meeting', label: 'Meeting', icon: Users },
  { id: 'lounge', label: 'Lounge', icon: Gamepad2 },
  { id: 'founder', label: 'Founder', icon: Briefcase },
  { id: 'coffee', label: 'Coffee', icon: Coffee },
  { id: 'coding', label: 'Coding Lab', icon: FileCode2 },
  { id: 'outdoor_cinema', label: 'Cinema', icon: Film },
  { id: 'campfire', label: 'Beach', icon: Flame },
  { id: 'reset', label: 'Reset', icon: RotateCcw },
]

const RELLYBEE_DOCK = [
  { id: 'island', label: 'Island', icon: Palmtree },
  { id: 'overview', label: 'Vedaverse', icon: Home },
  { id: 'rb_overview', label: 'RellyBee', icon: Clapperboard },
  { id: 'rb_research', label: 'Research', icon: Briefcase },
  { id: 'rb_editing', label: 'Editing', icon: Monitor },
  { id: 'rb_booth', label: 'Rec Booth', icon: Radio },
  { id: 'rb_design', label: 'Design', icon: Sparkles },
  { id: 'rb_theatre', label: 'Theatre', icon: Film },
  { id: 'outdoor_cinema', label: 'Cinema', icon: Film },
  { id: 'campfire', label: 'Beach', icon: Flame },
  { id: 'reset', label: 'Reset', icon: RotateCcw },
]

const TABS = [
  { id: 'agents', label: 'Agents', icon: Activity },
  { id: 'opportunities', label: 'ROI Opps', icon: TrendingUp },
  { id: 'specs', label: 'MVP Specs', icon: FileCode2 },
  { id: 'radar', label: 'Radar', icon: Radio },
  { id: 'media', label: 'Media', icon: Flame },
  { id: 'revenue', label: 'Revenue', icon: IndianRupee },
]

export default function HudOverlay() {
  const {
    wsConnected,
    agents,
    opportunities,
    productSpecs,
    quickLeads,
    liveProducts,
    revenueEvents,
    agentLogs,
    teamMessages,
    missions,
    mediaJobs,
    latestMovies,
    movieProjects,
    stats,
    drawerOpen,
    activeTab,
    selectedAgentId,
    saleToast,
    busySpecIds,
    setDrawerOpen,
    setActiveTab,
    selectAgent,
    setCameraPreset,
    triggerAgent,
    toggleAgent,
    generateSpec,
    updateOpportunityStatus,
    addLiveProduct,
    simulateSale,
    buildAndDownloadZip,
    submitRequirementToCodingLab,
    codingBuilds,
    apiBaseUrl,
    dismissSaleToast,
    setView,
    activeOffice,
    enterOffice,
    cameraPreset,
    quality,
    setQuality,
    submitMission,
    triggerTeamSync,
    askAgent,
    runMediaPipeline,
    advanceMediaJob,
    fetchLatestMovies,
    createShortsFromMovie,
    fetchMovieProjects,
  } = useOfficeStore()

  const [copiedId, setCopiedId] = useState(null)
  const [prodName, setProdName] = useState('')
  const [prodMarket, setProdMarket] = useState('RapidAPI')
  const [prodUrl, setProdUrl] = useState('')
  const [prodPrice, setProdPrice] = useState('399')
  const [missionGoal, setMissionGoal] = useState('')
  const [missionBusy, setMissionBusy] = useState(false)
  const [askText, setAskText] = useState('')
  const [askBusy, setAskBusy] = useState(false)
  const [mediaBusy, setMediaBusy] = useState(false)
  const [buildingSpecId, setBuildingSpecId] = useState(null)
  const [reqText, setReqText] = useState('')
  const [reqMarket, setReqMarket] = useState('auto')
  const [reqBusy, setReqBusy] = useState(false)

  const [movieSort, setMovieSort] = useState('popularity.desc')
  const [movieQuery, setMovieQuery] = useState('')
  const [moviesBusy, setMoviesBusy] = useState(false)
  const [creatingMovieKey, setCreatingMovieKey] = useState(null)

  const selectedAgent = agents.find((a) => a.agent_id === selectedAgentId)
  const filteredLogs = agentLogs.filter((l) => !selectedAgentId || l.agent_id === selectedAgentId)

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const handleAddProduct = async (e) => {
    e.preventDefault()
    if (!prodName.trim() || !prodUrl.trim()) return
    const ok = await addLiveProduct({
      name: prodName.trim(),
      marketplace: prodMarket,
      health_url: prodUrl.trim(),
      price_inr: Number(prodPrice) || 399,
    })
    if (ok) {
      setProdName('')
      setProdUrl('')
    }
  }

  return (
    <>
      {/* Top Single-Row Compact Glassmorphic Bar */}
      <header className="fixed top-2 left-2 right-2 z-30 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-950/75 border border-slate-800/80 backdrop-blur-md shadow-lg">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              wsConnected ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400 animate-pulse'
            }`}
            title={wsConnected ? 'Live WebSocket Connected' : 'Reconnecting...'}
          />
          <button
            type="button"
            onClick={() => setView('island')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700/70 text-slate-200 text-[11px] shrink-0"
            title="Back to the island"
          >
            <Palmtree className="w-3 h-3 text-emerald-400" />
            <span className="hidden sm:inline">Island</span>
          </button>
          <span className="text-xs font-semibold tracking-tight text-slate-100 truncate hidden sm:inline">
            VedaVerse
          </span>

          {/* Live MRR Pill */}
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold shrink-0">
            <IndianRupee className="w-3 h-3" />
            <span>{Math.round(stats.mrr_inr).toLocaleString('en-IN')}</span>
            <span className="text-[10px] text-emerald-400/80 font-normal">MRR</span>
          </div>

          {/* Live Products Pill */}
          <div className="hidden md:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/70 text-slate-300 text-xs shrink-0">
            <Layers className="w-3 h-3 text-sky-400" />
            <span>{liveProducts.length} Live</span>
          </div>
        </div>

        {/* Camera Presets + Simulate Sale + Drawer Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:block">
            <TimeControls />
          </div>
          <SoundControls />
          <select
            value={quality}
            onChange={(e) => setQuality(e.target.value)}
            className="hidden sm:block whitespace-nowrap shrink-0 bg-slate-900/85 border border-slate-700/80 rounded-lg px-1.5 py-1 text-[11px] text-slate-200 outline-none"
            title="Render quality"
            aria-label="Render quality"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <button
            type="button"
            onClick={simulateSale}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11px] font-medium transition-colors active:scale-95"
          >
            <Zap className="w-3 h-3" />
            <span>Simulate Sale</span>
          </button>

          <button
            type="button"
            onClick={() => useStudioStore.getState().enterStudio('overview')}
            className={`flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${'bg-stone-900/90 hover:bg-stone-800 border-amber-500/40 text-amber-300'}`}
          >
            <Clapperboard className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">RellyBee</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(!drawerOpen)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-medium transition-colors"
            aria-label="Toggle Inspector"
          >
            {drawerOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{drawerOpen ? 'Hide' : 'Inspector'}</span>
          </button>
        </div>
      </header>

      {/* Camera dock */}
      <nav
        className={`fixed bottom-2 left-2 z-20 flex flex-wrap items-center gap-1 max-w-[calc(100vw-1rem)] transition-[right] ${
          drawerOpen ? 'sm:max-w-[calc(100vw-420px)]' : ''
        }`}
      >
        <div className="flex items-center gap-0.5 bg-slate-950/80 border border-slate-800 rounded-xl p-0.5 backdrop-blur-md overflow-x-auto custom-scroll">
          {VEDAVERSE_DOCK.map((c) => {
            const Icon = c.icon
            const on = cameraPreset.name === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  if (c.id === 'island') setView('island')
                  else if (c.id === 'rellybee') useStudioStore.getState().enterStudio('overview')
                  else if (c.id === 'overview') enterOffice('vedaverse')
                  else setCameraPreset(c.id)
                }}
                className={`flex items-center gap-1 px-2 py-1 text-[11px] rounded-lg whitespace-nowrap transition-colors ${
                  on ? 'bg-sky-500/20 text-sky-200' : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
                title={c.id === 'desk' ? `Focus ${selectedAgent?.name || 'selected agent'}'s desk` : c.label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{c.label}</span>
              </button>
            )
          })}
        </div>
        <div className="lg:hidden">
          <TimeControls compact />
        </div>
      </nav>

      {/* Floating Sale Celebration Toast */}
      {saleToast && (
        <div
          onClick={dismissSaleToast}
          className="fixed top-14 left-1/2 -translate-x-1/2 z-40 cursor-pointer flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-950/90 border border-emerald-400/60 text-emerald-200 text-xs font-semibold shadow-xl shadow-emerald-500/20 backdrop-blur-md animate-bounce"
        >
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>
            +₹{Math.round(saleToast.amount_inr)} {saleToast.event_type === 'subscription' ? 'Subscription' : 'Sale'}! ·{' '}
            {saleToast.product_name}
          </span>
        </div>
      )}

      {/* Collapsible Right-Hand Inspector Drawer */}
      <aside
        className={`fixed top-14 right-2 bottom-2 z-30 w-[min(92vw,390px)] rounded-2xl bg-slate-950/88 border border-slate-800/90 backdrop-blur-xl shadow-2xl flex flex-col transition-transform duration-300 ${
          drawerOpen ? 'translate-x-0' : 'translate-x-[110%]'
        }`}
      >
        {/* Tabs */}
        <nav className="flex items-center gap-1 p-1.5 border-b border-slate-800/80 overflow-x-auto custom-scroll shrink-0">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto custom-scroll p-3 space-y-3 text-xs">
          {/* TAB 1: AGENTS & LIVE LOGS */}
          {activeTab === 'agents' && (
            <>
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!missionGoal.trim() || missionBusy) return
                  setMissionBusy(true)
                  try {
                    await submitMission(missionGoal.trim())
                    setMissionGoal('')
                  } finally {
                    setMissionBusy(false)
                  }
                }}
                className="p-2.5 rounded-xl bg-indigo-950/35 border border-indigo-500/30 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-indigo-200 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Founder Mission & Team Sync</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => fetch(`${apiBaseUrl}/api/manager/autopilot`, { method: 'POST' })}
                      className="px-2 py-0.5 rounded-md bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-200 text-[10px] font-medium"
                      title="Run Master Manager Atlas Autopilot & send Telegram Action Brief"
                    >
                      Autopilot
                    </button>
                    <button
                      type="button"
                      onClick={() => triggerTeamSync()}
                      className="px-2 py-0.5 rounded-md bg-indigo-500/20 hover:bg-indigo-500/35 text-indigo-200 text-[10px] font-medium"
                    >
                      Sync Now
                    </button>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. Build a weekend 3D/AI micro-tool for Shopify..."
                    value={missionGoal}
                    onChange={(e) => setMissionGoal(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-slate-100 placeholder-slate-500 text-[11px]"
                  />
                  <button
                    type="submit"
                    disabled={missionBusy}
                    className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-medium shrink-0"
                  >
                    {missionBusy ? 'Syncing...' : 'Assign'}
                  </button>
                </div>
                {missions[0] && (
                  <div className="text-[10px] text-slate-300 bg-slate-950/50 rounded-lg px-2 py-1 border border-slate-800/70">
                    <span className="text-indigo-300 font-semibold">Active:</span> {missions[0].goal}
                  </div>
                )}
              </form>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.entries(AGENT_LAYOUT).map(([id, cfg]) => {
                  const ag = agents.find((a) => a.agent_id === id)
                  const isSel = selectedAgentId === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectAgent(id, true)}
                      className={`p-1.5 rounded-lg border text-left transition-colors ${
                        isSel
                          ? 'bg-sky-500/15 border-sky-500/50 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-semibold truncate text-[11px]">{ag?.name || cfg.label.split('·')[0]}</div>
                      <div className="text-[10px] text-slate-400 truncate capitalize">{ag?.status || 'idle'}</div>
                    </button>
                  )
                })}
              </div>

              {selectedAgent && (
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-100 text-sm">
                        {selectedAgent.name} — {selectedAgent.role}
                      </div>
                      <div className="text-[11px] text-slate-400">{selectedAgent.zone}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-sky-300 capitalize">
                      {selectedAgent.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">{selectedAgent.current_task}</p>
                  <AgentProfile agentId={selectedAgent.agent_id} />
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => triggerAgent(selectedAgent.agent_id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Scan Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleAgent(selectedAgent.agent_id)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium"
                    >
                      {selectedAgent.paused ? (
                        <>
                          <Play className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Resume</span>
                        </>
                      ) : (
                        <>
                          <Coffee className="w-3.5 h-3.5 text-purple-400" />
                          <span>Send to Lounge</span>
                        </>
                      )}
                    </button>
                  </div>
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!askText.trim() || askBusy) return
                      setAskBusy(true)
                      try {
                        await askAgent(selectedAgent.agent_id, askText.trim())
                        setAskText('')
                      } finally {
                        setAskBusy(false)
                      }
                    }}
                    className="flex gap-1.5 pt-1"
                  >
                    <input
                      type="text"
                      placeholder={`Ask ${selectedAgent.name} anything...`}
                      value={askText}
                      onChange={(e) => setAskText(e.target.value)}
                      className="flex-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-[11px]"
                    />
                    <button
                      type="submit"
                      disabled={askBusy}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 disabled:opacity-50 text-white text-[11px] font-medium"
                    >
                      {askBusy ? '...' : 'Ask'}
                    </button>
                  </form>
                </div>
              )}

              {teamMessages.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">Team Collaboration Feed</div>
                  {teamMessages.slice(0, 8).map((tm, idx) => (
                    <div
                      key={tm.id || idx}
                      className="p-2 rounded-lg bg-indigo-950/25 border border-indigo-800/40 text-[11px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-[10px] text-indigo-300/80">
                        <span className="font-semibold">{tm.from_agent} → {tm.to_agent}</span>
                        <span className="uppercase">{tm.topic}</span>
                      </div>
                      <p className="text-slate-200 leading-snug">{tm.content}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Live Agent Logs</div>
                {filteredLogs.length === 0 ? (
                  <p className="text-slate-500 italic">No logs recorded yet.</p>
                ) : (
                  filteredLogs.slice(0, 18).map((log, idx) => (
                    <div
                      key={log.id || idx}
                      className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 text-[11px] space-y-0.5"
                    >
                      <div className="flex items-center justify-between text-[10px] text-slate-500">
                        <span className="font-medium text-sky-400">{log.agent_id}</span>
                        <span>{log.level}</span>
                      </div>
                      <p className="text-slate-200 leading-snug">{log.message}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* TAB 2: ROI OPPORTUNITIES */}
          {activeTab === 'opportunities' && (
            <div className="space-y-2.5">
              {opportunities.length === 0 ? (
                <p className="text-slate-400">Scanning for zero-dependency product opportunities...</p>
              ) : (
                opportunities.map((opp) => (
                  <div key={opp.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-semibold">
                        {opp.marketplace}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                        ROI {Number(opp.roi_score).toFixed(1)}/10
                      </span>
                    </div>
                    <h3 className="font-semibold text-slate-100 leading-snug">{opp.title}</h3>
                    <p className="text-[11px] text-slate-400 line-clamp-3">{opp.pain_point}</p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>{opp.pricing_tier}</span>
                      <span className="capitalize">Status: {opp.status.replace('_', ' ')}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        disabled={Boolean(busySpecIds[opp.id])}
                        onClick={() => generateSpec(opp.id)}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-amber-600/90 hover:bg-amber-500 disabled:opacity-50 text-white font-medium text-[11px]"
                      >
                        {busySpecIds[opp.id] ? 'Drafting Spec...' : 'Generate MVP Spec'}
                      </button>
                      {opp.status === 'new' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateOpportunityStatus(opp.id, 'approved')}
                            className="px-2 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 text-[11px]"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => updateOpportunityStatus(opp.id, 'dismissed')}
                            className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 text-[11px]"
                          >
                            Dismiss
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}

              {movieProjects.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">Connected Movie Studio Projects</div>
                  {movieProjects.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-800/70 last:border-b-0">
                      <span className="text-slate-200 truncate">#{p.id} {p.title}</span>
                      <span className="text-[10px] text-emerald-300 shrink-0">{p.status} ({p.progress_percent || 0}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WEEKEND MVP SPECS & CODING LAB */}
          {activeTab === 'specs' && (
            <div className="space-y-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (!reqText.trim() || reqBusy) return
                  setReqBusy(true)
                  try {
                    await submitRequirementToCodingLab(reqText.trim(), reqMarket)
                    setReqText('')
                  } finally {
                    setReqBusy(false)
                  }
                }}
                className="p-2.5 rounded-xl bg-emerald-950/35 border border-emerald-500/35 space-y-2"
              >
                <div className="text-[11px] font-semibold text-emerald-200 flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>New Requirement → Coding Lab (.zip)</span>
                </div>
                <input
                  type="text"
                  placeholder="e.g. Chrome tool to export LinkedIn saved posts to CSV"
                  value={reqText}
                  onChange={(e) => setReqText(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-[11px]"
                />
                <div className="flex gap-1.5">
                  <select
                    value={reqMarket}
                    onChange={(e) => setReqMarket(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 text-[11px]"
                  >
                    <option value="auto">Auto Marketplace</option>
                    <option value="Chrome Web Store">Chrome Web Store</option>
                    <option value="RapidAPI">RapidAPI</option>
                    <option value="Gumroad">Gumroad</option>
                    <option value="Shopify">Shopify</option>
                  </select>
                  <button
                    type="submit"
                    disabled={reqBusy}
                    className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-[11px]"
                  >
                    {reqBusy ? 'Coders Building...' : 'Assign & Build .zip'}
                  </button>
                </div>
              </form>

              {codingBuilds.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900/75 border border-emerald-500/30 space-y-1.5">
                  <div className="text-[10px] font-semibold text-emerald-300 uppercase">Ready-to-Sell .zip Builds</div>
                  {codingBuilds.slice(0, 4).map((b) => (
                    <div key={b.id || b.spec_id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-800/70 last:border-b-0">
                      <span className="text-slate-100 truncate">{b.product_name}</span>
                      <a
                        href={`${apiBaseUrl}/api/coding/download/${b.spec_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2 py-0.5 rounded bg-emerald-600/80 hover:bg-emerald-500 text-white text-[10px] font-medium shrink-0"
                      >
                        Download .zip
                      </a>
                    </div>
                  ))}
                </div>
              )}
              {productSpecs.length === 0 ? (
                <p className="text-slate-400">
                  Click "Generate MVP Spec" on any ROI Opportunity to draft a weekend blueprint and SEO listing.
                </p>
              ) : (
                productSpecs.map((spec) => (
                  <div key={spec.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-amber-300 text-sm">{spec.product_name}</h3>
                        <p className="text-[11px] text-slate-300">{spec.tagline}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(`${spec.seo_listing_title}\n\n${spec.seo_listing_description}`, spec.id)
                        }
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                        title="Copy SEO Store Copy"
                      >
                        {copiedId === spec.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(spec.tech_stack || []).map((tech, i) => (
                        <span key={i} className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 text-[10px]">
                          {tech}
                        </span>
                      ))}
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase mb-1">MVP Features</div>
                      <ul className="list-disc list-inside space-y-0.5 text-[11px] text-slate-300">
                        {(spec.mvp_features || []).map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase mb-1">Weekend Build Plan</div>
                      <ul className="space-y-0.5 text-[11px] text-slate-300">
                        {(spec.weekend_build_plan || []).map((step, i) => (
                          <li key={i}>• {step}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 space-y-1">
                      <div className="text-[10px] font-semibold text-emerald-400 uppercase">SEO Store Listing</div>
                      <div className="font-medium text-slate-100">{spec.seo_listing_title}</div>
                      <p className="text-[11px] text-slate-400">{spec.seo_listing_description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={buildingSpecId === spec.id}
                      onClick={async () => {
                        setBuildingSpecId(spec.id)
                        try {
                          await buildAndDownloadZip(spec.id)
                        } finally {
                          setBuildingSpecId(null)
                        }
                      }}
                      className="w-full py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-[11px] flex items-center justify-center gap-1.5"
                    >
                      <FileCode2 className="w-3.5 h-3.5" />
                      <span>{buildingSpecId === spec.id ? 'Building Code .zip...' : 'Build & Download Product (.zip)'}</span>
                    </button>
                  </div>
                ))
              )}

              {movieProjects.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">Connected Movie Studio Projects</div>
                  {movieProjects.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-800/70 last:border-b-0">
                      <span className="text-slate-200 truncate">#{p.id} {p.title}</span>
                      <span className="text-[10px] text-emerald-300 shrink-0">{p.status} ({p.progress_percent || 0}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: QUICK-CASH & MARKET RADAR */}
          {activeTab === 'radar' && (
            <div className="space-y-2.5">
              {quickLeads.length === 0 ? (
                <p className="text-slate-400">No micro-gigs or market alerts captured yet.</p>
              ) : (
                quickLeads.map((lead) => (
                  <div key={lead.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          lead.category === 'micro_gig'
                            ? 'bg-rose-500/20 text-rose-300'
                            : lead.category === 'remote_job'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                        }`}
                      >
                        {lead.category === 'micro_gig'
                          ? 'Contract Gig (HN)'
                          : lead.category === 'remote_job'
                            ? 'Remote Job'
                            : 'Market Alert (Info)'}
                      </span>
                      <span className="text-[10px] text-slate-400">{lead.estimated_value}</span>
                    </div>
                    <h4 className="font-semibold text-slate-100">{lead.title}</h4>
                    <p className="text-[11px] text-slate-400">{lead.summary}</p>
                    <a
                      href={lead.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-[11px] text-sky-400 hover:underline"
                    >
                      Open Source ({lead.source}) →
                    </a>
                  </div>
                ))
              )}

              {movieProjects.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">Connected Movie Studio Projects</div>
                  {movieProjects.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-800/70 last:border-b-0">
                      <span className="text-slate-200 truncate">#{p.id} {p.title}</span>
                      <span className="text-[10px] text-emerald-300 shrink-0">{p.status} ({p.progress_percent || 0}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: MEDIA & TRAILER STUDIO */}
          {activeTab === 'media' && (
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-200">Media & Trailer Dept (6 Balanced Agents)</div>
                    <div className="text-[10px] text-slate-400">Scout → Topics → Script → Software → QA → Schedule</div>
                  </div>
                  <button
                    type="button"
                    disabled={mediaBusy}
                    onClick={async () => {
                      setMediaBusy(true)
                      try {
                        await runMediaPipeline()
                        await fetchMovieProjects()
                      } finally {
                        setMediaBusy(false)
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-[11px] font-medium shrink-0"
                  >
                    {mediaBusy ? 'Running...' : 'Run Cycle'}
                  </button>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-900/90 border border-sky-500/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-semibold text-sky-200">Movie Suggestion API (TMDB + Studio)</div>
                    <div className="text-[10px] text-slate-400">Fetch latest movies → generate topic & 9:16 Shorts</div>
                  </div>
                  <button
                    type="button"
                    disabled={moviesBusy}
                    onClick={async () => {
                      setMoviesBusy(true)
                      try {
                        await fetchLatestMovies(movieSort, movieQuery)
                        await fetchMovieProjects()
                      } finally {
                        setMoviesBusy(false)
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-[11px] font-medium shrink-0"
                  >
                    {moviesBusy ? 'Loading...' : 'Fetch Latest'}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <select
                    value={movieSort}
                    onChange={(e) => setMovieSort(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
                  >
                    <option value="popularity.desc">Trending</option>
                    <option value="primary_release_date.desc">Latest Releases</option>
                    <option value="vote_average.desc">Top Rated</option>
                  </select>
                  <input
                    value={movieQuery}
                    onChange={(e) => setMovieQuery(e.target.value)}
                    placeholder="Search movie title..."
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500"
                  />
                </div>
                {latestMovies.length > 0 && (
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                    {latestMovies.slice(0, 6).map((m, idx) => {
                      const key = m.tmdb_id || `${m.title}-${idx}`
                      const busy = creatingMovieKey === key
                      return (
                        <div key={key} className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-slate-100 truncate">
                              {m.title} {m.year ? `(${m.year})` : ''}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              TMDB {Number(m.vote_average || 0).toFixed(1)}/10
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={Boolean(creatingMovieKey)}
                            onClick={async () => {
                              setCreatingMovieKey(key)
                              try {
                                await createShortsFromMovie(m)
                                await fetchMovieProjects()
                              } finally {
                                setCreatingMovieKey(null)
                              }
                            }}
                            className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-[10px] font-medium shrink-0"
                          >
                            {busy ? 'Creating...' : 'Topic & Shorts'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {mediaJobs.length === 0 ? (
                <p className="text-slate-400">Click "Run Cycle" to scout popular trailers & start the balanced 6-agent pipeline.</p>
              ) : (
                mediaJobs.map((job) => (
                  <div key={job.id} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold uppercase">
                        {String(job.stage || 'scouted').replace('_', ' ')}
                      </span>
                      <span className="text-[10px] text-emerald-300 font-semibold">
                        Pop {Number(job.popularity_score || 8.5).toFixed(1)}/10
                      </span>
                    </div>
                    <h4 className="font-semibold text-slate-100 leading-snug">{job.title}</h4>
                    <div className="text-[10px] text-slate-400">Assigned: <span className="text-sky-300">{job.assigned_agent}</span></div>

                    {job.shorts_topics?.length > 0 && (
                      <div className="text-[11px] text-slate-300 space-y-0.5">
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">Shorts Topics</div>
                        {job.shorts_topics.slice(0, 2).map((t, i) => (
                          <div key={i}>• {t}</div>
                        ))}
                      </div>
                    )}

                    {job.render_output?.mode === 'live_software' && job.render_output?.response && (
                      <div className="p-2 rounded-lg bg-sky-950/30 border border-sky-700/40 text-[10px] space-y-0.5">
                        <div className="font-semibold text-sky-300">
                          Movie Studio #{job.render_output.response.project_id} · {job.render_output.response.job_code}
                        </div>
                        <div className="text-slate-300">
                          Status: {String(job.render_output.response.status || 'queued').toUpperCase()}
                        </div>
                      </div>
                    )}

                    {job.publish_metadata?.youtube_title && (
                      <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-700/40 text-[11px] space-y-0.5">
                        <div className="text-[10px] font-semibold text-emerald-300">Scheduled: {job.scheduled_at_ist}</div>
                        <div className="text-slate-100 font-medium">{job.publish_metadata.youtube_title}</div>
                        <div className="text-[10px] text-slate-400">Thumb: {job.publish_metadata.thumbnail_text_overlay}</div>
                      </div>
                    )}

                    {job.stage !== 'scheduled' && (
                      <button
                        type="button"
                        onClick={() => advanceMediaJob(job.id)}
                        className="w-full py-1.5 rounded-lg bg-sky-600/85 hover:bg-sky-500 text-white text-[11px] font-medium"
                      >
                        Advance Next Agent →
                      </button>
                    )}
                  </div>
                ))
              )}

              {movieProjects.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-semibold text-slate-400 uppercase">Connected Movie Studio Projects</div>
                  {movieProjects.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 text-[11px] py-1 border-b border-slate-800/70 last:border-b-0">
                      <span className="text-slate-200 truncate">#{p.id} {p.title}</span>
                      <span className="text-[10px] text-emerald-300 shrink-0">{p.status} ({p.progress_percent || 0}%)</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: LIVE REVENUE & UPTIME */}
          {activeTab === 'revenue' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-[10px] text-emerald-300">Live MRR</div>
                  <div className="text-base font-bold text-emerald-200">
                    ₹{Math.round(stats.mrr_inr).toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Total Revenue ({stats.sales_count} sales)</div>
                  <div className="text-base font-bold text-slate-100">
                    ₹{Math.round(stats.total_revenue_inr).toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Add Live Product Form */}
              <form onSubmit={handleAddProduct} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5 text-sky-400" />
                  <span>Monitor Live Deployed Product</span>
                </div>
                <input
                  type="text"
                  placeholder="Product Name (e.g. Invoice OCR API)"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-[11px]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    value={prodMarket}
                    onChange={(e) => setProdMarket(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-[11px]"
                  >
                    <option>RapidAPI</option>
                    <option>Chrome Web Store</option>
                    <option>Shopify</option>
                    <option>Gumroad</option>
                  </select>
                  <input
                    type="number"
                    placeholder="Price INR"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-[11px]"
                  />
                </div>
                <input
                  type="url"
                  placeholder="https://your-product.onrender.com/health"
                  value={prodUrl}
                  onChange={(e) => setProdUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 placeholder-slate-500 text-[11px]"
                />
                <button
                  type="submit"
                  className="w-full py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-medium text-[11px]"
                >
                  Add & Start Uptime Monitor
                </button>
              </form>

              {/* Monitored Products */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Uptime Status</div>
                {liveProducts.length === 0 ? (
                  <p className="text-slate-500 text-[11px]">No live product URLs added yet.</p>
                ) : (
                  liveProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-slate-900/60 border border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-100 truncate">{p.name}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {p.marketplace} · ₹{p.price_inr}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                          p.status === 'online'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : p.status === 'degraded'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {p.status} {p.latency_ms ? `(${p.latency_ms}ms)` : ''}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Recent Revenue Events */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold text-slate-400 uppercase">Recent Sales</div>
                {revenueEvents.length === 0 ? (
                  <p className="text-slate-500 text-[11px]">No sales yet — click "Simulate Sale" above to test!</p>
                ) : (
                  revenueEvents.slice(0, 8).map((ev, i) => (
                    <div
                      key={ev.id || i}
                      className="flex items-center justify-between p-2 rounded-lg bg-emerald-950/30 border border-emerald-800/40"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-emerald-200 truncate">{ev.product_name}</div>
                        <div className="text-[10px] text-slate-400">
                          {ev.provider} · {ev.event_type}
                        </div>
                      </div>
                      <span className="font-bold text-emerald-300">+₹{Math.round(ev.amount_inr)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
