import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import Humanoid from '../Humanoid'
import { useStudioStore } from '../../store/useStudioStore'
import { deriveActivity } from '../../studio/pipeline'
import { BREAK_SPOTS, NAV_NODES, RB, SPOTS, STUDIO_AGENTS, STUDIO_AGENT_IDS, findPath, lw, nearestNode } from '../../scene/rellybee/layout'
import { audioManager } from '../../audio/AudioManager'

/*
 * The six RellyBee employees. Same Humanoid rig and pose library as the Vedaverse agents, but separate
 * identities (rb_*), a separate waypoint graph, and behaviour driven ONLY by the studio store:
 *
 *   a project is in my stage          → at my workstation doing that stage's job (typing / recording / reviewing …)
 *   a person recorded a milestone     → stand up and celebrate for ~18 s (never for demo data)
 *   nothing assigned                  → stand-by at the desk, or a break (garden bench, outdoor cinema, shore, rug huddle)
 *
 * Walking follows waypoints validated against walls and furniture (layout.validateGraph).
 */

const WALK_SPEED = 1.4
const tmp = new THREE.Vector3()
const claims = new Map()
function claim(id, candidates) {
  for (const c of candidates) {
    const o = claims.get(c)
    if (!o || o === id) {
      for (const [k, v] of claims) if (v === id && k !== c) claims.delete(k)
      claims.set(c, id)
      return c
    }
  }
  return candidates[0]
}
const rot = (list, n) => list.map((_, i) => list[(i + n) % list.length])

const PLACE = { bench: 'garden bench', cinema: 'outdoor cinema', beach: 'shore', huddle: 'huddle', theatre: 'screening room', booth: 'recording booth' }

function decide(id, idx, s) {
  const all = [...s.projects, ...s.demoProjects]
  const act = deriveActivity(all)[id]
  const now = Date.now()
  const m = s.milestones.find((x) => !x.demo && now - x.at < 18000)
  if (m) return { spot: `stand:${id}`, action: 'celebrate', why: `Celebrating: ${m.title}`, activity: act }
  if (act) {
    const st = act.stageId
    if (st === 'voiceover') return { spot: 'booth', action: 'record', activity: act }
    if (st === 'review') {
      const seats = id === 'rb_rex' ? ['theatre:0', 'theatre:1'] : ['theatre:1', 'theatre:0']
      return { spot: claim(id, seats), action: 'review', activity: act }
    }
    if (st === 'ideas') return { spot: `huddle:${idx % 2}`, action: 'think', activity: act }
    if (act.action === 'standby') return { spot: `desk:${id}`, action: 'standby', activity: act }
    if (st === 'director_approval') return { spot: `desk:${id}`, action: 'standby', activity: act }
    return { spot: `desk:${id}`, action: 'type', activity: act }
  }
  // idle: deterministic rotation, ~80 s slots
  const slot = Math.floor(now / 80000 + idx * 0.43) % 6
  if (slot === 4) return { spot: claim(id, rot(BREAK_SPOTS, idx)), activity: null }
  if (slot === 5) return { spot: `huddle:${idx % 2}`, activity: null }
  return { spot: `desk:${id}`, action: 'standby', activity: null }
}

/** Typing / mouse / footstep sounds, only from real task state. */
function useStudioAgentAudio(id, nav, actionRef, activityRef) {
  const scene = useThree((s) => s.scene)
  const keyboard = useMemo(() => {
    const a = STUDIO_AGENTS[id]
    const [lx, lz] = a.chair
    const dir = new THREE.Vector2(Math.sin(a.face), Math.cos(a.face))
    const [x, z] = lw(lx + dir.x * 0.55, lz + dir.y * 0.55)
    return new THREE.Vector3(x, 0.2 + 0.8, z)
  }, [id])
  const loop = useRef(null)
  const st = useRef({ step: null, nextClick: 0, spot: null })

  useEffect(() => {
    const l = audioManager.createLoop('typing', { parent: scene, position: keyboard, tau: 0.08 })
    loop.current = l
    return () => {
      l.dispose()
      loop.current = null
    }
  }, [scene, keyboard])

  useFrame(({ clock }) => {
    const l = loop.current
    if (!l) return
    const t = clock.elapsedTime
    const act = actionRef.current
    const a = activityRef.current
    const real = !!a && !a.demo // demo data is visual only: it never produces task sounds
    const atDesk = nav.spot === `desk:${id}` && nav.arrived && !nav.path.length
    const typing = real && atDesk && act.action === 'type'
    l.setLevel(typing ? 1 : 0)
    if (!audioManager.running) return
    const s = st.current
    if (typing) {
      if (!s.nextClick) s.nextClick = t + 2 + Math.random() * 4
      if (t >= s.nextClick) {
        tmp.copy(keyboard).setX(keyboard.x + 0.3)
        audioManager.play('mouseClick', { position: tmp, volume: 0.6 + Math.random() * 0.4 })
        s.nextClick = t + 3 + Math.random() * 6
      }
    } else s.nextClick = 0
    // wooden footsteps locked to the walk cycle (inside: floor boards, outside: boardwalk planks)
    if (act.action === 'walk') {
      const w = (t + act.phase) * 7.2
      const idx = Math.floor((w - Math.PI / 2) / Math.PI)
      if (s.step !== null && idx !== s.step && nav.pos.y > 0.04) {
        tmp.copy(nav.pos).setY(nav.pos.y + 0.03)
        const inside = nav.pos.y > 0.15
        audioManager.play(inside ? 'stepWood' : 'stepBridge', { position: tmp, volume: 0.65 + Math.random() * 0.35, rate: 0.93 + Math.random() * 0.14 })
      }
      s.step = idx
    } else s.step = null
  })
}

function angleDiff(a, b) {
  let d = (a - b) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

function StudioAgent({ id }) {
  const A = STUDIO_AGENTS[id]
  const idx = STUDIO_AGENT_IDS.indexOf(id)
  const root = useRef(null)
  const badgeRef = useRef(null)
  const actionRef = useRef({ action: 'idle', seat: 0.5, phase: idx * 1.3 + 0.5 })
  const activityRef = useRef(null)
  const [hovered, setHovered] = useState(false)
  const [label, setLabel] = useState({ text: 'Stand-by', dot: 'bg-slate-400' })
  const selected = useStudioStore((s) => s.selectedStudioAgent === id)
  const showBadge = useStudioStore((s) => !!s.studioView || s.place === 'cinema')
  const select = useStudioStore((s) => s.selectStudioAgent)

  const nav = useMemo(() => {
    const start = SPOTS[`desk:${id}`]
    return { pos: start.pos.clone(), rotY: start.rotY, spot: null, action: null, path: [], arrived: false, nextDecide: 0, why: '' }
  }, [id])

  useEffect(() => () => {
    for (const [k, v] of claims) if (v === id) claims.delete(k)
  }, [id])

  useFrame(({ clock, camera }, delta) => {
    const g = root.current
    if (!g) return
    const dt = Math.min(delta, 0.1)
    const t = clock.elapsedTime
    if (badgeRef.current) badgeRef.current.style.display = camera.position.distanceTo(g.position) < 3.2 ? 'none' : ''

    if (t >= nav.nextDecide) {
      nav.nextDecide = t + 0.5
      const d = decide(id, idx, useStudioStore.getState())
      activityRef.current = d.activity
      const spot = SPOTS[d.spot]
      if (spot && d.spot !== nav.spot) {
        const fromSpot = nav.spot && SPOTS[nav.spot]
        const fromNode = nav.arrived && fromSpot ? fromSpot.node : nearestNode(nav.pos)
        const ids = nav.spot === null ? [] : findPath(fromNode, spot.node)
        nav.path = ids.map((n) => NAV_NODES[n].clone())
        if (nav.spot === null) nav.pos.copy(spot.pos)
        nav.path.push(spot.pos.clone())
        nav.spot = d.spot
        nav.arrived = false
      }
      nav.action = d.action || spot?.action || 'idle'
      const kind = String(nav.spot || '').split(':')[0]
      const next = d.activity
        ? { text: `${d.why || d.activity.stage}${d.activity.demo ? ' · demo' : ''}`, dot: d.activity.demo ? 'bg-orange-400' : 'bg-amber-400 animate-pulse' }
        : d.why
        ? { text: d.why, dot: 'bg-emerald-400 animate-bounce' }
        : { text: PLACE[kind] ? `Break · ${PLACE[kind]}` : 'Stand-by', dot: 'bg-slate-400' }
      setLabel((p) => (p.text === next.text && p.dot === next.dot ? p : next))
    }

    const spot = SPOTS[nav.spot]
    if (!spot) return
    if (nav.path.length) {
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
          nav.pos.y += (wp.y - nav.pos.y) * Math.min(1, step / Math.max(dist, 0.001))
          nav.rotY += angleDiff(Math.atan2(tmp.x, tmp.z), nav.rotY) * (1 - Math.exp(-dt * 12))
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

  useStudioAgentAudio(id, nav, actionRef, activityRef)

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation()
        select(id)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = ''
      }}
    >
      <Humanoid agentId={id} color={A.color} actionRef={actionRef} highlight={hovered || selected} />
      {showBadge && (
        <Html position={[0, 2.1, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
          <button
            ref={badgeRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              select(id)
            }}
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap backdrop-blur-md border transition-transform active:scale-95 ${
              selected ? 'bg-amber-950/90 border-amber-400 text-white' : 'bg-slate-900/80 border-amber-500/40 text-slate-100 hover:border-amber-400'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${label.dot}`} />
            <span>{A.name}</span>
            <span className="text-amber-200/80">· {label.text}</span>
          </button>
        </Html>
      )}
    </group>
  )
}

export default function StudioAgents() {
  return (
    <group name="rellybee-agents">
      {STUDIO_AGENT_IDS.map((id) => (
        <StudioAgent key={id} id={id} />
      ))}
    </group>
  )
}
export { RB }
