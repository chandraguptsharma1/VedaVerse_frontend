import React, { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Stars } from '@react-three/drei'
import * as THREE from 'three'
import { computeEnvironment, createEnvironmentState } from '../scene/environment'
import { istHoursNow } from '../scene/istTime'
import { useOfficeStore } from '../store/useOfficeStore'

export const QUALITY = {
  low: { dpr: [1, 1], shadows: false, shadowSize: 512, antialias: false, stars: 900 },
  medium: { dpr: [1, 1.5], shadows: true, shadowSize: 1024, antialias: true, stars: 1800 },
  high: { dpr: [1, 2], shadows: true, shadowSize: 2048, antialias: true, stars: 2600 },
}

function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    uniforms: {
      top: { value: new THREE.Color() },
      horizon: { value: new THREE.Color() },
      glow: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0, 1, 0) },
      glowStrength: { value: 0.4 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top;
      uniform vec3 horizon;
      uniform vec3 glow;
      uniform vec3 sunDir;
      uniform float glowStrength;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(horizon, top, pow(h, 0.5));
        float s = max(dot(d, normalize(sunDir)), 0.0);
        float band = exp(-abs(d.y) * 5.0);
        col += glow * glowStrength * (pow(s, 5.0) * 0.7 * band + pow(s, 48.0) * 0.6);
        col += glow * pow(s, 1200.0) * 3.0 * step(-0.03, sunDir.y);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

/**
 * Sky dome, fog, hemisphere fill, sun/moon shadow light, stars and moon, all driven by
 * Indian time (Asia/Kolkata) or the HUD preview. `onUpdate(env, t)` lets each scene
 * switch its own lamps, lanterns and fires on at night.
 */
export default function DayNightRig({ onUpdate, shadowExtent = 22, center = [0, 0, 0], fogDensity = 0.0065 }) {
  const { scene, camera } = useThree()
  const quality = QUALITY[useOfficeStore((s) => s.quality)] || QUALITY.medium
  const sky = useRef(null)
  const stars = useRef(null)
  const moon = useRef(null)
  const sun = useRef(null)
  const hemi = useRef(null)
  const hours = useRef(null)
  const env = useMemo(createEnvironmentState, [])
  const skyMaterial = useMemo(createSkyMaterial, [])
  const target = useMemo(() => new THREE.Object3D(), [])

  useEffect(() => () => skyMaterial.dispose(), [skyMaterial])
  useEffect(() => {
    scene.fog = new THREE.FogExp2('#bfe5f4', fogDensity)
    scene.add(target)
    return () => {
      scene.fog = null
      scene.remove(target)
    }
  }, [scene, target, fogDensity])

  useFrame(({ clock }, dt) => {
    // Glide towards the target time so switching previews animates smoothly.
    const goal = useOfficeStore.getState().timePreview ?? istHoursNow()
    if (hours.current === null) hours.current = goal
    const diff = ((goal - hours.current + 36) % 24) - 12
    const maxStep = Math.min(dt, 0.1) * 7
    hours.current = Math.abs(diff) <= maxStep ? goal : (hours.current + Math.sign(diff) * maxStep + 24) % 24
    computeEnvironment(hours.current, env)

    const u = skyMaterial.uniforms
    u.top.value.copy(env.skyTop)
    u.horizon.value.copy(env.skyHorizon)
    u.glow.value.copy(env.glow)
    u.glowStrength.value = env.glowStrength
    u.sunDir.value.copy(env.sunDir)
    if (sky.current) sky.current.position.copy(camera.position)

    if (scene.fog) scene.fog.color.copy(env.fog)
    scene.background = scene.fog ? scene.fog.color : null

    if (hemi.current) {
      hemi.current.color.copy(env.hemiSky)
      hemi.current.groundColor.copy(env.hemiGround)
      hemi.current.intensity = env.hemi
    }
    target.position.set(center[0], center[1], center[2])
    if (sun.current) {
      sun.current.position.set(center[0], center[1], center[2]).addScaledVector(env.lightDir, 70)
      sun.current.color.copy(env.sun)
      sun.current.intensity = env.sunIntensity
    }
    if (stars.current) stars.current.visible = env.stars > 0.3
    if (moon.current) moon.current.visible = env.stars > 0.2

    onUpdate?.(env, clock.elapsedTime)
  })

  return (
    <>
      <mesh ref={sky} material={skyMaterial} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[350, 32, 16]} />
      </mesh>
      <Stars ref={stars} radius={120} depth={40} count={quality.stars} factor={5} saturation={0} fade speed={0.5} />
      <mesh ref={moon} position={env.moonDir.clone().multiplyScalar(170)}>
        <sphereGeometry args={[4, 24, 16]} />
        <meshBasicMaterial color="#f5f1df" fog={false} toneMapped={false} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#d6ecff', '#d8b47c', 1.4]} />
      <directionalLight
        ref={sun}
        target={target}
        castShadow={quality.shadows}
        intensity={3}
        shadow-mapSize-width={quality.shadowSize}
        shadow-mapSize-height={quality.shadowSize}
        shadow-camera-left={-shadowExtent}
        shadow-camera-right={shadowExtent}
        shadow-camera-top={shadowExtent}
        shadow-camera-bottom={-shadowExtent}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  )
}
