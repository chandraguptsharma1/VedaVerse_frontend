/*
 * Sound catalogue. Files live in public/audio/<file>.ogg (+ .mp3 fallback for Safari).
 * Sources and licenses: see AUDIO_LICENSES.md in the frontend folder.
 *
 *   bus       nature | office | sfx (user volume groups)
 *   volume    base gain (assets are loudness-normalised; this balances the mix)
 *   ref       PannerNode refDistance in metres (inverse distance model): full level inside ref, then ~ref/d
 *   rolloff   PannerNode rolloffFactor
 *   cull      one-shots farther than this from the listener are skipped (saves voices)
 *   maxVoices max simultaneous instances of this one-shot
 *   sprites   [offset, duration] slices inside one file (random slice per play)
 *   priority  load priority (0 = first). Lower numbers are fetched before higher ones.
 */

export const SOUNDS = {
  // ------------------------------------------------------------------ nature (loops)
  oceanShore: { file: 'nature/ocean-shore', bus: 'nature', volume: 1.4, ref: 9, rolloff: 1, priority: 0 },
  oceanBed: { file: 'nature/ocean-distant', bus: 'nature', volume: 0.3, priority: 0 },
  breeze: { file: 'nature/sea-breeze', bus: 'nature', volume: 0.32, priority: 2 },
  palms: { file: 'nature/palm-rustle', bus: 'nature', volume: 0.9, ref: 5, priority: 2 },
  birdsBed: { file: 'nature/birds-morning', bus: 'nature', volume: 0.3, priority: 3 },
  crickets: { file: 'nature/crickets-night', bus: 'nature', volume: 0.5, priority: 3 },
  cricketsNear: { file: 'nature/cricket-near', bus: 'nature', volume: 0.55, ref: 3, priority: 4 },
  campfire: { file: 'nature/campfire', bus: 'nature', volume: 1.6, ref: 2.5, priority: 2 },

  // ------------------------------------------------------------------ nature (randomized one-shots)
  birdCall: {
    file: 'nature/bird-calls',
    bus: 'nature',
    volume: 0.55,
    ref: 6,
    cull: 80,
    maxVoices: 2,
    priority: 3,
    sprites: [[0, 1.2], [1.4, 1.6], [3.2, 1.5], [4.9, 1.6], [6.7, 1.5], [8.4, 1.8], [10.4, 1.4], [12, 1.4], [13.6, 1.1], [14.9, 1], [16.1, 1.4], [17.7, 1.1]],
  },
  nightBird: { file: 'nature/night-birds', bus: 'nature', volume: 0.6, ref: 10, cull: 90, maxVoices: 1, priority: 5, sprites: [] },

  // ------------------------------------------------------------------ office
  typing: { file: 'office/typing', bus: 'office', volume: 1.8, ref: 1.0, priority: 4 },
  fan: { file: 'office/ceiling-fan', bus: 'office', volume: 0.35, ref: 1.5, priority: 4 },
  meeting: { file: 'office/meeting-murmur', bus: 'office', volume: 0.6, ref: 2.5, priority: 5 },
  mouseClick: { file: 'office/mouse-click', bus: 'office', volume: 0.5, ref: 0.8, cull: 20, maxVoices: 2, priority: 5, sprites: [] },
  chairCreak: { file: 'office/chair', bus: 'office', volume: 0.55, ref: 1.2, cull: 25, maxVoices: 2, priority: 5, sprites: [] },
  chairDrag: { file: 'office/chair', bus: 'office', volume: 0.5, ref: 1.2, cull: 25, maxVoices: 2, priority: 5, sprites: [] },
  doorCreak: { file: 'office/wooden-door', bus: 'office', volume: 0.45, ref: 1.5, cull: 30, maxVoices: 1, priority: 5, sprites: [] },
  doorOpen: { file: 'office/wooden-door', bus: 'sfx', volume: 0.5, maxVoices: 1, priority: 3, sprites: [] },
  coffee: { file: 'office/coffee-machine', bus: 'office', volume: 0.6, ref: 1.5, cull: 35, maxVoices: 1, priority: 6 },

  // ------------------------------------------------------------------ footsteps (sprites)
  stepWood: {
    file: 'footsteps/wood-floor',
    bus: 'office',
    volume: 0.5,
    ref: 1.2,
    cull: 26,
    maxVoices: 4,
    priority: 4,
    sprites: [[0, 0.34], [0.49, 0.34], [0.98, 0.34], [1.47, 0.34], [1.96, 0.34], [2.45, 0.34], [2.94, 0.34], [3.43, 0.34], [3.92, 0.34], [4.41, 0.34], [4.9, 0.34], [5.39, 0.34]],
  },
  stepBridge: {
    file: 'footsteps/wood-bridge',
    bus: 'office',
    volume: 0.55,
    ref: 1.4,
    cull: 30,
    maxVoices: 4,
    priority: 3,
    sprites: [[0, 0.38], [0.53, 0.38], [1.06, 0.38], [1.59, 0.38], [2.12, 0.38], [2.65, 0.38], [3.18, 0.38], [3.71, 0.38], [4.24, 0.28], [4.67, 0.38], [5.2, 0.38], [5.73, 0.38]],
  },

  // ------------------------------------------------------------------ RellyBee studio (generated in code, see synth.js)
  rbProjector: { file: 'synth/rb-projector', synth: 'projector', bus: 'office', volume: 0.55, ref: 1.6, priority: 5 },
  rbRenderDone: { file: 'synth/rb-render-done', synth: 'renderDone', bus: 'sfx', volume: 0.5, ref: 3, voicePriority: 3, priority: 5 },

  // ------------------------------------------------------------------ backend events
  taskComplete: { file: 'events/task-complete', bus: 'sfx', volume: 0.5, ref: 4, voicePriority: 3, priority: 5 },
  saleChime: { file: 'events/sale-chime', bus: 'sfx', volume: 0.45, voicePriority: 3, priority: 5 },
  saleCoins: { file: 'events/sale-coins', bus: 'sfx', volume: 0.5, voicePriority: 3, priority: 5 },
}
