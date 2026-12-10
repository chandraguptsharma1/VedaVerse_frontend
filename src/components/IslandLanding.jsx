import { useStudioStore } from '../store/useStudioStore'
import React, { useEffect } from 'react'
import { useOfficeStore } from '../store/useOfficeStore'
import TimeControls from './TimeControls'
import SoundControls from './SoundControls'

const ENTER_DURATION_MS = 2600

export default function IslandLanding() {
  const view = useOfficeStore((s) => s.view)
  const setView = useOfficeStore((s) => s.setView)
  const enterOffice = useOfficeStore((s) => s.enterOffice)
  const resetIslandCamera = useOfficeStore((s) => s.resetIslandCamera)
  const wsConnected = useOfficeStore((s) => s.wsConnected)
  const agents = useOfficeStore((s) => s.agents)
  const mrr = useOfficeStore((s) => s.stats.mrr_inr)

  const entering = view === 'entering'
  const working = agents.filter((a) => !a.paused && a.status && a.status !== 'idle' && a.status !== 'lounge').length

  useEffect(() => {
    if (!entering) return
    const timer = setTimeout(() => setView('office'), ENTER_DURATION_MS)
    return () => clearTimeout(timer)
  }, [entering, setView])

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-20 flex items-center justify-between px-[5%] py-5 text-white transition-opacity duration-500 ${
          entering ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        style={{ textShadow: '0 2px 10px #214d55' }}
      >
        <strong className="font-serif text-2xl sm:text-3xl font-bold">Vedaverse.</strong>
        <div className="flex items-center gap-2">
          <TimeControls tone="island" />
          <SoundControls tone="island" />
          <button
            type="button"
            onClick={resetIslandCamera}
            className="hidden sm:block rounded-full border border-white/50 bg-[#173e3b]/80 px-4 py-2 text-sm text-white backdrop-blur-sm hover:bg-[#173e3b]"
            style={{ textShadow: 'none' }}
          >
            Island view
          </button>
        </div>
      </header>

      <section
        className={`fixed bottom-[7%] left-[5%] z-20 max-w-md pointer-events-none text-white transition-all duration-500 ${
          entering ? 'opacity-0 translate-y-4' : 'opacity-100'
        }`}
        style={{ textShadow: '0 2px 12px #17484c' }}
      >
        <small className="tracking-[0.2em] text-xs">AN AUTONOMOUS AI STUDIO</small>
        <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl leading-[0.95] my-3">
          Ideas live
          <br />
          here.
        </h1>
        <p className="text-sm sm:text-base mb-4">
          Welcome to our island. Six AI agents work inside the house, day and night.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              useOfficeStore.getState().setActiveOffice('vedaverse')
              setView('entering')
            }}
            disabled={entering}
            className="pointer-events-auto rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#164b48] shadow-lg hover:bg-amber-50 active:scale-95 transition-transform"
            style={{ textShadow: 'none' }}
          >
            Explore Vedaverse →
          </button>
          <button
            type="button"
            onClick={() => useStudioStore.getState().enterStudio('overview')}
            disabled={entering}
            className="pointer-events-auto rounded-full bg-amber-400 px-5 py-3 text-sm font-semibold text-stone-950 shadow-lg hover:bg-amber-300 active:scale-95 transition-transform"
            style={{ textShadow: 'none' }}
          >
            RellyBee Studio →
          </button>
          <button
            type="button"
            onClick={() => {
              const st = useOfficeStore.getState()
              st.setActiveOffice('vedaverse')
              st.setView('office')
              st.setCameraPreset('coding')
              st.setActiveTab('specs')
              st.setDrawerOpen(true)
            }}
            disabled={entering}
            className="pointer-events-auto rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-emerald-400 active:scale-95 transition-transform"
            style={{ textShadow: 'none' }}
          >
            Coding Lab →
          </button>
        </div>
      </section>

      <aside
        className={`fixed right-[5%] bottom-[5%] z-20 hidden sm:flex flex-col items-end gap-1.5 text-xs text-white transition-opacity duration-500 ${
          entering ? 'opacity-0' : 'opacity-100'
        }`}
        style={{ textShadow: '0 2px 5px #17484c' }}
      >
        <span className="flex items-center gap-1.5 rounded-full bg-[#173e3b]/70 px-3 py-1 backdrop-blur-sm" style={{ textShadow: 'none' }}>
          <span className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
          {wsConnected
            ? `${working} working inside · ${(agents.length || 6) - working} between tasks`
            : 'Connecting to the office…'}
          {mrr > 0 && <span className="text-emerald-300">· ₹{Math.round(mrr).toLocaleString('en-IN')} MRR</span>}
        </span>
        <span>Drag to orbit · Scroll or pinch to zoom</span>
      </aside>

    </>
  )
}
