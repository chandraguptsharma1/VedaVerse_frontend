import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { audioManager } from './AudioManager'
import { OFFICE_POINTS, deskKeyboard } from './emitters'
import { B, SPOTS } from '../scene/officeLayout'
import { useOfficeStore } from '../store/useOfficeStore'

/*
 * Sounds for one office agent, driven only by its real backend state and its actual animation:
 *  - typing loop at its own keyboard: only while the backend says it is working (scanning / writing_spec),
 *    it is seated at its desk in the typing pose, and not in the "hand to chin" thinking pause
 *  - occasional mouse clicks while working
 *  - footsteps on every foot strike of the walk cycle (wood floor inside, planks on the deck, silent on sand)
 *  - chair creak when it sits down, chair drag when it gets up
 *  - coffee machine when it actually arrives at the coffee counter
 *  - a soft door creak when it walks through a doorway
 */

const WORKING = new Set(['scanning', 'writing_spec'])
const CHAIR_KINDS = new Set(['desk', 'meeting', 'coffee']) // spots with a real chair (not sofa, log bench, lounger)
const STEP_RATE = 7.2 // must match poseFor('walk') in Humanoid.jsx
const rand = (a, b) => a + Math.random() * (b - a)
const tmp = new THREE.Vector3()

function surfaceAt(pos) {
  const inside = pos.x >= B.x0 && pos.x <= B.x1 && pos.z >= B.z0 && pos.z <= B.z1
  if (inside) return 'wood'
  if (pos.y > 0.08) return 'planks' // outdoor deck / steps
  return 'sand'
}

export function useAgentAudio(agentId, nav, actionRef) {
  const scene = useThree((s) => s.scene)
  const keyboard = useMemo(() => deskKeyboard(agentId), [agentId])
  const typing = useRef(null)
  const st = useRef({ stepIdx: null, spot: undefined, arrived: false, seated: false, sitAt: 0, nextClick: 0, doorCool: {} })

  useEffect(() => {
    const loop = audioManager.createLoop('typing', { parent: scene, position: keyboard, tau: 0.08 })
    typing.current = loop
    return () => {
      loop.dispose()
      typing.current = null
    }
  }, [scene, keyboard])

  useFrame(({ clock }) => {
    const loop = typing.current
    if (!loop) return
    const t = clock.elapsedTime
    const act = actionRef.current
    const s = st.current
    const me = useOfficeStore.getState().agents.find((a) => a.agent_id === agentId)
    const working = !!me && !me.paused && WORKING.has(me.status)
    const atDesk = nav.spot === `desk:${agentId}` && nav.arrived && !nav.path.length
    const thinking = Math.sin((t + act.phase) * 0.7) > 0.82 // Humanoid 'type' pose: hand to chin
    const typingNow = working && atDesk && act.action === 'type' && !thinking
    loop.setLevel(typingNow ? 1 : 0)
    if (!audioManager.running) return

    // mouse clicks between bursts of typing
    if (working && atDesk) {
      if (!s.nextClick) s.nextClick = t + rand(2, 6)
      if (t >= s.nextClick) {
        tmp.copy(keyboard).setX(keyboard.x + 0.32)
        audioManager.play('mouseClick', { position: tmp, volume: rand(0.6, 1), rate: rand(0.96, 1.04) })
        s.nextClick = t + (thinking ? rand(0.8, 2) : rand(3, 9))
      }
    } else s.nextClick = 0

    // footsteps locked to the walk cycle: a foot strikes at w = π/2 + kπ
    if (act.action === 'walk') {
      const w = (t + act.phase) * STEP_RATE
      const idx = Math.floor((w - Math.PI / 2) / Math.PI)
      if (s.stepIdx !== null && idx !== s.stepIdx) {
        const surface = surfaceAt(nav.pos)
        if (surface !== 'sand') {
          tmp.copy(nav.pos).setY(nav.pos.y + 0.03)
          audioManager.play(surface === 'wood' ? 'stepWood' : 'stepBridge', { position: tmp, volume: rand(0.65, 1), rate: rand(0.92, 1.08) })
        }
        // doorways
        for (const d of OFFICE_POINTS.doors) {
          const dx = nav.pos.x - d.pos.x
          const dz = nav.pos.z - d.pos.z
          if (dx * dx + dz * dz < 0.7 * 0.7 && t > (s.doorCool[d.id] || 0)) {
            s.doorCool[d.id] = t + 10
            if (Math.random() < 0.45) audioManager.play('doorCreak', { position: d.pos, volume: rand(0.35, 0.6), rate: rand(0.95, 1.05) })
          }
        }
      }
      s.stepIdx = idx
    } else s.stepIdx = null

    // seat / leave / arrive transitions
    const spot = SPOTS[nav.spot]
    if (nav.spot !== s.spot) {
      const first = s.spot === undefined || s.spot === null // initial placement on load is silent
      if (first) {
        s.spot = nav.spot
        s.arrived = true
        s.seated = !!spot && spot.seat >= 0.4 && CHAIR_KINDS.has(String(nav.spot).split(':')[0])
        return
      }
      if (s.seated) audioManager.play('chairDrag', { position: SPOTS[s.spot]?.pos || nav.pos, volume: rand(0.5, 0.8), rate: rand(0.95, 1.05) })
      s.spot = nav.spot
      s.arrived = false
      s.seated = false
    }
    if (spot && nav.arrived && !s.arrived) {
      s.arrived = true
      if (spot.seat >= 0.4 && CHAIR_KINDS.has(nav.spot.split(':')[0])) {
        s.seated = true
        s.sitAt = t + 0.35 // when the sitting pose has mostly blended in
      }
      if (nav.spot === 'coffee:counter') audioManager.play('coffee', { position: OFFICE_POINTS.coffeeMachine, cooldown: 45 })
    }
    if (s.sitAt && t >= s.sitAt) {
      s.sitAt = 0
      if (spot) audioManager.play('chairCreak', { position: spot.pos, volume: rand(0.45, 0.8), rate: rand(0.95, 1.05) })
    }
  })
}
