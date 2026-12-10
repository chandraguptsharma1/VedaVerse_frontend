import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import Humanoid from './Humanoid'
import { RB_AGENTS, RB_NAV_NODES, RB_SPOTS, findRellyBeePath, nearestRellyBeeNode } from '../scene/rellybeeLayout'
import { useOfficeStore } from '../store/useOfficeStore'
import { useRellyBeeStore } from '../store/useRellyBeeStore'
import { audioManager } from '../audio/AudioManager'

const WALK_SPEED = 2.0
const STEP_RATE = 7.2
const STAGE_OWNER = {
  movie_research: 'ivy',
  idea_generation: 'ivy',
  director_approval: 'rex',
  scriptwriting: 'luna',
  voiceover: 'luna',
  visual_assets: 'pixel',
  video_editing: 'kai',
  rendering: 'kai',
  screening_review: 'rex',
  copyright_check: 'buzz',
  human_approval: 'buzz',
  publishing: 'buzz',
  analytics: 'buzz',
}

function RellyBeeAgent({ agentId }) {
  const cfg = RB_AGENTS[agentId]
  const groupRef = useRef(null)
  const actionRef = useRef({ action: 'type', phase: agentId.length * 0.7 })
  const showBadge = useOfficeStore((s) => s.view === 'office' && s.activeOffice === 'rellybee')
  const selectAgent = useRellyBeeStore((s) => s.selectAgent)
  const agentState = useRellyBeeStore((s) => s.agents.find((a) => a.agent_id === agentId))

  const homeSpotId = `desk:${agentId}`
  const nav = useRef({
    pos: RB_SPOTS[homeSpotId].pos.clone(),
    rotY: RB_SPOTS[homeSpotId].rotY,
    spot: homeSpotId,
    path: [],
    arrived: true,
    stepIdx: null,
  })

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    const rb = useRellyBeeStore.getState()
    const projects = rb.projects || []
    const activeProj = projects.find((p) => !['published', 'analytics'].includes(p.stage))
    const stage = activeProj?.stage || ''
    const isOwner = activeProj && STAGE_OWNER[stage] === agentId

    // Choose target spot from real workflow stage
    let targetSpotId = homeSpotId
    let wantAction = 'type'
    if (agentState?.paused) {
      targetSpotId = agentId === 'buzz' ? 'cinema' : 'garden'
      wantAction = 'sit'
    } else if (stage === 'voiceover' && agentId === 'luna') {
      targetSpotId = 'booth'
      wantAction = 'stand'
    } else if (stage === 'screening_review' && (agentId === 'rex' || agentId === 'buzz')) {
      targetSpotId = agentId === 'rex' ? 'theatreA' : 'theatreB'
      wantAction = 'sit'
    } else if (isOwner) {
      wantAction = 'type'
    } else {
      wantAction = 'stand'
    }

    const n = nav.current
    if (targetSpotId !== n.spot) {
      n.spot = targetSpotId
      n.arrived = false
      const fromNode = nearestRellyBeeNode(n.pos)
      const toNode = RB_SPOTS[targetSpotId]?.node || 'hallC'
      n.path = findRellyBeePath(fromNode, toNode).map((id) => RB_NAV_NODES[id])
    }

    const spot = RB_SPOTS[n.spot] || RB_SPOTS[homeSpotId]
    if (n.path.length) {
      const wp = n.path[0]
      const dx = wp.x - n.pos.x
      const dz = wp.z - n.pos.z
      const dist = Math.hypot(dx, dz)
      if (dist < 0.14) {
        n.path.shift()
      } else {
        const step = Math.min(dist, WALK_SPEED * dt)
        n.pos.x += (dx / dist) * step
        n.pos.z += (dz / dist) * step
        n.pos.y = THREE.MathUtils.lerp(n.pos.y, wp.y, 0.2)
        n.rotY = Math.atan2(dx, dz)
        actionRef.current.action = 'walk'
        const idx = Math.floor(((t + actionRef.current.phase) * STEP_RATE - Math.PI / 2) / Math.PI)
        if (n.stepIdx !== null && idx !== n.stepIdx && audioManager.running) {
          audioManager.play('stepWood', { position: n.pos, volume: 0.45, rate: 0.96 + Math.random() * 0.08 })
        }
        n.stepIdx = idx
      }
    } else {
      n.stepIdx = null
      const dx = spot.pos.x - n.pos.x
      const dz = spot.pos.z - n.pos.z
      const dist = Math.hypot(dx, dz)
      if (dist > 0.08) {
        const step = Math.min(dist, WALK_SPEED * dt)
        n.pos.x += (dx / dist) * step
        n.pos.z += (dz / dist) * step
        n.pos.y = THREE.MathUtils.lerp(n.pos.y, spot.pos.y, 0.2)
        n.rotY = Math.atan2(dx, dz)
        actionRef.current.action = 'walk'
      } else {
        n.arrived = true
        n.pos.copy(spot.pos)
        n.rotY = spot.rotY
        actionRef.current.action = wantAction
      }
    }

    if (groupRef.current) {
      groupRef.current.position.copy(n.pos)
      groupRef.current.rotation.y = n.rotY
    }
  })

  const statusLabel = agentState?.paused
    ? 'Break'
    : agentState?.status && agentState.status !== 'idle'
    ? agentState.status.replace(/_/g, ' ')
    : 'Ready'

  return (
    <group
      ref={groupRef}
      position={RB_SPOTS[homeSpotId].pos.toArray()}
      onClick={(e) => {
        e.stopPropagation()
        selectAgent(agentId)
      }}
    >
      <Humanoid agentId={agentId} color={cfg.color} actionRef={actionRef} />
      {showBadge && (
        <Html position={[0, 1.9, 0]} center distanceFactor={15} zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              selectAgent(agentId)
            }}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap backdrop-blur-md border bg-stone-950/85 border-amber-400/50 text-amber-50 hover:border-amber-300"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusLabel === 'Ready' ? 'bg-slate-400' : 'bg-amber-400 animate-pulse'}`} />
            <span>{cfg.name}</span>
            <span className="text-amber-300/90">· {statusLabel}</span>
          </button>
        </Html>
      )}
    </group>
  )
}

export default function RellyBeeAgents() {
  const ids = useMemo(() => Object.keys(RB_AGENTS), [])
  return (
    <group name="rellybee-agents">
      {ids.map((id) => (
        <RellyBeeAgent key={id} agentId={id} />
      ))}
    </group>
  )
}
