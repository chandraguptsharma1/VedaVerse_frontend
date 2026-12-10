import React, { forwardRef, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/*
 * Stylised low-poly humanoid with articulated joints (hips, knees, shoulders, elbows, spine, head)
 * and a small procedural animation library. Pose changes are blended with exponential damping,
 * so characters move smoothly between walking, sitting, typing, meetings, coffee, celebrating, resting.
 */

// ---------- Per-agent looks (identity colours come from AGENT_LAYOUT) ----------
export const AGENT_LOOKS = {
  pain_point_hunter: { skin: '#f1c7a5', hair: '#3b2a1e', hairStyle: 'ponytail', pants: '#2e3a55', shoes: '#f4f4f4' },
  marketplace_map: { skin: '#c68e63', hair: '#1b1410', hairStyle: 'short', pants: '#3d3a33', shoes: '#5a3a24', extra: 'beanie' },
  product_spec_agent: { skin: '#e8b98f', hair: '#1c1410', hairStyle: 'bun', pants: '#46506a', shoes: '#2b2b2b', extra: 'glasses' },
  gig_market_radar: { skin: '#8d5a3b', hair: '#0f0b08', hairStyle: 'short', pants: '#25303f', shoes: '#e94b4b', extra: 'cap' },
  revenue_monitor: { skin: '#d9a77f', hair: '#5a2e1a', hairStyle: 'long', pants: '#3b4b3f', shoes: '#f4f4f4', extra: 'headset' },
  manager_agent: { skin: '#b87a52', hair: '#6b6b6b', hairStyle: 'short', pants: '#1f2937', shoes: '#1a1a1a', extra: 'tie' },
  media_producer: { skin: '#c68e63', hair: '#1b1410', hairStyle: 'short', pants: '#27272a', shoes: '#f59e0b', extra: 'headset' },
  rex: { skin: '#b87a52', hair: '#2a1d15', hairStyle: 'short', pants: '#1c1917', shoes: '#eab308', extra: 'tie' },
  ivy: { skin: '#f1c7a5', hair: '#3b2a1e', hairStyle: 'bun', pants: '#292524', shoes: '#fef3c7', extra: 'glasses' },
  luna: { skin: '#d9a77f', hair: '#1c1410', hairStyle: 'long', pants: '#334155', shoes: '#f59e0b' },
  kai: { skin: '#c68e63', hair: '#0f0b08', hairStyle: 'short', pants: '#1c1917', shoes: '#38bdf8', extra: 'headset' },
  pixel: { skin: '#e8b98f', hair: '#5a2e1a', hairStyle: 'short', pants: '#1e293b', shoes: '#14b8a6', extra: 'beanie' },
  buzz: { skin: '#8d5a3b', hair: '#1b1410', hairStyle: 'short', pants: '#1c1917', shoes: '#facc15', extra: 'cap' },
  media_qa: { skin: '#e8b98f', hair: '#3b2a1e', hairStyle: 'ponytail', pants: '#312e81', shoes: '#f4f4f4', extra: 'glasses' },
  // RellyBee Creative Studio (separate identities, same rig)
  rb_rex: { skin: '#b87a52', hair: '#1a1410', hairStyle: 'short', pants: '#2a2a2e', shoes: '#f2b11d', extra: 'cap' },
  rb_ivy: { skin: '#e8b98f', hair: '#7a3b1e', hairStyle: 'bun', pants: '#33413b', shoes: '#f4f4f4', extra: 'glasses' },
  rb_luna: { skin: '#d9a77f', hair: '#1c1230', hairStyle: 'long', pants: '#2b2540', shoes: '#e9dcc0', extra: null },
  rb_kai: { skin: '#8d5a3b', hair: '#0f0b08', hairStyle: 'short', pants: '#232a3a', shoes: '#f4f4f4', extra: 'headset' },
  rb_pixel: { skin: '#f1c7a5', hair: '#d4467a', hairStyle: 'ponytail', pants: '#3a2f2f', shoes: '#f2b11d', extra: 'beanie' },
  rb_buzz: { skin: '#c68e63', hair: '#2a1d14', hairStyle: 'short', pants: '#1f1f22', shoes: '#f2b11d', extra: 'tie' },
}

// ---------- Shared geometries (created once) ----------
let GEO = null
function geo() {
  if (GEO) return GEO
  const cap = (r, l, dy) => new THREE.CapsuleGeometry(r, l, 4, 10).translate(0, dy, 0)
  GEO = {
    thigh: cap(0.078, 0.24, -0.2),
    shin: cap(0.066, 0.22, -0.18),
    foot: new THREE.CapsuleGeometry(0.06, 0.12, 4, 8).rotateX(Math.PI / 2).translate(0, -0.37, 0.05),
    pelvis: new THREE.SphereGeometry(0.2, 16, 10).scale(1, 0.55, 0.72),
    torso: new THREE.CapsuleGeometry(0.19, 0.24, 6, 14).scale(1, 1, 0.7).translate(0, 0.28, 0),
    collar: new THREE.TorusGeometry(0.08, 0.025, 6, 14).rotateX(Math.PI / 2),
    neck: new THREE.CylinderGeometry(0.05, 0.06, 0.1, 10),
    upperArm: cap(0.058, 0.2, -0.13),
    forearm: cap(0.052, 0.17, -0.12),
    hand: new THREE.SphereGeometry(0.058, 10, 8).translate(0, -0.27, 0),
    head: new THREE.SphereGeometry(0.21, 22, 16).scale(1, 1.03, 0.96),
    eye: new THREE.SphereGeometry(0.027, 10, 8),
    shine: new THREE.SphereGeometry(0.009, 6, 4),
    brow: new THREE.BoxGeometry(0.06, 0.012, 0.01),
    nose: new THREE.SphereGeometry(0.022, 8, 6),
    cheek: new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.6, 0.3),
    mouth: new THREE.TorusGeometry(0.045, 0.011, 6, 14, Math.PI).rotateZ(Math.PI),
    hairTop: new THREE.SphereGeometry(0.228, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
    hairBack: new THREE.SphereGeometry(0.218, 18, 14),
    ponytail: new THREE.CapsuleGeometry(0.07, 0.22, 4, 8),
    bun: new THREE.SphereGeometry(0.09, 12, 10),
    longHair: new THREE.CapsuleGeometry(0.16, 0.22, 4, 12).scale(1.15, 1, 0.55),
    capDome: new THREE.SphereGeometry(0.232, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
    brim: new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14, 1, false, 0, Math.PI),
    beanie: new THREE.SphereGeometry(0.235, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(1, 1.12, 1),
    pompom: new THREE.SphereGeometry(0.05, 8, 6),
    lens: new THREE.TorusGeometry(0.045, 0.008, 6, 16),
    bridge: new THREE.BoxGeometry(0.04, 0.008, 0.008),
    band: new THREE.TorusGeometry(0.225, 0.016, 6, 20, Math.PI),
    earcup: new THREE.CylinderGeometry(0.06, 0.06, 0.05, 12).rotateZ(Math.PI / 2),
    mic: new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6).rotateX(Math.PI / 2.4),
    tie: new THREE.BoxGeometry(0.06, 0.26, 0.02),
    mug: new THREE.CylinderGeometry(0.045, 0.04, 0.1, 12),
    controller: new THREE.CapsuleGeometry(0.035, 0.1, 4, 8).rotateZ(Math.PI / 2),
  }
  return GEO
}

const matCache = new Map()
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts)
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...opts }))
  return matCache.get(key)
}

// ---------- Pose library ----------
const JOINTS = [
  'hipsY', 'bodyX', 'spineX', 'spineZ', 'headX', 'headY', 'headZ',
  'lThighX', 'rThighX', 'lThighZ', 'rThighZ', 'lKneeX', 'rKneeX',
  'lShoulderX', 'rShoulderX', 'lShoulderZ', 'rShoulderZ', 'lElbowX', 'rElbowX', 'mug', 'pad',
]
const STAND_Y = 0.75

function base(p) {
  for (const j of JOINTS) p[j] = 0
  p.hipsY = STAND_Y
  p.lShoulderZ = 0.08
  p.rShoulderZ = -0.08
  p.lElbowX = -0.15
  p.rElbowX = -0.15
  return p
}
function sit(p, seat = 0.5) {
  p.hipsY = seat
  p.lThighX = p.rThighX = -1.5
  p.lKneeX = p.rKneeX = 1.45
  p.lThighZ = 0.06
  p.rThighZ = -0.06
}
function handToChin(p) {
  p.rShoulderX = -1.25
  p.rShoulderZ = 0.25
  p.rElbowX = -2.2
  p.headZ = 0.1
  p.headX = -0.08
}

/** Fill `p` with target joint values for `action` at time t (seconds). */
export function poseFor(action, t, p, seat) {
  base(p)
  const breath = Math.sin(t * 1.8) * 0.02
  switch (action) {
    case 'walk': {
      const w = t * 7.2
      p.lThighX = Math.sin(w) * 0.55
      p.rThighX = -Math.sin(w) * 0.55
      p.lKneeX = Math.max(0, -Math.sin(w)) * 0.9 + 0.1
      p.rKneeX = Math.max(0, Math.sin(w)) * 0.9 + 0.1
      p.lShoulderX = -Math.sin(w) * 0.45
      p.rShoulderX = Math.sin(w) * 0.45
      p.lElbowX = p.rElbowX = -0.35
      p.hipsY = STAND_Y + Math.abs(Math.cos(w)) * 0.03
      p.spineX = 0.05
      break
    }
    case 'type': {
      sit(p, seat)
      p.lShoulderX = p.rShoulderX = -0.72
      p.lShoulderZ = 0.12
      p.rShoulderZ = -0.12
      p.lElbowX = -0.95 + Math.sin(t * 17) * 0.07
      p.rElbowX = -0.95 + Math.sin(t * 15 + 1.3) * 0.07
      p.spineX = 0.1
      p.headX = 0.12 + Math.sin(t * 0.7) * 0.03
      p.headY = Math.sin(t * 0.45) * 0.12
      // every ~9 s pause to think for a moment
      if (Math.sin(t * 0.7) > 0.82) handToChin(p)
      break
    }
    case 'standby': {
      // at desk, idle: leaning back, reading the screen, occasional stretch
      sit(p, seat)
      p.spineX = -0.12
      p.lShoulderX = p.rShoulderX = -0.45
      p.lElbowX = p.rElbowX = -0.7
      p.headY = Math.sin(t * 0.35) * 0.35
      if (Math.sin(t * 0.25) > 0.9) {
        p.lShoulderZ = 2.7
        p.rShoulderZ = -2.7
        p.lElbowX = p.rElbowX = -0.6
        p.spineX = -0.25
      }
      break
    }
    case 'think':
      handToChin(p)
      p.lShoulderX = -0.2
      p.headY = Math.sin(t * 0.5) * 0.2
      break
    case 'record': {
      // voiceover booth: standing at the mic, one hand on the headphones, expressive nods
      p.rShoulderX = -1.05
      p.rShoulderZ = -0.45
      p.rElbowX = -2.1
      p.lShoulderX = -0.25
      p.headX = -0.05 + Math.sin(t * 2.4) * 0.05
      p.headY = Math.sin(t * 0.9) * 0.08
      p.spineX = 0.03 + Math.sin(t * 1.4) * 0.02
      break
    }
    case 'review': {
      // seated, leaning back and watching a screening: slow nods, occasional hand to chin
      sit(p, seat)
      p.spineX = -0.2
      p.lShoulderX = p.rShoulderX = -0.35
      p.lElbowX = p.rElbowX = -0.8
      p.headX = Math.sin(t * 0.8) * 0.06
      p.headY = Math.sin(t * 0.3) * 0.08
      if (Math.sin(t * 0.35) > 0.55) handToChin(p)
      break
    }
    case 'meeting': {
      sit(p, seat)
      p.lShoulderX = p.rShoulderX = -0.7
      p.lElbowX = p.rElbowX = -0.85
      p.headY = Math.sin(t * 0.6) * 0.55
      p.headX = 0.05
      if (Math.sin(t * 0.9) > 0.55) {
        p.rShoulderX = -1.3
        p.rElbowX = -0.6 + Math.sin(t * 5) * 0.2
      }
      break
    }
    case 'coffee':
    case 'coffee_sit': {
      if (action === 'coffee_sit') sit(p, seat)
      const c = Math.max(0, Math.sin(t * 0.8)) ** 2
      p.rShoulderX = -0.45 - 0.95 * c
      p.rShoulderZ = -0.15
      p.rElbowX = -1.55 - 0.65 * c
      p.headX = -0.18 * c
      p.mug = 1
      p.headY = (1 - c) * Math.sin(t * 0.5) * 0.3
      break
    }
    case 'relax': {
      sit(p, seat)
      p.spineX = -0.38
      p.lThighX = p.rThighX = -1.3
      p.lKneeX = p.rKneeX = 1.05
      p.lShoulderZ = 0.55
      p.rShoulderZ = -0.55
      p.lShoulderX = p.rShoulderX = -0.25
      p.lElbowX = p.rElbowX = -0.5
      p.headX = -0.05 + breath
      p.headY = Math.sin(t * 0.4) * 0.25
      break
    }
    case 'gaming': {
      sit(p, seat)
      p.spineX = -0.18
      p.lShoulderX = p.rShoulderX = -0.62
      p.lShoulderZ = 0.18
      p.rShoulderZ = -0.18
      p.lElbowX = -1.15 + Math.sin(t * 13) * 0.05
      p.rElbowX = -1.15 + Math.sin(t * 11) * 0.05
      p.headX = 0.05
      p.pad = 1
      break
    }
    case 'campfire': {
      sit(p, seat)
      p.lThighX = p.rThighX = -1.25
      p.lKneeX = p.rKneeX = 1.7
      p.spineX = 0.22
      p.lShoulderX = p.rShoulderX = -0.65
      p.lElbowX = p.rElbowX = -0.75
      if (Math.sin(t * 0.5) > 0.6) {
        p.lShoulderX = p.rShoulderX = -1.2
        p.lElbowX = p.rElbowX = -0.3
      }
      p.headY = Math.sin(t * 0.3) * 0.3
      break
    }
    case 'celebrate': {
      const j = Math.abs(Math.sin(t * 6))
      p.hipsY = STAND_Y + j * 0.22
      p.lKneeX = p.rKneeX = (1 - j) * 0.5
      p.lThighX = p.rThighX = -(1 - j) * 0.3
      p.lShoulderZ = 2.6 + Math.sin(t * 12) * 0.2
      p.rShoulderZ = -2.6 - Math.sin(t * 12) * 0.2
      p.lElbowX = p.rElbowX = -0.2
      p.headX = -0.15
      break
    }
    case 'rest': {
      // lying back (hammock)
      p.hipsY = seat
      p.bodyX = -1.42
      p.lKneeX = p.rKneeX = 0.15
      p.lShoulderZ = 2.4
      p.rShoulderZ = -2.4
      p.lElbowX = p.rElbowX = -2.3
      p.headX = 0.35 + breath
      break
    }
    case 'recline': {
      p.hipsY = seat
      p.spineX = -0.95
      p.lThighX = p.rThighX = -1.4
      p.lKneeX = p.rKneeX = 0.15
      p.lShoulderZ = 2.4
      p.rShoulderZ = -2.4
      p.lElbowX = p.rElbowX = -2.3
      p.headX = 0.4
      break
    }
    default:
      p.spineX = breath
      p.headY = Math.sin(t * 0.4) * 0.3
  }
  return p
}

const Humanoid = forwardRef(function Humanoid({ agentId, color, actionRef, highlight = false, seat = 0.5 }, ref) {
  const g = geo()
  const look = AGENT_LOOKS[agentId] || AGENT_LOOKS.manager_agent
  const shirt = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.7 }), [color])
  useEffect(() => () => shirt.dispose(), [shirt])
  const skin = mat(look.skin, { roughness: 0.8 })
  const hair = mat(look.hair, { roughness: 0.9 })
  const pants = mat(look.pants)
  const shoes = mat(look.shoes, { roughness: 0.6 })
  const dark = mat('#1d1d22', { roughness: 0.4 })
  const white = mat('#ffffff', { roughness: 0.3 })
  const blush = mat('#ff9a9a', { roughness: 1, transparent: true, opacity: 0.55 })
  const accent = mat(new THREE.Color(color).multiplyScalar(0.55).getStyle())

  const J = useRef({})
  const cur = useRef(base({}))
  const tgt = useRef(base({}))
  const eyes = useRef([])
  const bind = (name) => (o) => {
    J.current[name] = o
  }

  useEffect(() => {
    shirt.emissive.set(highlight ? color : '#000000')
    shirt.emissiveIntensity = highlight ? 0.25 : 0
  }, [highlight, color, shirt])

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const action = actionRef?.current?.action || 'idle'
    const s = actionRef?.current?.seat ?? seat
    poseFor(action, t + (actionRef?.current?.phase || 0), tgt.current, s)
    const k = 1 - Math.exp(-Math.min(dt, 0.1) * (action === 'walk' || action === 'celebrate' ? 16 : 7))
    const c = cur.current
    for (const key of JOINTS) c[key] += (tgt.current[key] - c[key]) * k

    const j = J.current
    if (!j.hips) return
    j.hips.position.y = c.hipsY
    j.hips.rotation.x = c.bodyX
    j.spine.rotation.set(c.spineX, 0, c.spineZ)
    j.head.rotation.set(c.headX, c.headY, c.headZ)
    j.lThigh.rotation.set(c.lThighX, 0, c.lThighZ)
    j.rThigh.rotation.set(c.rThighX, 0, c.rThighZ)
    j.lKnee.rotation.x = c.lKneeX
    j.rKnee.rotation.x = c.rKneeX
    j.lShoulder.rotation.set(c.lShoulderX, 0, c.lShoulderZ)
    j.rShoulder.rotation.set(c.rShoulderX, 0, c.rShoulderZ)
    j.lElbow.rotation.x = c.lElbowX
    j.rElbow.rotation.x = c.rElbowX
    j.mug.visible = c.mug > 0.5
    j.pad.visible = c.pad > 0.5
    // blink
    const blink = (t + (actionRef?.current?.phase || 0)) % 4.2 < 0.12 ? 0.1 : 1
    eyes.current.forEach((e) => e && (e.scale.y = blink))
  })

  const arm = (side) => {
    const s = side === 'l' ? 1 : -1
    return (
      <group ref={bind(`${side}Shoulder`)} position={[s * 0.25, 0.5, 0]}>
        <mesh geometry={g.upperArm} material={shirt} castShadow />
        <group ref={bind(`${side}Elbow`)} position={[0, -0.27, 0]}>
          <mesh geometry={g.forearm} material={skin} castShadow />
          <mesh geometry={g.hand} material={skin} castShadow />
          {side === 'r' && (
            <mesh ref={bind('mug')} geometry={g.mug} material={white} position={[0, -0.3, 0.05]} visible={false} />
          )}
          {side === 'l' && (
            <mesh ref={bind('pad')} geometry={g.controller} material={dark} position={[-0.1, -0.3, 0.05]} visible={false} />
          )}
        </group>
      </group>
    )
  }
  const leg = (side) => {
    const s = side === 'l' ? 1 : -1
    return (
      <group ref={bind(`${side}Thigh`)} position={[s * 0.1, 0, 0]}>
        <mesh geometry={g.thigh} material={pants} castShadow />
        <group ref={bind(`${side}Knee`)} position={[0, -0.39, 0]}>
          <mesh geometry={g.shin} material={pants} castShadow />
          <mesh geometry={g.foot} material={shoes} castShadow />
        </group>
      </group>
    )
  }

  return (
    <group ref={ref}>
      <group ref={bind('hips')} position={[0, STAND_Y, 0]}>
        <mesh geometry={g.pelvis} material={pants} castShadow />
        {leg('l')}
        {leg('r')}
        <group ref={bind('spine')} position={[0, 0.02, 0]}>
          <mesh geometry={g.torso} material={shirt} castShadow />
          <mesh geometry={g.collar} material={accent} position={[0, 0.58, 0]} />
          {look.extra === 'tie' && <mesh geometry={g.tie} material={mat('#b91c1c')} position={[0, 0.42, 0.135]} rotation={[-0.12, 0, 0]} />}
          {arm('l')}
          {arm('r')}
          <mesh geometry={g.neck} material={skin} position={[0, 0.62, 0]} />
          <group ref={bind('head')} position={[0, 0.66, 0]}>
            <group position={[0, 0.2, 0]}>
              <mesh geometry={g.head} material={skin} castShadow />
              {/* face */}
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh ref={(o) => (eyes.current[s > 0 ? 0 : 1] = o)} geometry={g.eye} material={dark} position={[s * 0.075, 0.02, 0.185]} />
                  <mesh geometry={g.shine} material={white} position={[s * 0.075 + 0.01, 0.032, 0.21]} />
                  <mesh geometry={g.brow} material={hair} position={[s * 0.078, 0.085, 0.19]} rotation={[0, 0, s * -0.12]} />
                  <mesh geometry={g.cheek} material={blush} position={[s * 0.12, -0.045, 0.172]} />
                </group>
              ))}
              <mesh geometry={g.nose} material={skin} position={[0, -0.02, 0.205]} />
              <mesh geometry={g.mouth} material={mat('#7a2f2f')} position={[0, -0.075, 0.19]} />
              {/* hair */}
              {look.extra !== 'cap' && look.extra !== 'beanie' && (
                <mesh geometry={g.hairTop} material={hair} position={[0, 0.015, -0.012]} rotation={[-0.15, 0, 0]} castShadow />
              )}
              <mesh geometry={g.hairBack} material={hair} position={[0, 0.0, -0.065]} scale={[1, 0.98, 0.9]} />
              {look.hairStyle === 'ponytail' && (
                <mesh geometry={g.ponytail} material={hair} position={[0, -0.02, -0.25]} rotation={[0.5, 0, 0]} castShadow />
              )}
              {look.hairStyle === 'bun' && <mesh geometry={g.bun} material={hair} position={[0, 0.2, -0.1]} />}
              {look.hairStyle === 'long' && <mesh geometry={g.longHair} material={hair} position={[0, -0.18, -0.1]} />}
              {look.extra === 'cap' && (
                <>
                  <mesh geometry={g.capDome} material={shirt} position={[0, 0.02, 0]} />
                  <mesh geometry={g.brim} material={accent} position={[0, 0.07, -0.18]} rotation={[0, Math.PI, 0]} />
                </>
              )}
              {look.extra === 'beanie' && (
                <>
                  <mesh geometry={g.beanie} material={accent} position={[0, 0.01, -0.01]} />
                  <mesh geometry={g.pompom} material={white} position={[0, 0.27, -0.02]} />
                </>
              )}
              {look.extra === 'glasses' &&
                [-1, 1].map((s) => <mesh key={s} geometry={g.lens} material={dark} position={[s * 0.075, 0.02, 0.2]} />)}
              {look.extra === 'glasses' && <mesh geometry={g.bridge} material={dark} position={[0, 0.025, 0.205]} />}
              {look.extra === 'headset' && (
                <>
                  <mesh geometry={g.band} material={dark} position={[0, 0.02, 0]} rotation={[0, Math.PI / 2, 0]} />
                  {[-1, 1].map((s) => (
                    <mesh key={s} geometry={g.earcup} material={dark} position={[s * 0.215, 0.0, 0]} />
                  ))}
                  <mesh geometry={g.mic} material={dark} position={[-0.17, -0.09, 0.1]} rotation={[0, 0.5, 0]} />
                </>
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  )
})

export default Humanoid
