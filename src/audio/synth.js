/*
 * Procedurally generated sounds (no recordings, no third-party assets, so no licence obligations).
 * Original work for this project, released as CC0 / public domain. See AUDIO_LICENSES.md.
 */

function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296 - 0.5
  }
}

/** 4 s seamless loop: mains hum (100/200/300 Hz, whole cycles) + soft cooling-fan air noise. */
function projector(ctx) {
  const rate = ctx.sampleRate
  const len = Math.round(rate * 4)
  const buf = ctx.createBuffer(1, len, rate)
  const d = buf.getChannelData(0)
  const rnd = seeded(7)
  let lp = 0
  for (let i = 0; i < len; i++) {
    const t = i / rate
    lp += (rnd() - lp) * 0.12 // one-pole low-pass noise
    d[i] = 0.18 * Math.sin(2 * Math.PI * 100 * t) + 0.08 * Math.sin(2 * Math.PI * 200 * t) + 0.04 * Math.sin(2 * Math.PI * 300 * t) + 0.5 * lp
  }
  // cross-fade the tail into the head so the noise has no click at the loop point
  const fade = Math.round(rate * 0.25)
  for (let i = 0; i < fade; i++) {
    const k = i / fade
    d[i] = d[i] * k + d[len - fade + i] * (1 - k)
  }
  const out = ctx.createBuffer(1, len - fade, rate)
  out.copyToChannel(d.subarray(0, len - fade), 0)
  return Promise.resolve(out)
}

/** Soft three-note bell arpeggio: render finished. */
function renderDone(ctx) {
  const rate = ctx.sampleRate
  const len = Math.round(rate * 1.8)
  const buf = ctx.createBuffer(1, len, rate)
  const d = buf.getChannelData(0)
  const notes = [[659.25, 0], [783.99, 0.14], [987.77, 0.28]]
  for (const [f, at] of notes) {
    const start = Math.round(at * rate)
    for (let i = start; i < len; i++) {
      const t = (i - start) / rate
      const env = Math.exp(-t * 3.2) * Math.min(1, t * 400)
      d[i] += env * (0.22 * Math.sin(2 * Math.PI * f * t) + 0.07 * Math.sin(2 * Math.PI * f * 2.76 * t) + 0.03 * Math.sin(2 * Math.PI * f * 5.4 * t))
    }
  }
  return Promise.resolve(buf)
}

export const SYNTH = { projector, renderDone }
