import React, { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { AGENT_LAYOUT, useOfficeStore } from '../store/useOfficeStore'
import Workstation from './Workstation'
import AgentCharacter from './AgentCharacter'

const CAMERA_PRESETS = {
  overview: { pos: [12.5, 10.5, 14.5], target: [0, 0.5, 0.5] },
  reset: { pos: [12.5, 10.5, 14.5], target: [0, 0.5, 0.5] },
  meeting: { pos: [4.5, 5.2, 5.5], target: [0, 0.7, 0.2] },
  lounge: { pos: [5.5, 4.5, 10.2], target: [0, 0.6, 5.6] },
}

function CameraController({ controlsRef }) {
  const { camera } = useThree()
  const cameraPreset = useOfficeStore((s) => s.cameraPreset)
  const animRef = useRef({ active: false, pos: new THREE.Vector3(), target: new THREE.Vector3() })

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset.name] || CAMERA_PRESETS.overview
    animRef.current.pos.set(...preset.pos)
    animRef.current.target.set(...preset.target)
    animRef.current.active = true
  }, [cameraPreset])

  useFrame((_, delta) => {
    if (!animRef.current.active || !controlsRef.current) return
    const step = Math.min(1, delta * 5)
    camera.position.lerp(animRef.current.pos, step)
    controlsRef.current.target.lerp(animRef.current.target, step)
    controlsRef.current.update()

    if (camera.position.distanceTo(animRef.current.pos) < 0.08) {
      animRef.current.active = false
    }
  })

  return null
}

function OfficeArchitecture() {
  return (
    <group>
      {/* Main Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.6]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color="#0f172a" roughness={0.85} />
      </mesh>
      <gridHelper args={[20, 20, '#1e293b', '#172033']} position={[0, 0.01, 0.6]} />

      {/* Back & Left Low-Poly Walls */}
      <mesh position={[0, 2.1, -7.4]} receiveShadow>
        <boxGeometry args={[20, 4.2, 0.25]} />
        <meshStandardMaterial color="#131c2e" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-10, 2.1, 0.6]} receiveShadow>
        <boxGeometry args={[0.25, 4.2, 16]} />
        <meshStandardMaterial color="#11192a" roughness={0.9} flatShading />
      </mesh>

      {/* Central Meeting Table (Manager Atlas Zone) */}
      <group position={[0, 0, 0.2]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.45, 1.45, 0.1, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} flatShading />
        </mesh>
        <mesh position={[0, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.35, 0.7, 8]} />
          <meshStandardMaterial color="#0f172a" flatShading />
        </mesh>
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 1.75, 24]} />
          <meshStandardMaterial color="#60a5fa" emissive="#60a5fa" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* Coffee Lounge Zone */}
      <group position={[0, 0, 5.6]}>
        {/* Lounge Rug */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5.4, 3.2]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.95} />
        </mesh>

        {/* Sofa */}
        <mesh position={[-1.5, 0.28, 0.7]} castShadow>
          <boxGeometry args={[2.1, 0.44, 0.85]} />
          <meshStandardMaterial color="#4c1d95" flatShading />
        </mesh>
        <mesh position={[-1.5, 0.62, 1.02]} castShadow>
          <boxGeometry args={[2.1, 0.48, 0.2]} />
          <meshStandardMaterial color="#5b21b6" flatShading />
        </mesh>

        {/* Coffee Table */}
        <mesh position={[0.2, 0.36, 0.2]} castShadow>
          <boxGeometry args={[1.1, 0.08, 0.7]} />
          <meshStandardMaterial color="#334155" flatShading />
        </mesh>
        <mesh position={[0.2, 0.18, 0.2]}>
          <boxGeometry args={[0.9, 0.34, 0.5]} />
          <meshStandardMaterial color="#0f172a" flatShading />
        </mesh>

        {/* Espresso Counter */}
        <mesh position={[1.9, 0.48, 0.5]} castShadow>
          <boxGeometry args={[0.9, 0.96, 1.3]} />
          <meshStandardMaterial color="#1e293b" flatShading />
        </mesh>
        <mesh position={[1.9, 1.12, 0.5]} castShadow>
          <boxGeometry args={[0.42, 0.36, 0.42]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} flatShading />
        </mesh>
      </group>
    </group>
  )
}

export default function OfficeScene() {
  const controlsRef = useRef(null)

  return (
    <Canvas
      dpr={[1, 1.5]}
      shadows
      camera={{ position: [12.5, 10.5, 14.5], fov: 42, near: 0.1, far: 100 }}
      className="w-full h-full block"
    >
      <color attach="background" args={['#090d16']} />
      <fog attach="fog" args={['#090d16', 18, 38]} />

      <ambientLight intensity={0.65} />
      <directionalLight
        position={[10, 16, 10]}
        intensity={1.25}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[0, 3.2, 0.2]} intensity={0.7} color="#60a5fa" distance={10} />
      <pointLight position={[0, 2.5, 5.6]} intensity={0.65} color="#a78bfa" distance={9} />

      <OfficeArchitecture />

      {Object.entries(AGENT_LAYOUT).map(([agentId, cfg]) => (
        <React.Fragment key={agentId}>
          {agentId !== 'manager_agent' && (
            <Workstation
              agentId={agentId}
              position={cfg.deskPos}
              chairOffset={cfg.chairOffset}
              accentColor={cfg.color}
            />
          )}
          <AgentCharacter agentId={agentId} />
        </React.Fragment>
      ))}

      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={6}
        maxDistance={26}
        touches={{
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        }}
      />
      <CameraController controlsRef={controlsRef} />
    </Canvas>
  )
}
