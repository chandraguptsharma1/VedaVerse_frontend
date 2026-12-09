import React, { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import { buildOffice } from '../scene/buildOffice'
import { CAMERA_PRESETS, WORKSTATIONS, deskCamera } from '../scene/officeLayout'
import DayNightRig, { QUALITY } from './DayNightRig'
import Workstation from './Workstation'
import AgentCharacter, { AGENT_ORDER } from './AgentCharacter'
import MediaAgents from './MediaAgents'
import SpatialAudio from './SpatialAudio'

/*
 * The Vedaverse studio: an open-roof tropical wooden office on the island. The static world is
 * built procedurally (buildOffice); workstations and agents are React components so they can
 * react to live store data and pointer events.
 */

function presetFor(name, selectedAgentId) {
  if (name === 'desk') return deskCamera(selectedAgentId)
  return CAMERA_PRESETS[name] || CAMERA_PRESETS.overview
}

// Landing view of the whole building from the sea side (the pier leads to the porch).
export const ISLAND_VIEW = { pos: new THREE.Vector3(19, 10.5, 37), target: new THREE.Vector3(-2.5, 2.8, 3) }

function CameraController({ controlsRef }) {
  const { camera } = useThree()
  const cameraPreset = useOfficeStore((s) => s.cameraPreset)
  const view = useOfficeStore((s) => s.view)
  const islandCamNonce = useOfficeStore((s) => s.islandCamNonce)
  const anim = useRef({ active: false, pos: new THREE.Vector3(), target: new THREE.Vector3(), t: 0, speed: 3.2 })

  const fly = (p, speed = 3.2) => {
    const a = anim.current
    a.pos.copy(p.pos)
    a.target.copy(p.target)
    a.active = true
    a.t = 0
    a.speed = speed
  }

  // island ↔ office flights
  useEffect(() => {
    if (view === 'island') fly(ISLAND_VIEW, 2.4)
    else if (view === 'entering') fly(CAMERA_PRESETS.overview, 1.6)
  }, [view])
  useEffect(() => {
    if (islandCamNonce > 0) fly(ISLAND_VIEW, 2.4)
  }, [islandCamNonce])

  useEffect(() => {
    if (cameraPreset.name === 'island' || useOfficeStore.getState().view !== 'office') return
    fly(presetFor(cameraPreset.name, useOfficeStore.getState().selectedAgentId))
  }, [cameraPreset])

  useFrame((_, delta) => {
    const a = anim.current
    const c = controlsRef.current
    if (!a.active || !c) return
    a.t += delta
    const k = 1 - Math.exp(-Math.min(delta, 0.1) * a.speed)
    camera.position.lerp(a.pos, k)
    c.target.lerp(a.target, k)
    c.update()
    if ((camera.position.distanceTo(a.pos) < 0.05 && c.target.distanceTo(a.target) < 0.05) || a.t > 6) a.active = false
  })

  // user interaction cancels a running transition (except the walk-in)
  useEffect(() => {
    const c = controlsRef.current
    if (!c) return
    const stop = () => {
      if (useOfficeStore.getState().view !== 'entering') anim.current.active = false
    }
    c.addEventListener('start', stop)
    return () => c.removeEventListener('start', stop)
  })
  return null
}

function screenState(s) {
  return {
    connected: s.wsConnected,
    stats: s.stats,
    liveProducts: s.liveProducts.length,
    opportunities: s.opportunities,
    specs: s.productSpecs,
    revenueEvents: s.revenueEvents,
    mediaJobs: s.mediaJobs,
    agents: AGENT_ORDER.map((id) => {
      const a = s.agents.find((x) => x.agent_id === id)
      return { name: a?.name || AGENT_LAYOUT[id].label.split('·')[0].trim(), color: AGENT_LAYOUT[id].color, status: a?.status || 'idle', paused: !!a?.paused }
    }),
    working: s.agents.filter((a) => !a.paused && ['scanning', 'writing_spec', 'delivering_report'].includes(a.status)).length,
  }
}

function Office({ officeRef }) {
  const office = useMemo(() => buildOffice(), [])
  officeRef.current = office
  useEffect(() => () => office.dispose(), [office])

  const nextScreens = useRef(0)
  const shell = useRef(useOfficeStore.getState().view === 'office' ? 0 : 1)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    office.animate(t, Math.min(dt, 0.1))
    // roof on for the island landing, lifted off for the cutaway office
    const goal = useOfficeStore.getState().view === 'island' ? 1 : 0
    const step = Math.min(dt, 0.1) * (goal ? 0.9 : 0.75)
    const prev = shell.current
    shell.current = goal > prev ? Math.min(goal, prev + step) : Math.max(goal, prev - step)
    if (shell.current !== prev || t < 0.2) office.setShell(shell.current)
    if (t >= nextScreens.current) {
      nextScreens.current = t + 0.3
      office.updateScreens(screenState(useOfficeStore.getState()), t)
    }
  })
  return <primitive object={office.root} />
}

export default function OfficeScene() {
  const controlsRef = useRef(null)
  const officeRef = useRef(null)
  const qualityKey = useOfficeStore((s) => s.quality)
  const quality = QUALITY[qualityKey] || QUALITY.medium
  const setView = useOfficeStore((s) => s.setView)
  const preset = useOfficeStore((s) => s.cameraPreset)
  const view = useOfficeStore((s) => s.view)

  useEffect(() => {
    if (preset.name === 'island') setView('island')
  }, [preset, setView])

  const start = view === 'office' ? CAMERA_PRESETS.overview : ISLAND_VIEW
  return (
    <Canvas
      key={qualityKey}
      dpr={quality.dpr}
      shadows={quality.shadows ? 'soft' : false}
      gl={{ antialias: quality.antialias, powerPreference: 'high-performance' }}
      camera={{ position: start.pos.toArray(), fov: 42, near: 0.1, far: 800 }}
      className="w-full h-full block"
      onPointerMissed={() => (document.body.style.cursor = '')}
    >
      <DayNightRig
        shadowExtent={30}
        center={[3, 0, -1]}
        fogDensity={0.0045}
        onUpdate={(env, t) => officeRef.current?.applyEnvironment(env, t)}
      />
      <Office officeRef={officeRef} />
      {Object.keys(WORKSTATIONS).map((id) => (
        <Workstation key={`ws-${id}`} agentId={id} />
      ))}
      {AGENT_ORDER.map((id) => (
        <AgentCharacter key={`ag-${id}`} agentId={id} />
      ))}
      <MediaAgents />
      <OrbitControls
        ref={controlsRef}
        target={start.target.toArray()}
        enabled={view !== 'entering'}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={3}
        maxDistance={view === 'office' ? 48 : 75}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      />
      <CameraController controlsRef={controlsRef} />
      <SpatialAudio />
    </Canvas>
  )
}
