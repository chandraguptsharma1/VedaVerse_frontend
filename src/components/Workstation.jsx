import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import { CHAIR_OFFSET, FY, WORKSTATIONS } from '../scene/officeLayout'
import { canvasScreen, materials, roundBox } from '../scene/kit'
import { drawMonitor, drawNameplate } from '../scene/officeScreens'

/*
 * One agent workstation: rounded wooden desk with a drawer, a live monitor (the agent's real
 * status + latest log line), keyboard, mouse, office chair, desk lamp, plant, mug, nameplate
 * and a status lamp. Clicking anywhere on it opens the agent inspector.
 * The desk faces -z; the agent sits on the +z side (see SPOTS['desk:<id>']).
 */

const STATUS_COLOR = {
  idle: '#94a3b8',
  scanning: '#38bdf8',
  writing_spec: '#f59e0b',
  delivering_report: '#818cf8',
  celebrating_sale: '#22c55e',
  lounge: '#a78bfa',
  paused: '#ef4444',
}

let GEO = null
function geo() {
  if (GEO) return GEO
  GEO = {
    top: roundBox(1.56, 0.07, 0.78, 0.03),
    leg: new THREE.BoxGeometry(0.07, 0.7, 0.07),
    drawer: roundBox(0.42, 0.5, 0.66, 0.02),
    knob: new THREE.SphereGeometry(0.022, 8, 6),
    monitor: roundBox(0.86, 0.54, 0.04, 0.02),
    screen: new THREE.PlaneGeometry(0.8, 0.5),
    neck: new THREE.CylinderGeometry(0.025, 0.03, 0.22, 8),
    foot: new THREE.CylinderGeometry(0.12, 0.13, 0.02, 16),
    keyboard: roundBox(0.46, 0.022, 0.15, 0.008),
    keys: new THREE.PlaneGeometry(0.42, 0.11),
    mouse: new THREE.CapsuleGeometry(0.025, 0.03, 4, 8).rotateX(Math.PI / 2),
    pad: new THREE.PlaneGeometry(0.24, 0.2),
    seat: roundBox(0.5, 0.09, 0.48, 0.04),
    back: roundBox(0.48, 0.52, 0.07, 0.04),
    post: new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8),
    star: new THREE.BoxGeometry(0.5, 0.035, 0.05),
    wheel: new THREE.SphereGeometry(0.035, 8, 6),
    lampBase: new THREE.CylinderGeometry(0.07, 0.08, 0.03, 12),
    lampArm: new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6),
    lampShade: new THREE.ConeGeometry(0.09, 0.12, 14, 1, true),
    bulb: new THREE.SphereGeometry(0.04, 8, 6),
    pot: new THREE.CylinderGeometry(0.06, 0.045, 0.1, 10),
    leaf: new THREE.SphereGeometry(0.09, 8, 6).scale(1, 1.4, 1),
    mug: new THREE.CylinderGeometry(0.04, 0.035, 0.09, 10),
    plate: new THREE.PlaneGeometry(0.34, 0.09),
    plateBody: new THREE.BoxGeometry(0.36, 0.1, 0.03),
    statusLamp: new THREE.SphereGeometry(0.045, 12, 8),
    book: new THREE.BoxGeometry(0.16, 0.035, 0.22),
  }
  return GEO
}

export default function Workstation({ agentId }) {
  const w = WORKSTATIONS[agentId]
  const layout = AGENT_LAYOUT[agentId]
  const M = materials()
  const g = geo()
  const selectAgent = useOfficeStore((s) => s.selectAgent)
  const name = useOfficeStore((s) => s.agents.find((a) => a.agent_id === agentId)?.name) || layout.label.split('·')[0].trim()
  const role = layout.label.split('·')[1]?.trim() || layout.zone

  const monitor = useMemo(() => canvasScreen(320, 200, (ctx, cw, ch, d) => d && drawMonitor(ctx, cw, ch, d)), [])
  const plate = useMemo(() => canvasScreen(256, 100, (ctx, cw, ch, n, r, c) => drawNameplate(ctx, cw, ch, n, r, c)), [])
  const screenMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: monitor.texture, toneMapped: false }),
    [monitor]
  )
  const plateMat = useMemo(() => new THREE.MeshStandardMaterial({ map: plate.texture, roughness: 0.7 }), [plate])
  const statusMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#94a3b8', emissive: '#94a3b8', emissiveIntensity: 1, toneMapped: false }),
    []
  )
  const accentMat = useMemo(() => new THREE.MeshStandardMaterial({ color: layout.color, roughness: 0.6 }), [layout.color])

  useEffect(() => plate.redraw(name, role, layout.color), [plate, name, role, layout.color])
  useEffect(
    () => () => {
      monitor.texture.dispose()
      plate.texture.dispose()
      screenMat.dispose()
      plateMat.dispose()
      statusMat.dispose()
      accentMat.dispose()
    },
    [monitor, plate, screenMat, plateMat, statusMat, accentMat]
  )

  const last = useRef({ at: -1, key: '' })
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const s = useOfficeStore.getState()
    const agent = s.agents.find((a) => a.agent_id === agentId)
    const status = agent?.status || 'idle'
    const paused = !!agent?.paused
    const working = !paused && ['scanning', 'writing_spec', 'delivering_report'].includes(status)

    // status lamp: real status colour, pulses while working
    const col = STATUS_COLOR[paused ? 'paused' : status] || STATUS_COLOR.idle
    statusMat.color.set(col)
    statusMat.emissive.set(col)
    statusMat.emissiveIntensity = working || status === 'celebrating_sale' ? 1.2 + Math.sin(t * 6) * 0.6 : 0.6

    // redraw the monitor ~5x/s while animated, otherwise only when its content changes
    const log = s.agentLogs.find((l) => l.agent_id === agentId)?.message || ''
    const amount = status === 'celebrating_sale' ? s.revenueEvents[0]?.amount_inr || 0 : 0
    const key = `${status}|${paused}|${log}|${amount}|${name}`
    const animated = working
    if ((animated && t - last.current.at > 0.2) || key !== last.current.key) {
      last.current = { at: t, key }
      monitor.redraw({ name, color: layout.color, status, paused, log, t, amount })
    }
  })

  const top = FY + 0.74
  const cz = CHAIR_OFFSET
  const onClick = (e) => {
    e.stopPropagation()
    selectAgent(agentId, true)
  }
  const cursor = (v) => () => (document.body.style.cursor = v ? 'pointer' : '')

  return (
    <group position={[w.x, 0, w.z]} onClick={onClick} onPointerOver={cursor(true)} onPointerOut={cursor(false)}>
      {/* desk */}
      <mesh geometry={g.top} material={M.honey} position={[0, top - 0.035, 0]} castShadow receiveShadow />
      {[
        [-0.7, -0.32],
        [0.7, -0.32],
        [-0.7, 0.32],
      ].map(([x, z], i) => (
        <mesh key={i} geometry={g.leg} material={M.darkWood} position={[x, FY + 0.35, z]} castShadow />
      ))}
      <mesh geometry={g.drawer} material={M.darkWood} position={[0.53, FY + 0.45, 0]} castShadow />
      {[0.58, 0.4].map((y) => (
        <mesh key={y} geometry={g.knob} material={M.brass} position={[0.53, FY + y, 0.34]} />
      ))}

      {/* monitor (live) */}
      <group position={[0, top, -0.2]}>
        <mesh geometry={g.foot} material={M.plasticDark} position={[0, 0.01, 0]} />
        <mesh geometry={g.neck} material={M.plasticDark} position={[0, 0.12, -0.02]} />
        <mesh geometry={g.monitor} material={M.plasticDark} position={[0, 0.48, 0]} castShadow />
        <mesh geometry={g.screen} material={screenMat} position={[0, 0.48, 0.022]} />
      </group>

      {/* keyboard + mouse + pad */}
      <mesh geometry={g.keyboard} material={M.plasticLight} position={[-0.05, top + 0.011, 0.14]} />
      <mesh geometry={g.keys} material={M.plasticDark} position={[-0.05, top + 0.023, 0.14]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={g.pad} material={accentMat} position={[0.36, top + 0.002, 0.15]} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={g.mouse} material={M.plasticLight} position={[0.36, top + 0.02, 0.15]} />

      {/* decorations: lamp, plant, mug, books */}
      <group position={[-0.62, top, -0.2]}>
        <mesh geometry={g.lampBase} material={M.brass} position={[0, 0.015, 0]} />
        <mesh geometry={g.lampArm} material={M.brass} position={[0.04, 0.22, 0.05]} rotation={[0.25, 0, -0.18]} />
        <mesh geometry={g.lampShade} material={M.brass} position={[0.1, 0.42, 0.12]} rotation={[0.5, 0, 0]} />
        <mesh geometry={g.bulb} material={M.glow} position={[0.1, 0.38, 0.13]} />
      </group>
      <group position={[0.64, top, -0.22]}>
        <mesh geometry={g.pot} material={M.terracotta} position={[0, 0.05, 0]} />
        <mesh geometry={g.leaf} material={M.leaf} position={[0, 0.18, 0]} castShadow />
        <mesh geometry={g.leaf} material={M.leaf} position={[0.05, 0.15, 0.03]} rotation={[0, 0, -0.6]} scale={0.7} />
      </group>
      <mesh geometry={g.mug} material={accentMat} position={[0.4, top + 0.045, -0.08]} />
      <mesh geometry={g.book} material={M.fabricRust} position={[-0.42, top + 0.018, 0.1]} rotation={[0, 0.3, 0]} />
      <mesh geometry={g.book} material={M.fabricTeal} position={[-0.42, top + 0.053, 0.1]} rotation={[0, 0.1, 0]} />

      {/* nameplate + status lamp on the front edge (visible from the camera side) */}
      <group position={[0, top + 0.05, 0.4]}>
        <mesh geometry={g.plateBody} material={M.darkWood} />
        <mesh geometry={g.plate} material={plateMat} position={[0, 0, 0.016]} />
      </group>
      <mesh geometry={g.statusLamp} material={statusMat} position={[0.62, top + 0.05, 0.3]} />

      {/* office chair (5-star base) */}
      <group position={[0, FY, cz]}>
        <mesh geometry={g.seat} material={M.leather} position={[0, 0.46, 0]} castShadow />
        <mesh geometry={g.back} material={M.leather} position={[0, 0.78, 0.24]} rotation={[-0.08, 0, 0]} castShadow />
        <mesh geometry={g.post} material={M.metal} position={[0, 0.24, 0]} />
        {[0, 1, 2, 3, 4].map((k) => {
          const a = (k * Math.PI * 2) / 5
          return (
            <group key={k} rotation={[0, a, 0]}>
              <mesh geometry={g.star} material={M.plasticDark} position={[0.22, 0.06, 0]} scale={[0.9, 1, 1]} />
              <mesh geometry={g.wheel} material={M.plasticDark} position={[0.44, 0.035, 0]} />
            </group>
          )
        })}
      </group>
    </group>
  )
}
