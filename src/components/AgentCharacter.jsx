import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import { BREAK_SPOTS, NAV_NODES, OFF_DUTY_SPOTS, SPOTS, findPath, nearestNode } from '../scene/officeLayout'
import Humanoid from './Humanoid'
import { useAgentAudio } from '../audio/useAgentAudio'

/*
 * An office agent: a stylised humanoid that walks the waypoint graph to wherever its REAL backend
 * state puts it. Nothing here invents work:
 *   scanning / writing_spec        → own desk, typing
 *   delivering_report              → meeting room chair (the manager hosts at the head seat)
 *   celebrating_sale               → stands up and celebrates at the desk
 *   paused or 'lounge'             → off duty outside (campfire, hammock, beach chairs)
 *   idle                           → between cycles: desk stand-by, coffee corner or gaming lounge
 *                                    (rotates every ~90 s, and the badge says "idle · coffee break")
 */

export const AGENT_ORDER = Object.keys(AGENT_LAYOUT)

const STATUS_BADGE = {
  idle: { text: 'Idle', dot: 'bg-slate-400' },
  scanning: { text: 'Scanning', dot: 'bg-sky-400 animate-pulse' },
  writing_spec: { text: 'Writing Spec', dot: 'bg-amber-400 animate-pulse' },
  delivering_report: { text: 'Reporting', dot: 'bg-indigo-400 animate-pulse' },
  celebrating_sale: { text: '+₹ Sale!', dot: 'bg-emerald-400 animate-bounce' },
  lounge: { text: 'Lounge', dot: 'bg-purple-400' },
  paused: { text: 'Paused', dot: 'bg-rose-400' },
}

const PLACE_LABEL = {
  coffee: 'coffee break',
  lounge: 'game lounge',
  fire: 'campfire',
  hammock: 'hammock',
  beach: 'beach',
  meeting: 'meeting room',
}

// Seat reservations shared by all agents so two never sit in the same chair.
const claims = new Map() // spotId -> agentId
function claim(agentId, candidates) {
  for (const id of candidates) {
    const owner = claims.get(id)
    if (!owner || owner === agentId) {
      for (const [k, v] of claims) if (v === agentId && k !== id) claims.delete(k)
      claims.set(id, agentId)
      return id
    }
  }
  return candidates[0]
}
const rotate = (list, n) => list.map((_, i) => list[(i + n) % list.length])

/** Decide where the agent should be and what it is doing, from real store state only. */
function decide(agentId, idx, s) {
  const me = s.agents.find((a) => a.agent_id === agentId)
  const status = me?.status || 'idle'
  const paused = !!me?.paused

  if (paused || status === 'lounge') {
    return { spot: claim(agentId, rotate(OFF_DUTY_SPOTS, idx)) }
  }
  if (status === 'scanning' || status === 'writing_spec') return { spot: `desk:${agentId}` }
  if (status === 'celebrating_sale') return { spot: `deskStand:${agentId}` }
  if (status === 'delivering_report') {
    if (agentId === 'manager_agent') return { spot: 'meeting:0' }
    return { spot: claim(agentId, rotate([1, 2, 3, 4, 5].map((k) => `meeting:${k}`), idx)) }
  }
  // idle manager joins (hosts) any real report that is being delivered
  if (agentId === 'manager_agent') {
    const reporting = s.agents.some((a) => a.agent_id !== agentId && !a.paused && a.status === 'delivering_report')
    if (reporting) return { spot: 'meeting:0' }
  }
  // idle between cycles: time-sliced, deterministic per agent
  const slot = Math.floor(Date.now() / 90000 + idx * 0.37) % 4
  if (slot === 2) return { spot: claim(agentId, rotate(BREAK_SPOTS.coffee, idx)) }
  if (slot === 3) return { spot: claim(agentId, rotate(BREAK_SPOTS.lounge, idx)) }
  return { spot: `desk:${agentId}`, action: 'standby' }
}

const WALK_SPEED = 1.45
const tmp = new THREE.Vector3()

export default function AgentCharacter({ agentId }) {
  const layout = AGENT_LAYOUT[agentId]
  const idx = AGENT_ORDER.indexOf(agentId)
  const root = useRef(null)
  const [hovered, setHovered] = useState(false)
  const [place, setPlace] = useState('')
  const agentData = useOfficeStore((s) => s.agents.find((a) => a.agent_id === agentId))
  const isSelected = useOfficeStore((s) => s.selectedAgentId === agentId && s.drawerOpen)
  const selectAgent = useOfficeStore((s) => s.selectAgent)
  const inOffice = useOfficeStore((s) => s.view === 'office')

  const actionRef = useRef({ action: 'idle', seat: 0.5, phase: idx * 1.7 })
  const badgeRef = useRef(null)
  const nav = useMemo(() => {
    const start = SPOTS[`desk:${agentId}`]
    return {
      pos: start.pos.clone(),
      rotY: start.rotY,
      spot: null, // spot currently heading to / occupying
      action: null,
      path: [], // remaining Vector3 waypoints
      arrived: false,
      nextDecide: 0,
    }
  }, [agentId])

  useEffect(() => () => {
    for (const [k, v] of claims) if (v === agentId) claims.delete(k)
  }, [agentId])

  useFrame(({ clock, camera }, delta) => {
    const g = root.current
    if (!g) return
    // badges scale up as the camera approaches; hide them in close-ups
    if (badgeRef.current) badgeRef.current.style.display = camera.position.distanceTo(g.position) < 4.5 ? 'none' : ''
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime

    // re-evaluate the target a few times per second
    if (t >= nav.nextDecide) {
      nav.nextDecide = t + 0.4
      const d = decide(agentId, idx, useOfficeStore.getState())
      for (const [k, v] of claims) if (v === agentId && k !== d.spot) claims.delete(k)
      const spot = SPOTS[d.spot]
      if (spot && d.spot !== nav.spot) {
        const fromSpot = nav.spot && SPOTS[nav.spot]
        const fromNode = nav.arrived && fromSpot ? fromSpot.node : nearestNode(nav.pos)
        const ids = nav.spot === null ? [] : findPath(fromNode, spot.node)
        nav.path = ids.map((id) => NAV_NODES[id].clone())
        if (nav.spot === null) nav.pos.copy(spot.pos) // first frame: appear in place
        nav.path.push(spot.pos.clone())
        nav.spot = d.spot
        nav.arrived = false
        const kind = d.spot.split(':')[0]
        setPlace(PLACE_LABEL[kind] || '')
      }
      nav.action = d.action || spot?.action || 'idle'
    }

    const spot = SPOTS[nav.spot]
    if (!spot) return
    if (nav.path.length) {
      // walk along the path
      let step = WALK_SPEED * dt
      while (step > 0 && nav.path.length) {
        const wp = nav.path[0]
        tmp.subVectors(wp, nav.pos)
        tmp.y = 0
        const dist = tmp.length()
        if (dist <= step) {
          nav.pos.x = wp.x
          nav.pos.z = wp.z
          nav.pos.y = wp.y
          nav.path.shift()
          step -= dist
        } else {
          tmp.multiplyScalar(step / dist)
          nav.pos.x += tmp.x
          nav.pos.z += tmp.z
          // ease height towards the waypoint (deck → sand steps)
          nav.pos.y += (wp.y - nav.pos.y) * Math.min(1, step / Math.max(dist, 0.001))
          const face = Math.atan2(tmp.x, tmp.z)
          nav.rotY += angleDiff(face, nav.rotY) * (1 - Math.exp(-dt * 12))
          step = 0
        }
      }
      actionRef.current.action = 'walk'
      actionRef.current.seat = 0
      if (!nav.path.length) nav.arrived = true
    } else {
      nav.arrived = true
      nav.rotY += angleDiff(spot.rotY, nav.rotY) * (1 - Math.exp(-dt * 6))
      actionRef.current.action = nav.action
      actionRef.current.seat = spot.seat
    }
    g.position.copy(nav.pos)
    g.rotation.y = nav.rotY
  })

  useAgentAudio(agentId, nav, actionRef)

  const paused = !!agentData?.paused
  const status = agentData?.status || 'idle'
  const badge = STATUS_BADGE[paused ? 'paused' : status] || STATUS_BADGE.idle
  const showPlace = place && (paused || status === 'idle' || status === 'lounge')
  const highlight = isSelected || hovered

  return (
    <group
      ref={root}
      onClick={(e) => {
        if (!inOffice) return
        e.stopPropagation()
        selectAgent(agentId, true)
      }}
      onPointerOver={(e) => {
        if (!inOffice) return
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      <Humanoid agentId={agentId} color={layout.color} actionRef={actionRef} highlight={highlight} />
      {inOffice && (
      <Html position={[0, 2.15, 0]} center distanceFactor={14} zIndexRange={[10, 0]}>
        <button
          ref={badgeRef}
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            selectAgent(agentId, true)
          }}
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap backdrop-blur-md border transition-transform active:scale-95 ${
            isSelected
              ? 'bg-sky-950/90 border-sky-400 text-white shadow-lg shadow-sky-500/20'
              : 'bg-slate-900/75 border-slate-700/80 text-slate-200 hover:border-slate-500'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          <span>{agentData?.name || layout.label.split('·')[0].trim()}</span>
          <span className="text-slate-400">
            · {badge.text}
            {showPlace ? ` · ${place}` : ''}
          </span>
        </button>
      </Html>
      )}
    </group>
  )
}

function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}
