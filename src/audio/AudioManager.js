import * as THREE from 'three'
import { SOUNDS } from './soundBank'
import { SYNTH } from './synth'
import { useAudioStore } from '../store/useAudioStore'

/*
 * Centralized audio engine for the Vedaverse island (one instance for the whole app).
 *
 *   sources ─► per-sound gain ─► bus (nature | office | sfx): input ─► low-pass ─► volume ─┐
 *                                                                                           ├─► master ─► AudioListener (on the camera)
 *
 * - The AudioContext is created only inside the first explicit user gesture (autoplay policy).
 * - Decoded buffers are cached per sound and shared by every emitter / voice (no duplicate decodes).
 * - Loading is lazy and prioritised: ocean first, everything else when it is first needed.
 * - Looping emitters (Loop) fade smoothly and stop their source after a few silent seconds.
 * - One-shots come from a fixed voice pool, so the number of simultaneous sounds is capped.
 * - The context is suspended while the tab is hidden, while muted and while sound is disabled.
 */

const BASE = `${import.meta.env.BASE_URL || '/'}audio/`
const BUS_IDS = ['nature', 'office', 'sfx']
const MAX_PARALLEL_LOADS = 2
const POSITIONAL_VOICES = { low: 8, normal: 12 }
const FLAT_VOICES = 4
const tmpV = new THREE.Vector3()

function isSafari() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  return /safari/i.test(ua) && !/chrome|chromium|crios|fxios|android|edg/i.test(ua)
}

function placePanner(panner, p, t) {
  if (panner.positionX) {
    panner.positionX.cancelScheduledValues(t)
    panner.positionY.cancelScheduledValues(t)
    panner.positionZ.cancelScheduledValues(t)
    panner.positionX.setValueAtTime(p.x, t)
    panner.positionY.setValueAtTime(p.y, t)
    panner.positionZ.setValueAtTime(p.z, t)
  } else {
    panner.setPosition(p.x, p.y, p.z)
  }
}

/** Configure a PannerNode from a sound definition (inverse-distance attenuation + stereo/HRTF panning). */
function configurePanner(audio, def, lowQuality) {
  const p = audio.panner
  p.panningModel = lowQuality ? 'equalpower' : 'HRTF'
  p.distanceModel = 'inverse'
  p.refDistance = def.ref ?? 2
  p.rolloffFactor = def.rolloff ?? 1
  p.maxDistance = 10000
}

function routeTo(audio, bus) {
  try {
    audio.gain.disconnect()
  } catch {}
  audio.gain.connect(bus.input)
}

/** A continuous, seamlessly looping sound (positional or not) whose level fades smoothly. */
export class Loop {
  constructor(mgr, id, { parent = null, position = null, positional = true, level = 0, tau = 1.5 } = {}) {
    this.mgr = mgr
    this.id = id
    this.def = SOUNDS[id]
    this.positional = positional
    this.tau = tau
    this.target = level
    this.applied = -1
    this.silentFor = 0
    this.audio = null
    this.buffer = null
    this.loading = false
    this.disposed = false
    this.object = new THREE.Object3D()
    this.object.name = `audio-loop:${id}`
    if (position) this.object.position.copy(position)
    if (parent) parent.add(this.object)
    mgr.loops.add(this)
  }

  setLevel(v) {
    this.target = v
  }

  setTau(tau) {
    this.tau = tau
  }

  _ensureAudio() {
    if (this.audio) return
    const mgr = this.mgr
    const a = this.positional ? new THREE.PositionalAudio(mgr.listener) : new THREE.Audio(mgr.listener)
    if (this.positional) configurePanner(a, this.def, mgr.lowQuality)
    routeTo(a, mgr.buses[this.def.bus])
    a.setLoop(true)
    a.gain.gain.value = 0
    this.object.add(a)
    this.audio = a
  }

  tick(dt) {
    const mgr = this.mgr
    if (this.disposed || !mgr.ctx) return
    const want = Math.max(0, this.target) * (this.def.volume ?? 1)
    const ctx = mgr.ctx
    if (want > 0.0005) {
      this.silentFor = 0
      if (!this.buffer) {
        if (!this.loading) {
          this.loading = true
          mgr.load(this.id).then((b) => {
            this.buffer = b
          })
        }
        return
      }
      this._ensureAudio()
      const a = this.audio
      if (!a.buffer) a.setBuffer(this.buffer)
      if (!a.isPlaying) {
        // start at a random point so identical emitters never play in phase
        a.offset = Math.random() * this.buffer.duration * 0.95
        if (this.positional) {
          this.object.updateWorldMatrix(true, false)
          placePanner(a.panner, this.object.getWorldPosition(tmpV), ctx.currentTime)
        }
        const g = a.gain.gain
        g.cancelScheduledValues(ctx.currentTime)
        g.setValueAtTime(0, ctx.currentTime)
        a.play()
        this.applied = -1
      }
    } else if (this.audio?.isPlaying) {
      this.silentFor += dt
      if (this.silentFor > Math.max(3, this.tau * 5)) {
        this.audio.stop()
        this.applied = -1
      }
    }
    if (this.audio?.isPlaying && Math.abs(want - this.applied) > 0.002) {
      this.audio.gain.gain.setTargetAtTime(want, ctx.currentTime, this.tau)
      this.applied = want
    }
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.mgr.loops.delete(this)
    if (this.audio) {
      if (this.audio.isPlaying) this.audio.stop()
      try {
        this.audio.gain.disconnect()
      } catch {}
      this.object.remove(this.audio)
    }
    this.object.parent?.remove(this.object)
  }
}

class AudioManager {
  constructor() {
    this.ctx = null
    this.listener = null
    this.master = null
    this.buses = {}
    this.buffers = new Map()
    this.pending = new Map()
    this.queue = []
    this.activeLoads = 0
    this.loops = new Set()
    this.voices = []
    this.flatVoices = []
    this.voiceRoot = new THREE.Group()
    this.voiceRoot.name = 'audio-voices'
    this.camera = null
    this.lowQuality = false
    this.recent = new Map()
    this.formats = isSafari() ? ['mp3'] : ['ogg', 'mp3']
    this.mounted = 0
    this.listening = false
    this.interior = 0
    this.officeMuffle = 0
    this._applied = {}
    this._muteTimer = null
    this._onGesture = this._onGesture.bind(this)
    this._onVisibility = this._onVisibility.bind(this)
    this._unsub = null
  }

  // ---------------------------------------------------------------- lifecycle

  /** Called by <SpatialAudio> when the 3D scene mounts. Safe to call repeatedly (StrictMode, quality remounts). */
  mount(scene, camera, { lowQuality = false } = {}) {
    this.mounted++
    clearTimeout(this._teardownTimer)
    this.lowQuality = lowQuality
    scene.add(this.voiceRoot)
    this.attachCamera(camera)
    // Remount (e.g. render-quality change rebuilds the Canvas): keep playing if sound was already running.
    const s = useAudioStore.getState()
    if (this.ctx && this.ctx.state !== 'running' && s.enabled && !s.muted && !document.hidden) this.ctx.resume().catch(() => {})
    if (!this.listening) {
      this.listening = true
      for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) window.addEventListener(ev, this._onGesture, { capture: true, passive: true })
      document.addEventListener('visibilitychange', this._onVisibility)
      window.addEventListener('pagehide', this._onVisibility)
      this._unsub = useAudioStore.subscribe((s, prev) => this._onPrefs(s, prev))
    }
    this._syncStatus()
  }

  unmount(scene) {
    this.mounted = Math.max(0, this.mounted - 1)
    scene.remove(this.voiceRoot)
    for (const v of [...this.voices, ...this.flatVoices]) if (v.isPlaying) v.stop()
    if (this.mounted > 0) return
    if (this.listener?.parent) this.listener.parent.remove(this.listener)
    this.camera = null
    // Defer the teardown: a quick remount (StrictMode, quality switch) should not interrupt the sound.
    clearTimeout(this._teardownTimer)
    this._teardownTimer = setTimeout(() => {
      if (this.mounted > 0) return
      if (this.listening) {
        this.listening = false
        for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click']) window.removeEventListener(ev, this._onGesture, { capture: true })
        document.removeEventListener('visibilitychange', this._onVisibility)
        window.removeEventListener('pagehide', this._onVisibility)
        this._unsub?.()
        this._unsub = null
      }
      if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {})
    }, 600)
  }

  attachCamera(camera) {
    this.camera = camera
    if (this.listener && this.listener.parent !== camera) {
      this.listener.parent?.remove(this.listener)
      camera.add(this.listener)
    }
  }

  // ---------------------------------------------------------------- unlock / status

  _onGesture() {
    const s = useAudioStore.getState()
    if (!s.enabled) return
    if (this.ctx && this.ctx.state === 'running') return
    this.unlock()
  }

  /** Create/resume the AudioContext. Must run inside a user-gesture handler. */
  unlock() {
    const s = useAudioStore.getState()
    if (!this.ctx) {
      try {
        this.listener = new THREE.AudioListener()
      } catch (err) {
        console.warn('[audio] Web Audio is not available:', err)
        useAudioStore.getState().setStatus('unsupported')
        return
      }
      this.ctx = this.listener.context
      this.ctx.onstatechange = () => this._syncStatus()
      this._buildGraph()
      if (this.camera) this.camera.add(this.listener)
      this._buildVoices()
    }
    if (!s.enabled || s.muted || document.hidden) {
      // context exists (so unmuting later is instant) but stays silent and suspended
      if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {})
      this._syncStatus()
      return
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    // iOS Safari needs a sound started inside the gesture to fully unlock output.
    try {
      const src = this.ctx.createBufferSource()
      src.buffer = this.ctx.createBuffer(1, 1, 22050)
      src.connect(this.ctx.destination)
      src.start(0)
    } catch {}
    this._pump()
    this._syncStatus()
  }

  _syncStatus() {
    const st = useAudioStore.getState()
    let status
    if (!st.enabled) status = 'off'
    else if (!this.ctx) status = 'locked'
    else if (this.ctx.state === 'running') status = 'running'
    else status = st.muted || document.hidden ? 'suspended' : 'locked'
    if (st.status !== status && st.status !== 'unsupported') st.setStatus(status)
  }

  _onVisibility() {
    if (!this.ctx) return
    const s = useAudioStore.getState()
    if (document.hidden) this.ctx.suspend().catch(() => {})
    else if (s.enabled && !s.muted) this.ctx.resume().catch(() => {})
    this._syncStatus()
  }

  _onPrefs(s, prev) {
    if (!this.ctx) {
      this._syncStatus()
      return
    }
    this.applySettings()
    const wasActive = prev.enabled && !prev.muted
    const isActive = s.enabled && !s.muted
    if (wasActive && !isActive) {
      // let the master fade finish, then stop the audio thread to save battery
      clearTimeout(this._muteTimer)
      this._muteTimer = setTimeout(() => {
        const now = useAudioStore.getState()
        if (!(now.enabled && !now.muted)) this.ctx.suspend().catch(() => {})
      }, 900)
    } else if (!wasActive && isActive && !document.hidden) {
      clearTimeout(this._muteTimer)
      this.ctx.resume().catch(() => {})
    }
    this._syncStatus()
  }

  // ---------------------------------------------------------------- graph

  _buildGraph() {
    const ctx = this.ctx
    this.master = ctx.createGain()
    this.master.gain.value = 0
    // gentle safety limiter so many overlapping sources can never clip
    this.limiter = ctx.createDynamicsCompressor()
    this.limiter.threshold.value = -6
    this.limiter.knee.value = 6
    this.limiter.ratio.value = 12
    this.limiter.attack.value = 0.003
    this.limiter.release.value = 0.25
    this.master.connect(this.limiter)
    this.limiter.connect(this.listener.getInput())
    for (const id of BUS_IDS) {
      const input = ctx.createGain()
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 20000
      filter.Q.value = 0.4
      const out = ctx.createGain()
      input.connect(filter)
      filter.connect(out)
      out.connect(this.master)
      this.buses[id] = { input, filter, out }
    }
    this.applySettings()
  }

  _buildVoices() {
    const n = this.lowQuality ? POSITIONAL_VOICES.low : POSITIONAL_VOICES.normal
    for (let i = 0; i < n; i++) {
      const v = new THREE.PositionalAudio(this.listener)
      v.userData = { id: null, priority: 0, started: 0 }
      this.voiceRoot.add(v)
      this.voices.push(v)
    }
    for (let i = 0; i < FLAT_VOICES; i++) {
      const v = new THREE.Audio(this.listener)
      v.userData = { id: null, priority: 0, started: 0 }
      this.flatVoices.push(v)
    }
  }

  _ramp(param, key, value, tau = 0.08) {
    if (this._applied[key] !== undefined && Math.abs(this._applied[key] - value) < 0.0005) return
    this._applied[key] = value
    param.setTargetAtTime(value, this.ctx.currentTime, tau)
  }

  /** Apply user volumes + the interior/roof muffling to the bus graph. */
  applySettings() {
    if (!this.ctx) return
    const s = useAudioStore.getState()
    const on = s.enabled && !s.muted
    this._ramp(this.master.gain, 'master', on ? s.master * s.master : 0, 0.12) // squared: perceptual taper
    const k = this.interior
    const r = this.officeMuffle
    this._ramp(this.buses.nature.out.gain, 'nature', s.nature * s.nature * (1 - 0.55 * k), 0.4)
    this._ramp(this.buses.office.out.gain, 'office', s.office * s.office * (1 - 0.35 * r), 0.4)
    this._ramp(this.buses.sfx.out.gain, 'sfx', s.sfx * s.sfx, 0.1)
    // log-interpolated cut-off: 20 kHz (open air) → ~1 kHz (behind walls)
    const fNature = 20000 * Math.pow(950 / 20000, Math.pow(k, 1.3))
    const fOffice = 20000 * Math.pow(1300 / 20000, r)
    this._ramp(this.buses.nature.filter.frequency, 'fNature', fNature, 0.45)
    this._ramp(this.buses.office.filter.frequency, 'fOffice', fOffice, 0.45)
  }

  /** k: 0 outdoors … 1 inside the office (outdoor ambience quieter + muffled). */
  setInterior(k) {
    if (Math.abs(k - this.interior) < 0.003) return
    this.interior = k
    this.applySettings()
  }

  /** r: 0 roof open … 1 house closed (office sounds muffled from outside). */
  setOfficeMuffle(r) {
    if (Math.abs(r - this.officeMuffle) < 0.003) return
    this.officeMuffle = r
    this.applySettings()
  }

  // ---------------------------------------------------------------- loading

  /** Fetch + decode a sound once (deduplicated, prioritised). Resolves to the AudioBuffer, or null on failure. */
  load(id) {
    const def = SOUNDS[id]
    if (!def) return Promise.resolve(null)
    const key = def.file // sounds that share a file share one decoded buffer
    if (this.buffers.has(key)) return Promise.resolve(this.buffers.get(key))
    if (this.pending.has(key)) return this.pending.get(key)
    const p = new Promise((resolve) => this.queue.push({ id, priority: def.priority ?? 5, resolve }))
    this.pending.set(key, p)
    this._pump()
    return p
  }

  /** Warm the cache for a list of sounds (lowest priority number first). */
  preload(ids) {
    ids.forEach((id) => this.load(id))
  }

  _pump() {
    if (!this.ctx) return
    while (this.activeLoads < MAX_PARALLEL_LOADS && this.queue.length) {
      this.queue.sort((a, b) => a.priority - b.priority)
      const job = this.queue.shift()
      this.activeLoads++
      this._fetchDecode(SOUNDS[job.id])
        .then((buf) => {
          this.buffers.set(SOUNDS[job.id].file, buf)
          job.resolve(buf)
        })
        .catch((err) => {
          console.warn(`[audio] could not load "${job.id}":`, err?.message || err)
          job.resolve(null)
        })
        .finally(() => {
          this.activeLoads--
          this._pump()
        })
    }
  }

  async _fetchDecode(def) {
    if (def.synth) return SYNTH[def.synth](this.ctx) // generated in code: nothing to download
    let lastErr = null
    for (const ext of this.formats) {
      const url = `${BASE}${def.file}.${ext}`
      try {
        const res = await fetch(url)
        if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
        if ((res.headers.get('content-type') || '').includes('text/html')) throw new Error(`missing file ${url}`)
        const data = await res.arrayBuffer()
        return await this.ctx.decodeAudioData(data)
      } catch (err) {
        lastErr = err
      }
    }
    throw lastErr
  }

  // ---------------------------------------------------------------- playback

  createLoop(id, opts) {
    return new Loop(this, id, opts)
  }

  /** Per-frame update from the render loop. */
  update(dt) {
    if (!this.ctx) return
    for (const loop of this.loops) loop.tick(dt)
  }

  get running() {
    return !!this.ctx && this.ctx.state === 'running'
  }

  listenerPosition(target = tmpV) {
    if (this.listener) return this.listener.getWorldPosition(target)
    if (this.camera) return target.copy(this.camera.position)
    return target.set(0, 0, 0)
  }

  /**
   * Play a one-shot from the capped voice pool.
   * opts: position (Vector3, positional when given), volume, rate, sprite ('random' | index),
   *       priority (higher wins voice stealing), cooldown (s), key (cooldown key), bus (override).
   * Returns true if the sound started.
   */
  play(id, opts = {}) {
    const def = SOUNDS[id]
    if (!def || !this.running) return false
    const buf = this.buffers.get(def.file)
    if (!buf) {
      // important one-shots (backend events) play as soon as they are decoded, if that is quick
      const t0 = performance.now()
      this.load(id).then((b) => {
        if (b && opts.waitLoad && performance.now() - t0 < 2500) this.play(id, { ...opts, waitLoad: false })
      })
      return false
    }
    const now = this.ctx.currentTime
    const key = opts.key || id
    if (opts.cooldown && now - (this.recent.get(key) ?? -1e9) < opts.cooldown) return false
    const position = opts.position || null
    if (position && def.cull && this.listenerPosition().distanceTo(position) > def.cull) return false

    const pool = position ? this.voices : this.flatVoices
    let same = 0
    for (const v of pool) if (v.isPlaying && v.userData.id === id) same++
    if (def.maxVoices && same >= def.maxVoices) return false
    const priority = opts.priority ?? def.voicePriority ?? 1
    let voice = pool.find((v) => !v.isPlaying)
    if (!voice) {
      let victim = null
      for (const v of pool) {
        if (!victim || v.userData.priority < victim.userData.priority || (v.userData.priority === victim.userData.priority && v.userData.started < victim.userData.started)) victim = v
      }
      if (!victim || victim.userData.priority > priority) return false
      voice = victim
    }
    if (voice.isPlaying) voice.stop()

    routeTo(voice, this.buses[opts.bus || def.bus])
    voice.setBuffer(buf)
    voice.setLoop(false)
    let sprite = null
    if (def.sprites?.length) {
      const idx = opts.sprite === undefined || opts.sprite === 'random' ? Math.floor(Math.random() * def.sprites.length) : opts.sprite
      sprite = def.sprites[idx % def.sprites.length]
    }
    voice.offset = sprite ? sprite[0] : 0
    voice.duration = sprite ? sprite[1] : undefined
    voice.setPlaybackRate(opts.rate ?? 1)
    const g = voice.gain.gain
    g.cancelScheduledValues(now)
    g.setValueAtTime((def.volume ?? 1) * (opts.volume ?? 1), now)
    if (position) {
      configurePanner(voice, def, this.lowQuality)
      voice.position.copy(position)
      voice.updateMatrixWorld(true)
      placePanner(voice.panner, position, now)
    }
    voice.userData.id = id
    voice.userData.priority = priority
    voice.userData.started = now
    voice.play()
    this.recent.set(key, now)
    return true
  }
}

export const audioManager = new AudioManager()

// Dev-only handle for debugging / automated checks.
if (import.meta.env.DEV && typeof window !== 'undefined') window.__audio = audioManager
