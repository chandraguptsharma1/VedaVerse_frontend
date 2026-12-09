/**
 * Island soundscape by Indian time of day (Asia/Kolkata, or the HUD preview hour).
 *
 * Returns smooth 0..1 levels per ambience layer. The weights overlap so moving from one
 * period to the next crossfades the layers (the emitters also smooth every change).
 */

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Trapezoid membership on a 24 h circle: fades in over [a,b], holds to c, fades out over [c,d]. */
function band(h, a, b, c, d) {
  // unwrap so the band can cross midnight
  let x = h
  if (d > 24 && x < a) x += 24
  return smooth(a, b, x) * (1 - smooth(c, d, x))
}

/** Period weights (sum ≈ 1) for a decimal IST hour. */
export function periodWeights(hours) {
  const h = ((hours % 24) + 24) % 24
  const morning = band(h, 5.0, 6.0, 8.5, 9.5)
  const day = band(h, 8.5, 9.5, 16.5, 17.5)
  const evening = band(h, 16.5, 17.5, 19.0, 20.0)
  const night = Math.max(0, 1 - morning - day - evening)
  return { morning, day, evening, night }
}

const mix = (w, m, d, e, n) => w.morning * m + w.day * d + w.evening * e + w.night * n

/**
 * Layer levels (0..1, before the per-sound base volume and the user's bus volumes).
 * birdRate / nightBirdRate are average calls per minute for the randomized one-shots.
 */
export function soundscapeLevels(hours, out = {}) {
  const w = periodWeights(hours)
  out.weights = w
  //                       morning  day   evening night
  out.ocean = mix(w, 0.85, 1.0, 0.8, 0.55) // quiet ocean at night
  out.breeze = mix(w, 0.8, 0.7, 0.5, 0.3)
  out.palms = mix(w, 0.85, 0.9, 0.55, 0.4)
  out.birdsBed = mix(w, 1.0, 0.35, 0.12, 0)
  out.crickets = mix(w, 0.05, 0, 0.45, 1.0)
  out.campfire = mix(w, 0.35, 0.35, 0.9, 1.0)
  out.fans = mix(w, 0.85, 1.0, 0.85, 0.7)
  out.birdRate = mix(w, 6, 3.5, 1.2, 0)
  out.birdVolume = mix(w, 1.0, 0.9, 0.55, 0) // quieter birds in the evening
  out.nightBirdRate = mix(w, 0, 0, 0.25, 1.1)
  return out
}
