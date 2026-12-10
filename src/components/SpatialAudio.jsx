import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { audioManager } from '../audio/AudioManager'
import { soundscapeLevels } from '../audio/soundscape'
import { EMITTERS, BIRD_PERCHES, NIGHT_BIRD_RING, EVENT_SPOTS } from '../audio/emitters'
import { istHoursNow } from '../scene/istTime'
import { B } from '../scene/officeLayout'
import { useOfficeStore } from '../store/useOfficeStore'
import { useStudioStore } from '../store/useStudioStore'

/*
 * Spatial audio for the island + office scene (rendered inside the R3F <Canvas>).
 *  - attaches the shared AudioListener to the active camera
 *  - places looping emitters on their real world objects (shoreline, palms, campfire, fans, meeting table)
 *  - crossfades the soundscape with the Indian time of day / HUD preview
 *  - muffles outdoor ambience when the visitor is inside the office (and office sounds while the roof is on)
 *  - schedules randomized birds / night birds
 *  - plays success sounds only for genuine backend events (new revenue events, specs, opportunities, products)
 */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Horizontal distance from (x, z) to the building footprint (0 inside). */
const distToOffice = (x, z) => Math.hypot(Math.max(B.x0 - x, 0, x - B.x1), Math.max(B.z0 - z, 0, z - B.z1))
const rand = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

const tmpDir = new THREE.Vector3()
const tmpPos = new THREE.Vector3()

function useEventSounds() {
  useEffect(() => {
    const seen = { revenue: new Set(), specs: new Set(), opps: new Set(), products: new Set() }
    const seed = (s) => {
      s.revenueEvents.forEach((e) => seen.revenue.add(e.id))
      s.productSpecs.forEach((e) => seen.specs.add(e.id))
      s.opportunities.forEach((e) => seen.opps.add(e.id))
      s.liveProducts.forEach((e) => seen.products.add(e.id))
    }
    // Only items that appear after the initial snapshot are real-time backend events.
    seed(useOfficeStore.getState())
    const fresh = (list, set) => {
      const out = []
      for (const item of list) {
        if (!item?.id || set.has(item.id)) continue
        set.add(item.id)
        out.push(item)
      }
      return out
    }
    return useOfficeStore.subscribe((s, prev) => {
      if (prev.loading && !s.loading) {
        seed(s) // initial REST snapshot arrived: history, not news
        return
      }
      if (s.revenueEvents !== prev.revenueEvents && fresh(s.revenueEvents, seen.revenue).length) {
        audioManager.play('saleChime', { cooldown: 1.2, waitLoad: true })
        audioManager.play('saleCoins', { cooldown: 1.2, volume: 0.9, waitLoad: true })
      }
      if (s.productSpecs !== prev.productSpecs && fresh(s.productSpecs, seen.specs).length) {
        audioManager.play('taskComplete', { position: EVENT_SPOTS.spec, cooldown: 2, waitLoad: true })
      }
      if (s.opportunities !== prev.opportunities && fresh(s.opportunities, seen.opps).length) {
        audioManager.play('taskComplete', { position: EVENT_SPOTS.opportunity, cooldown: 4, volume: 0.55, rate: 1.12, key: 'opp', waitLoad: true })
      }
      if (s.liveProducts !== prev.liveProducts && fresh(s.liveProducts, seen.products).length) {
        audioManager.play('taskComplete', { cooldown: 2, key: 'product', waitLoad: true })
      }
    })
  }, [])
}

/** The visitor walks the pier into the house: soft plank steps, then the front door. */
function useWalkInSounds() {
  const view = useOfficeStore((s) => s.view)
  const prev = useRef(view)
  useEffect(() => {
    const was = prev.current
    prev.current = view
    if (view !== 'entering' || was !== 'island') return
    const timers = []
    for (let i = 0; i < 5; i++) {
      timers.push(setTimeout(() => audioManager.play('stepBridge', { volume: rand(0.45, 0.6), rate: rand(0.94, 1.05), bus: 'sfx' }), 120 + i * 470 + rand(-30, 30)))
    }
    timers.push(setTimeout(() => audioManager.play('doorOpen', { volume: 0.5, bus: 'sfx' }), 2350))
    return () => timers.forEach(clearTimeout)
  }, [view])
}

export default function SpatialAudio() {
  const { scene, camera } = useThree()
  const lowQuality = useOfficeStore((s) => s.quality) === 'low'
  const group = useRef(null)
  const levels = useMemo(() => ({}), [])
  const state = useRef({ hours: null, interior: 0, roof: 1, nextBird: 0, nextNightBird: 0 })

  // Mount the engine (listener on the camera, voice pool in the scene) for this Canvas.
  useEffect(() => {
    audioManager.mount(scene, camera, { lowQuality })
    return () => audioManager.unmount(scene)
  }, [scene, camera, lowQuality])

  // World emitters (looping). Fewer on low quality / mobile.
  const loops = useRef({})
  useEffect(() => {
    const parent = group.current
    const made = {}
    for (const e of EMITTERS) {
      if (lowQuality && e.hq) continue
      made[e.key] = audioManager.createLoop(e.sound, { parent, position: e.position, positional: !!e.position, tau: e.tau ?? 2.5 })
      made[e.key].layer = e.layer
      made[e.key].gain = e.gain ?? 1
    }
    loops.current = made
    // essential ambience first; everything else loads lazily when it becomes audible
    audioManager.preload(['oceanShore', 'oceanBed', 'stepBridge', 'doorOpen'])
    // small one-shots that must be ready the moment a real event happens (queued after the ambience)
    audioManager.preload(['saleChime', 'saleCoins', 'taskComplete', 'stepWood', 'chairCreak', 'mouseClick'])
    return () => Object.values(made).forEach((l) => l.dispose())
  }, [lowQuality])

  useEventSounds()
  useWalkInSounds()

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    const st = state.current
    const s = useOfficeStore.getState()

    // --- time of day (glides like the lighting rig, so previews crossfade smoothly) ---
    const goal = s.timePreview ?? istHoursNow()
    if (st.hours === null) st.hours = goal
    const diff = ((goal - st.hours + 36) % 24) - 12
    const maxStep = dt * 7
    st.hours = Math.abs(diff) <= maxStep ? goal : (st.hours + Math.sign(diff) * maxStep + 24) % 24
    soundscapeLevels(st.hours, levels)

    // --- interior / exterior ---
    let inside = 0
    if (s.view === 'office') {
      camera.getWorldDirection(tmpDir)
      let targetInside = 0
      if (tmpDir.y < -0.05) {
        tmpPos.copy(camera.position).addScaledVector(tmpDir, -camera.position.y / tmpDir.y)
        targetInside = 1 - smooth(0, 5, distToOffice(tmpPos.x, tmpPos.z))
      }
      const camInside = (1 - smooth(0, 4, distToOffice(camera.position.x, camera.position.z))) * (1 - smooth(4.5, 14, camera.position.y))
      inside = Math.max(0.45 * targetInside, camInside)
    }
    // RellyBee: being inside the cottage (roof lifted) muffles the outdoors just like the main office
    const studioOpen = !!useStudioStore.getState().studioView
    if (studioOpen) inside = Math.max(inside, 0.9)
    st.interior += (inside - st.interior) * (1 - Math.exp(-dt * 1.6))
    audioManager.setInterior(st.interior)
    const roof = s.view === 'island' && !studioOpen ? 1 : 0 // roof on → office muffled from outside
    st.roof += (roof - st.roof) * (1 - Math.exp(-dt * 1.2))
    audioManager.setOfficeMuffle(st.roof)

    // --- meeting activity: only while real reports are being delivered ---
    const reporting = s.agents.filter((a) => !a.paused && a.status === 'delivering_report').length
    levels.meeting = reporting ? Math.min(1, 0.55 + reporting * 0.25) : 0

    for (const loop of Object.values(loops.current)) loop.setLevel((levels[loop.layer] ?? 0) * loop.gain)
    audioManager.update(dt)

    // --- randomized birds (Poisson timing, random perch, volume and pitch) ---
    if (!audioManager.running) return
    const now = performance.now() / 1000
    if (levels.birdRate > 0.05) {
      if (!st.nextBird) st.nextBird = now + rand(2, 6)
      if (now >= st.nextBird) {
        const p = pick(BIRD_PERCHES)
        tmpPos.set(p.x + rand(-1.5, 1.5), p.y + rand(-0.5, 1), p.z + rand(-1.5, 1.5))
        audioManager.play('birdCall', { position: tmpPos, volume: levels.birdVolume * rand(0.45, 1), rate: rand(0.93, 1.07) })
        st.nextBird = now - Math.log(1 - Math.random()) * (60 / levels.birdRate)
      }
    } else st.nextBird = 0
    if (levels.nightBirdRate > 0.05) {
      if (!st.nextNightBird) st.nextNightBird = now + rand(8, 20)
      if (now >= st.nextNightBird) {
        const a = Math.random() * Math.PI * 2
        const r = rand(NIGHT_BIRD_RING.r0, NIGHT_BIRD_RING.r1)
        tmpPos.set(NIGHT_BIRD_RING.cx + Math.cos(a) * r, rand(5, 10), NIGHT_BIRD_RING.cz + Math.sin(a) * r)
        audioManager.play('nightBird', { position: tmpPos, volume: rand(0.5, 1), rate: rand(0.96, 1.04) })
        st.nextNightBird = now + Math.max(12, -Math.log(1 - Math.random()) * (60 / levels.nightBirdRate))
      }
    } else st.nextNightBird = 0
  })

  return <group ref={group} name="spatial-audio" />
}
