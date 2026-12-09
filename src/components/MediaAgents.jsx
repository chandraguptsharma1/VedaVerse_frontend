import React, { useMemo, useRef } from 'react'
import { Html } from '@react-three/drei'
import { FY, ZONES } from '../scene/officeLayout'
import { useOfficeStore } from '../store/useOfficeStore'
import Humanoid from './Humanoid'

function MediaAgent({ id, name, role, color, pos, rotY, action, statusText, dotClass }) {
  const actionRef = useRef({ action, phase: id === 'media_producer' ? 0.4 : 2.1 })
  actionRef.current.action = action
  const setActiveTab = useOfficeStore((s) => s.setActiveTab)
  const setDrawerOpen = useOfficeStore((s) => s.setDrawerOpen)
  const showBadge = useOfficeStore((s) => s.view === 'office')

  const openMediaTab = (e) => {
    e.stopPropagation()
    setActiveTab('media')
    setDrawerOpen(true)
  }

  return (
    <group position={pos} rotation={[0, rotY, 0]} onClick={openMediaTab}>
      <Humanoid agentId={id} color={color} actionRef={actionRef} />
      {showBadge && (
        <Html position={[0, 1.9, 0]} center distanceFactor={15} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={openMediaTab}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap backdrop-blur-md border bg-slate-950/85 border-amber-500/40 text-slate-100 hover:border-amber-400 transition-transform active:scale-95"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
            <span>{name}</span>
            <span className="text-amber-300/90">· {statusText}</span>
          </button>
        </Html>
      )}
    </group>
  )
}

export default function MediaAgents() {
  const mediaJobs = useOfficeStore((s) => s.mediaJobs)

  const { kiranStatus, rheaStatus, kiranAction, rheaAction } = useMemo(() => {
    const active = mediaJobs.find((j) => j.stage !== 'scheduled')
    const scheduled = mediaJobs.find((j) => j.stage === 'scheduled')
    const kActive = active && ['scouted', 'topics_extracted', 'planned'].includes(active.stage)
    const rActive = active && ['producing', 'qa_review', 'needs_revision'].includes(active.stage)

    return {
      kiranStatus: kActive ? active.stage.replace('_', ' ') : active ? 'Queued' : 'Scout Ready',
      kiranAction: kActive ? 'type' : 'stand',
      rheaStatus: rActive ? active.stage.replace('_', ' ') : scheduled ? 'Scheduled' : 'QA Ready',
      rheaAction: rActive ? 'type' : scheduled ? 'celebrate' : 'stand',
    }
  }, [mediaJobs])

  const mw = ZONES.media
  const mcx = (mw.x0 + mw.x1) / 2
  const mcz = (mw.z0 + mw.z1) / 2
  const deskZ = mcz - 0.9

  return (
    <group>
      {/* Kiran: Trailer Scout, Topic Analyst & Script Planner seated at Producer Desk */}
      <MediaAgent
        id="media_producer"
        name="Kiran · Media"
        role="Scout & Script"
        color="#f59e0b"
        pos={[mcx, FY, deskZ + 0.72]}
        rotY={Math.PI}
        action={kiranAction}
        statusText={kiranStatus}
        dotClass={kiranAction === 'type' ? 'bg-amber-400 animate-pulse' : 'bg-slate-400'}
      />

      {/* Rhea: Software Runner, QA & Upload Scheduler at QA Console */}
      <MediaAgent
        id="media_qa"
        name="Rhea · QA/Upload"
        role="QA & Scheduler"
        color="#c084fc"
        pos={[mw.x0 + 1.15, FY, mcz + 2.02]}
        rotY={Math.PI}
        action={rheaAction}
        statusText={rheaStatus}
        dotClass={
          rheaAction === 'type'
            ? 'bg-purple-400 animate-pulse'
            : rheaAction === 'celebrate'
            ? 'bg-emerald-400'
            : 'bg-slate-400'
        }
      />
    </group>
  )
}
