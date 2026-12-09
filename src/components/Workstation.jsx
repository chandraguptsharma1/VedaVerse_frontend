import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useOfficeStore } from '../store/useOfficeStore'

const STATUS_COLORS = {
  idle: new THREE.Color('#334155'),
  scanning: new THREE.Color('#38bdf8'),
  writing_spec: new THREE.Color('#f59e0b'),
  delivering_report: new THREE.Color('#818cf8'),
  celebrating_sale: new THREE.Color('#22c55e'),
  lounge: new THREE.Color('#1e293b'),
}

export default function Workstation({ agentId, position, chairOffset = [0, 0, 0.95], accentColor = '#38bdf8' }) {
  const screenMatRef = useRef(null)
  const ledRingRef = useRef(null)
  const selectAgent = useOfficeStore((s) => s.selectAgent)

  const rotationY = chairOffset[2] < 0 ? Math.PI : 0

  useFrame(({ clock }) => {
    const state = useOfficeStore.getState()
    const agent = state.agents.find((a) => a.agent_id === agentId)
    const status = agent?.status || 'idle'

    if (screenMatRef.current) {
      const targetColor = STATUS_COLORS[status] || STATUS_COLORS.idle
      screenMatRef.current.color.lerp(targetColor, 0.12)
      screenMatRef.current.emissive.lerp(targetColor, 0.12)

      if (status === 'scanning' || status === 'celebrating_sale' || status === 'writing_spec') {
        const speed = status === 'celebrating_sale' ? 8 : 4
        screenMatRef.current.emissiveIntensity = 0.7 + Math.sin(clock.elapsedTime * speed) * 0.45
      } else {
        screenMatRef.current.emissiveIntensity = status === 'lounge' ? 0.1 : 0.35
      }
    }

    if (ledRingRef.current) {
      if (status === 'celebrating_sale') {
        ledRingRef.current.material.emissive.set('#22c55e')
        ledRingRef.current.material.emissiveIntensity = 1.1 + Math.sin(clock.elapsedTime * 9) * 0.5
      } else if (status === 'scanning') {
        ledRingRef.current.material.emissive.set('#38bdf8')
        ledRingRef.current.material.emissiveIntensity = 0.65 + Math.sin(clock.elapsedTime * 4) * 0.35
      } else {
        ledRingRef.current.material.emissive.set(accentColor)
        ledRingRef.current.material.emissiveIntensity = 0.25
      }
    }
  })

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation()
        selectAgent(agentId, true)
      }}
    >
      {/* Desk Top */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.1, 0.1, 1.05]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} flatShading />
      </mesh>

      {/* Desk Legs */}
      {[
        [-0.92, 0.35, -0.4],
        [0.92, 0.35, -0.4],
        [-0.92, 0.35, 0.4],
        [0.92, 0.35, 0.4],
      ].map((legPos, idx) => (
        <mesh key={idx} position={legPos} castShadow>
          <boxGeometry args={[0.08, 0.7, 0.08]} />
          <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.5} flatShading />
        </mesh>
      ))}

      {/* Monitor Stand */}
      <mesh position={[0, 0.86, -0.24]}>
        <boxGeometry args={[0.12, 0.22, 0.1]} />
        <meshStandardMaterial color="#0f172a" flatShading />
      </mesh>

      {/* Monitor Frame */}
      <mesh position={[0, 1.12, -0.22]} castShadow>
        <boxGeometry args={[1.08, 0.62, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} flatShading />
      </mesh>

      {/* Glowing Monitor Screen */}
      <mesh position={[0, 1.12, -0.18]}>
        <planeGeometry args={[0.98, 0.52]} />
        <meshStandardMaterial
          ref={screenMatRef}
          color="#334155"
          emissive="#334155"
          emissiveIntensity={0.35}
          roughness={0.2}
        />
      </mesh>

      {/* Keyboard */}
      <mesh position={[0, 0.79, 0.12]}>
        <boxGeometry args={[0.58, 0.03, 0.22]} />
        <meshStandardMaterial color="#334155" flatShading />
      </mesh>

      {/* Chair */}
      <group position={[0, 0, 0.92]}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.56, 0.08, 0.54]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
        <mesh position={[0, 0.76, 0.23]} castShadow>
          <boxGeometry args={[0.52, 0.62, 0.08]} />
          <meshStandardMaterial color="#1e293b" flatShading />
        </mesh>
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.42, 6]} />
          <meshStandardMaterial color="#0f172a" flatShading />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.05, 6]} />
          <meshStandardMaterial color="#0f172a" flatShading />
        </mesh>
      </group>

      {/* Subtle Zone Accent Ring on Floor */}
      <mesh ref={ledRingRef} position={[0, 0.015, 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.28, 1.36, 24]} />
        <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.25} />
      </mesh>
    </group>
  )
}
