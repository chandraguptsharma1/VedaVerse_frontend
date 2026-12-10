import React, { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import Humanoid from './Humanoid'
import { buildOffice } from '../scene/buildOffice'
import { CAMERA_PRESETS, WORKSTATIONS, deskCamera } from '../scene/officeLayout'
import DayNightRig, { QUALITY } from './DayNightRig'
import Workstation from './Workstation'
import AgentCharacter, { AGENT_ORDER } from './AgentCharacter'
import SpatialAudio from './SpatialAudio'
import { buildStudio } from '../scene/rellybee/buildStudio'
import { RB, RB_CAMERAS } from '../scene/rellybee/layout'
import { useStudioStore, studioScreenState } from '../store/useStudioStore'
import StudioAgents from './rellybee/StudioAgents'
import StudioAudio from './rellybee/StudioAudio'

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
// (widened a little so the new RellyBee cottage is in frame next to the main house)
export const ISLAND_VIEW = { pos: new THREE.Vector3(24, 11.5, 40), target: new THREE.Vector3(1.5, 2.6, 8) }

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

  // RellyBee / outdoor destinations (declared after the island effects so they win when both fire together)
  const nav = useStudioStore((s) => s.nav)
  useEffect(() => {
    if (!nav.name) return
    if (nav.name === 'island') return fly(ISLAND_VIEW, 2.4)
    const key = nav.name.replace(/^rb:/, '')
    const p = RB_CAMERAS[key]
    if (p) fly(p, key === 'exterior' || key === 'cinema' || key === 'beach' ? 2.2 : 2.6)
  }, [nav])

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
  const goTo = useStudioStore((s) => s.goTo)
  return (
    <primitive
      object={office.root}
      onClick={(e) => {
        if (e.object.userData.hit === 'main-door' && useOfficeStore.getState().view === 'island') {
          e.stopPropagation()
          goTo('main')
        }
      }}
      onPointerOver={(e) => {
        if (e.object.userData.hit === 'main-door') document.body.style.cursor = 'pointer'
      }}
      onPointerOut={(e) => {
        if (e.object.userData.hit === 'main-door') document.body.style.cursor = ''
      }}
    />
  )
}

/*
 * RellyBee Creative Studio: same Canvas, same DayNightRig, same island. The cottage is one building; entering lifts
 * the roof and lowers the upper walls. The interior (furniture, screens) is built lazily the first time it is needed.
 */
const STUDIO_CENTER = new THREE.Vector3(RB.cx, 1, RB.cz)
function Studio({ studioRef }) {
  const studio = useMemo(() => buildStudio(), [])
  studioRef.current = studio
  useEffect(() => () => studio.dispose(), [studio])
  const shell = useRef(1)
  const nextScreens = useRef(0)
  const frames = useRef(0)
  const enterStudio = useStudioStore((s) => s.enterStudio)
  const placeNow = useStudioStore((s) => s.place)

  useFrame(({ clock, camera }, dt) => {
    const t = clock.elapsedTime
    const d = Math.min(dt, 0.1)
    const s = useStudioStore.getState()
    const open = !!s.studioView
    frames.current++
    // lazy interior: when someone is close or inside; deferred a few frames so the first paint is not delayed
    if (!studio.interiorBuilt && frames.current > 40 && (open || camera.position.distanceTo(STUDIO_CENTER) < 45)) studio.ensureInterior()
    studio.animate(t, d, camera.position)
    studio.setDoor(open)
    // roof on for the exterior, lifted when inside (never both buildings' interiors at once: main keeps its own state)
    const goal = open && studio.interiorBuilt ? 0 : 1
    const step = d * (goal ? 0.9 : 0.75)
    const prev = shell.current
    shell.current = goal > prev ? Math.min(goal, prev + step) : Math.max(goal, prev - step)
    if (shell.current !== prev || t < 0.3) studio.setShell(shell.current)
    if (t >= nextScreens.current) {
      nextScreens.current = t + (open ? 0.25 : 1.0)
      studio.updateScreens(studioScreenState(s), t)
    }
  })
  void placeNow
  return (
    <primitive
      object={studio.root}
      onClick={(e) => {
        if (e.object.userData.hit === 'rb-door' && !useStudioStore.getState().studioView) {
          e.stopPropagation()
          enterStudio('overview')
        }
      }}
      onPointerOver={(e) => {
        if (e.object.userData.hit === 'rb-door') document.body.style.cursor = 'pointer'
      }}
      onPointerOut={(e) => {
        if (e.object.userData.hit === 'rb-door') document.body.style.cursor = ''
      }}
    />
  )
}

/** Floating "enter" pills over both entrances on the island view. */
function EntrancePills() {
  const view = useOfficeStore((s) => s.view)
  const studioOpen = useStudioStore((s) => !!s.studioView)
  const goTo = useStudioStore((s) => s.goTo)
  const enterStudio = useStudioStore((s) => s.enterStudio)
  if (view !== 'island' || studioOpen) return null
  const pill = 'px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shadow-lg border backdrop-blur-sm active:scale-95 transition-transform'
  return (
    <>
      <Html position={[RB.cx - 3.6 - 1.2, 3.6, RB.cz - 0.5]} center distanceFactor={26} zIndexRange={[5, 0]}>
        <button type="button" onClick={() => enterStudio('overview')} className={`${pill} bg-[#25262b]/90 border-amber-400/70 text-amber-300`}>
          🐝 Enter RellyBee →
        </button>
      </Html>
      <Html position={[-1.8, 4.9, 7.6]} center distanceFactor={26} zIndexRange={[5, 0]}>
        <button type="button" onClick={() => goTo('main')} className={`${pill} bg-[#173e3b]/90 border-white/50 text-white`}>
          Enter Vedaverse →
        </button>
      </Html>
    </>
  )
}

export default function OfficeScene() {
  const controlsRef = useRef(null)
  const officeRef = useRef(null)
  const studioRef = useRef(null)
  const studioOpen = useStudioStore((s) => !!s.studioView)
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
        onUpdate={(env, t) => {
          officeRef.current?.applyEnvironment(env, t)
          studioRef.current?.applyEnvironment(env, t) // same sun, moon and lamp state for both buildings
        }}
      />
      <Office officeRef={officeRef} />
      {Object.keys(WORKSTATIONS).map((id) => (
        <Workstation key={`ws-${id}`} agentId={id} />
      ))}
      {AGENT_ORDER.map((id) => (
        <AgentCharacter key={`ag-${id}`} agentId={id} />
      ))}
      {[
        { id: 'kai', name: 'Arjun · Lead Dev', color: '#10b981', pos: [22.7, 0.2, 12.0], rot: Math.PI, phase: 0.3 },
        { id: 'ivy', name: 'Meera · API Dev', color: '#38bdf8', pos: [25.5, 0.2, 12.0], rot: Math.PI, phase: 1.1 },
        { id: 'rex', name: 'Rohan · 3D Dev', color: '#818cf8', pos: [28.3, 0.2, 12.0], rot: Math.PI, phase: 1.9 },
        { id: 'luna', name: 'Tara · AI Dev', color: '#f59e0b', pos: [23.7, 0.2, 13.6], rot: 0, phase: 2.7 },
        { id: 'pixel', name: 'Kabir · QA/.zip', color: '#14b8a6', pos: [27.3, 0.2, 13.6], rot: 0, phase: 3.4 },
      ].map((dev) => (
        <group
          key={dev.name}
          position={dev.pos}
          rotation={[0, dev.rot, 0]}
          onClick={(e) => {
            e.stopPropagation()
            useOfficeStore.getState().setActiveTab('specs')
            useOfficeStore.getState().setDrawerOpen(true)
            useOfficeStore.getState().setCameraPreset('coding')
          }}
        >
          <Humanoid agentId={dev.id} color={dev.color} actionRef={{ current: { action: 'type', phase: dev.phase } }} />
          {view === 'office' && (
            <Html position={[0, 1.85, 0]} center distanceFactor={16} zIndexRange={[10, 0]}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  useOfficeStore.getState().setActiveTab('specs')
                  useOfficeStore.getState().setDrawerOpen(true)
                }}
                className="px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap bg-emerald-950/85 border border-emerald-400/50 text-emerald-100 shadow"
              >
                {dev.name}
              </button>
            </Html>
          )}
        </group>
      ))}
            <Studio studioRef={studioRef} />
      <StudioAgents />
      <EntrancePills />
      <OrbitControls
        ref={controlsRef}
        target={start.target.toArray()}
        enabled={view !== 'entering'}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={studioOpen ? 1.6 : 3}
        maxDistance={view === 'office' ? 48 : 75}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      />
      <CameraController controlsRef={controlsRef} />
      <SpatialAudio />
      <StudioAudio />
    </Canvas>
  )
}
