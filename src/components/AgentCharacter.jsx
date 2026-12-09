import React, { useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { AGENT_LAYOUT, OFFICE_ZONES, useOfficeStore } from '../store/useOfficeStore'

const LOUNGE_SPOTS = {
  pain_point_hunter: [-1.4, 0, 5.2],
  marketplace_map: [-0.6, 0, 5.8],
  product_spec_agent: [0.3, 0, 5.9],
  gig_market_radar: [1.2, 0, 5.4],
  revenue_monitor: [1.8, 0, 4.9],
  manager_agent: [-1.9, 0, 4.7],
}

const MEETING_SPOTS = {
  pain_point_hunter: [-1.4, 0, -0.5],
  marketplace_map: [-0.7, 0, -0.8],
  product_spec_agent: [0.7, 0, -0.8],
  gig_market_radar: [-1.3, 0, 0.9],
  revenue_monitor: [1.3, 0, 0.9],
  manager_agent: [0, 0, -0.9],
}

const STATUS_BADGE = {
  idle: { text: 'Idle', dot: 'bg-slate-400' },
  scanning: { text: 'Scanning', dot: 'bg-sky-400 animate-pulse' },
  writing_spec: { text: 'Writing Spec', dot: 'bg-amber-400 animate-pulse' },
  delivering_report: { text: 'Reporting', dot: 'bg-indigo-400 animate-pulse' },
  celebrating_sale: { text: '+₹ Sale!', dot: 'bg-emerald-400 animate-bounce' },
  lounge: { text: 'Lounge', dot: 'bg-purple-400' },
}

export default function AgentCharacter({ agentId }) {
  const layout = AGENT_LAYOUT[agentId]
  const groupRef = useRef(null)
  const leftArmRef = useRef(null)
  const rightArmRef = useRef(null)
  const headRef = useRef(null)
  const targetVec = useMemo(() => new THREE.Vector3(), [])
  const [hovered, setHovered] = useState(false)

  const agentData = useOfficeStore((s) => s.agents.find((a) => a.agent_id === agentId))
  const selectedAgentId = useOfficeStore((s) => s.selectedAgentId)
  const drawerOpen = useOfficeStore((s) => s.drawerOpen)
  const selectAgent = useOfficeStore((s) => s.selectAgent)

  const homePos = useMemo(() => {
    const [dx, dy, dz] = layout.deskPos
    const [cx, cy, cz] = layout.chairOffset
    return [dx + cx, dy + cy, dz + cz]
  }, [layout])

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return
    const state = useOfficeStore.getState()
    const live = state.agents.find((a) => a.agent_id === agentId)
    const status = live?.status || 'idle'

    let dest = homePos
    if (status === 'lounge') {
      dest = LOUNGE_SPOTS[agentId] || OFFICE_ZONES.coffeeLounge
    } else if (status === 'delivering_report') {
      dest = MEETING_SPOTS[agentId] || OFFICE_ZONES.meetingTable
    }

    targetVec.set(dest[0], dest[1], dest[2])
    const dist = groupRef.current.position.distanceTo(targetVec)
    groupRef.current.position.lerp(targetVec, Math.min(1, delta * 3.5))

    // Face direction of movement or desk
    if (dist > 0.12) {
      const angle = Math.atan2(
        targetVec.x - groupRef.current.position.x,
        targetVec.z - groupRef.current.position.z
      )
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, angle, 0.15)
    } else if (status !== 'lounge' && status !== 'delivering_report') {
      const deskAngle = layout.chairOffset[2] < 0 ? 0 : Math.PI
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, deskAngle, 0.12)
    }

    const t = clock.elapsedTime
    // Celebration jump
    if (status === 'celebrating_sale') {
      groupRef.current.position.y = Math.abs(Math.sin(t * 7)) * 0.35
    } else {
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, 0, 0.2)
    }

    // Typing / walking arm bobbing
    const isWorking = status === 'scanning' || status === 'writing_spec'
    if (leftArmRef.current && rightArmRef.current) {
      if (status === 'celebrating_sale') {
        leftArmRef.current.rotation.x = -2.4 + Math.sin(t * 10) * 0.3
        rightArmRef.current.rotation.x = -2.4 - Math.sin(t * 10) * 0.3
      } else if (isWorking) {
        leftArmRef.current.rotation.x = -0.8 + Math.sin(t * 12) * 0.22
        rightArmRef.current.rotation.x = -0.8 - Math.sin(t * 12) * 0.22
      } else if (dist > 0.15) {
        leftArmRef.current.rotation.x = Math.sin(t * 8) * 0.5
        rightArmRef.current.rotation.x = -Math.sin(t * 8) * 0.5
      } else {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, 0, 0.15)
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, 0, 0.15)
      }
    }

    if (headRef.current) {
      headRef.current.position.y = 1.24 + (isWorking ? Math.sin(t * 6) * 0.025 : Math.sin(t * 2) * 0.01)
    }
  })

  const status = agentData?.status || 'idle'
  const badge = STATUS_BADGE[status] || STATUS_BADGE.idle
  const isSelected = drawerOpen && selectedAgentId === agentId

  return (
    <group
      ref={groupRef}
      position={homePos}
      onClick={(e) => {
        e.stopPropagation()
        selectAgent(agentId, true)
      }}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {/* Legs */}
      <mesh position={[-0.12, 0.26, 0]} castShadow>
        <boxGeometry args={[0.16, 0.52, 0.18]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>
      <mesh position={[0.12, 0.26, 0]} castShadow>
        <boxGeometry args={[0.16, 0.52, 0.18]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[0.46, 0.54, 0.26]} />
        <meshStandardMaterial
          color={layout.color}
          emissive={isSelected || hovered ? layout.color : '#000000'}
          emissiveIntensity={isSelected || hovered ? 0.3 : 0}
          flatShading
        />
      </mesh>

      {/* Arms */}
      <mesh ref={leftArmRef} position={[-0.31, 0.82, 0]} castShadow>
        <boxGeometry args={[0.13, 0.44, 0.14]} />
        <meshStandardMaterial color={layout.color} flatShading />
      </mesh>
      <mesh ref={rightArmRef} position={[0.31, 0.82, 0]} castShadow>
        <boxGeometry args={[0.13, 0.44, 0.14]} />
        <meshStandardMaterial color={layout.color} flatShading />
      </mesh>

      {/* Head */}
      <mesh ref={headRef} position={[0, 1.24, 0]} castShadow>
        <boxGeometry args={[0.34, 0.34, 0.34]} />
        <meshStandardMaterial color="#fde68a" flatShading />
      </mesh>

      {/* Floating Status Bubble */}
      <Html position={[0, 1.75, 0]} center distanceFactor={13} zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            selectAgent(agentId, true)
          }}
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap backdrop-blur-md border transition-transform active:scale-95 ${
            isSelected
              ? 'bg-sky-950/90 border-sky-400 text-white shadow-lg shadow-sky-500/20'
              : 'bg-slate-900/80 border-slate-700/80 text-slate-200 hover:border-slate-500'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
          <span>{agentData?.name || layout.label.split('·')[0].trim()}</span>
          <span className="text-slate-400">· {badge.text}</span>
        </button>
      </Html>
    </group>
  )
}
