import * as THREE from 'three'

/**
 * Keyframed lighting for the IST day:
 *   06–09 soft morning · 09–17 bright tropical day · 17–19 golden sunset · 19–06 moonlight + lamps.
 * Values are smoothly interpolated between neighbouring keyframes.
 */

const C = (hex) => new THREE.Color(hex)

const STAGES = {
  night: {
    skyTop: C('#040a1c'), skyHorizon: C('#0e1b3c'), glow: C('#000000'), glowStrength: 0,
    fog: C('#0b1630'), hemiSky: C('#2a3d6a'), hemiGround: C('#0c1226'), hemi: 0.5,
    sun: C('#9fb4ff'), sunIntensity: 0.55, water: C('#2f4470'), cloud: C('#2c3a5e'), lamps: 1, stars: 1,
  },
  dawn: {
    skyTop: C('#4d5b9a'), skyHorizon: C('#f7a98a'), glow: C('#ffb27a'), glowStrength: 1.1,
    fog: C('#e8b39c'), hemiSky: C('#ffc4a8'), hemiGround: C('#7a5a48'), hemi: 0.9,
    sun: C('#ffaa70'), sunIntensity: 1.4, water: C('#f2d6c8'), cloud: C('#ffc6b4'), lamps: 0.6, stars: 0,
  },
  morning: {
    skyTop: C('#5d9bd8'), skyHorizon: C('#dcecf2'), glow: C('#fff0d0'), glowStrength: 0.6,
    fog: C('#d3e8ef'), hemiSky: C('#e6f0ff'), hemiGround: C('#cfae80'), hemi: 1.2,
    sun: C('#ffe2b8'), sunIntensity: 2.4, water: C('#f4fbff'), cloud: C('#ffffff'), lamps: 0, stars: 0,
  },
  day: {
    skyTop: C('#3d8fd9'), skyHorizon: C('#c4e8f6'), glow: C('#fff4d6'), glowStrength: 0.35,
    fog: C('#bfe5f4'), hemiSky: C('#d6ecff'), hemiGround: C('#d8b47c'), hemi: 1.45,
    sun: C('#fff1d6'), sunIntensity: 3.2, water: C('#ffffff'), cloud: C('#ffffff'), lamps: 0, stars: 0,
  },
  golden: {
    skyTop: C('#6a78b8'), skyHorizon: C('#ffb37a'), glow: C('#ff9a55'), glowStrength: 1.4,
    fog: C('#f4b48e'), hemiSky: C('#ffc29a'), hemiGround: C('#8a5a3c'), hemi: 1.05,
    sun: C('#ff9446'), sunIntensity: 2.6, water: C('#ffe0cc'), cloud: C('#ffb7a0'), lamps: 0.55, stars: 0,
  },
  dusk: {
    skyTop: C('#262c63'), skyHorizon: C('#c8647a'), glow: C('#ff7a4a'), glowStrength: 0.9,
    fog: C('#6a4a6a'), hemiSky: C('#8a6a9a'), hemiGround: C('#3a2a30'), hemi: 0.7,
    sun: C('#ff7040'), sunIntensity: 0.6, water: C('#9a8aa8'), cloud: C('#a07a9a'), lamps: 0.95, stars: 0.4,
  },
}

const KEYFRAMES = [
  [0, 'night'],
  [5.4, 'night'],
  [6.2, 'dawn'],
  [7.6, 'morning'],
  [9.2, 'day'],
  [16.6, 'day'],
  [17.8, 'golden'],
  [18.7, 'dusk'],
  [19.4, 'night'],
  [24, 'night'],
]

const SUNRISE = 6
const SUNSET = 19
const MOON_DIR = new THREE.Vector3(-0.55, 0.3, -0.78).normalize()

const smoothstep = (t) => t * t * (3 - 2 * t)

export function createEnvironmentState() {
  const env = { sunDir: new THREE.Vector3(0, 1, 0), lightDir: new THREE.Vector3(0, 1, 0), moonDir: MOON_DIR.clone(), sunUp: true }
  for (const [k, v] of Object.entries(STAGES.day)) env[k] = v instanceof THREE.Color ? v.clone() : v
  return env
}

/** Fill `env` with the interpolated environment for a decimal IST hour. */
export function computeEnvironment(hours, env) {
  const h = ((hours % 24) + 24) % 24
  let i = 0
  while (i < KEYFRAMES.length - 2 && h >= KEYFRAMES[i + 1][0]) i++
  const [h0, s0] = KEYFRAMES[i]
  const [h1, s1] = KEYFRAMES[i + 1]
  const t = smoothstep(Math.min(1, Math.max(0, (h - h0) / (h1 - h0 || 1))))
  const a = STAGES[s0]
  const b = STAGES[s1]
  for (const key of Object.keys(a)) {
    if (a[key] instanceof THREE.Color) env[key].copy(a[key]).lerp(b[key], t)
    else env[key] = a[key] + (b[key] - a[key]) * t
  }

  // Sun path: rises behind-right (east), passes in front, sets back-left so the sunset glow is in view.
  const f = (h - SUNRISE) / (SUNSET - SUNRISE)
  const phi = 0.29 + f * 3.64
  const y = Math.sin(Math.PI * Math.min(1, Math.max(0, f))) * 0.88 + (f < 0 || f > 1 ? -0.1 : 0)
  const r = Math.sqrt(Math.max(0, 1 - y * y))
  env.sunDir.set(Math.cos(phi) * r, y, Math.sin(phi) * r).normalize()
  env.sunUp = f > 0 && f < 1
  // The shadow-casting light follows the sun by day and the moon by night.
  env.lightDir.copy(env.sunUp ? env.sunDir : MOON_DIR)
  if (env.sunUp) env.sunIntensity *= Math.min(1, Math.sin(Math.PI * f) * 4 + 0.05)
  return env
}
