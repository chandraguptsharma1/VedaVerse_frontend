import * as THREE from 'three'
import { B, FY, WORKSTATIONS, ZONES } from '../scene/officeLayout'

/*
 * Where each looping sound lives in the world (metres, same frame as buildOffice/officeLayout).
 * `layer` picks the level from soundscapeLevels() (or SpatialAudio for 'meeting').
 * `hq: true` emitters are skipped on the low render-quality preset (mobile).
 * No `position` = non-positional bed (still on its bus, so it gets the interior muffling).
 */

const v = (x, y, z) => new THREE.Vector3(x, y, z)

// Island sand ellipse from buildOffice: centre (5, 2), radii (31, 25) (south shore extended for RellyBee). The waterline sits at e ≈ 0.97.
const ISLAND = { cx: 6, cz: 4, rx: 38, rz: 30 }
const shore = (deg, e = 0.98) => {
  const a = (deg * Math.PI) / 180
  return v(ISLAND.cx + Math.cos(a) * ISLAND.rx * e, 0.2, ISLAND.cz + Math.sin(a) * ISLAND.rz * e)
}

const [fireX, fireZ] = ZONES.campfire
const [meetX, meetZ] = ZONES.meeting.table
const FAN_Y = FY + 2.95

export const EMITTERS = [
  // ocean: waves breaking along the shoreline all around the island + a quiet distant wash
  { key: 'oceanFront', sound: 'oceanShore', layer: 'ocean', position: shore(90) }, // pier side (+z)
  { key: 'oceanEast', sound: 'oceanShore', layer: 'ocean', position: shore(-25) },
  { key: 'oceanWest', sound: 'oceanShore', layer: 'ocean', position: shore(180) },
  { key: 'oceanNE', sound: 'oceanShore', layer: 'ocean', position: shore(30), hq: true },
  { key: 'oceanBack', sound: 'oceanShore', layer: 'ocean', position: shore(-95), hq: true },
  { key: 'oceanNW', sound: 'oceanShore', layer: 'ocean', position: shore(135), hq: true },
  { key: 'oceanBed', sound: 'oceanBed', layer: 'ocean', tau: 3 },

  // sea breeze bed + coconut-palm canopy rustle at the real palm clusters (canopy height)
  { key: 'breeze', sound: 'breeze', layer: 'breeze', tau: 3 },
  { key: 'palmsHammock', sound: 'palms', layer: 'palms', position: v(19.0, 7.2, -4.7) },
  { key: 'palmsEast', sound: 'palms', layer: 'palms', position: v(24.4, 7.6, 4.0) },
  { key: 'palmsWest', sound: 'palms', layer: 'palms', position: v(-15.6, 8.0, -1.6) },
  { key: 'palmsFront', sound: 'palms', layer: 'palms', position: v(15.8, 7.2, 10.2), hq: true },
  { key: 'palmsBack', sound: 'palms', layer: 'palms', position: v(5.0, 8.0, -12.6), hq: true },

  // time-of-day beds
  { key: 'birdsBed', sound: 'birdsBed', layer: 'birdsBed', tau: 4 },
  { key: 'crickets', sound: 'crickets', layer: 'crickets', tau: 4 },
  { key: 'cricketsBush', sound: 'cricketsNear', layer: 'crickets', position: v(15.8, 0.4, -4.6), tau: 4, hq: true },

  // campfire at the actual fire pit
  { key: 'campfire', sound: 'campfire', layer: 'campfire', position: v(fireX, 0.5, fireZ), tau: 3 },

  // office: ceiling fans (they always spin), meeting table murmur
  { key: 'fanA', sound: 'fan', layer: 'fans', position: v(-4.2, FAN_Y, -0.4) },
  { key: 'fanB', sound: 'fan', layer: 'fans', position: v(0.6, FAN_Y, -0.4), hq: true },
  { key: 'fanC', sound: 'fan', layer: 'fans', position: v(-10.3, FAN_Y, -0.4), hq: true },
  { key: 'meeting', sound: 'meeting', layer: 'meeting', position: v(meetX, FY + 1.1, meetZ), tau: 1.5 },
]

/** Palm canopies where birds call from (random one-shots). */
export const BIRD_PERCHES = [
  v(19.0, 7.5, -4.7), v(23.8, 8.5, 0.2), v(25.0, 7, 8.2), v(14.6, 8, 9.3), v(-15.4, 8.5, 8.0), v(-16.0, 9.5, -2.6),
  v(-15.2, 8, -10.2), v(-11.5, 8, 11.0), v(17.0, 7.5, 11.2), v(11.6, 9, -10.2), v(26.0, 7.5, -5.2), v(-4.5, 9.5, -12.4),
  v(5.5, 8.5, -12.8), v(18.0, 7.5, -9.5),
]

/** Night birds call from further away around the island. */
export const NIGHT_BIRD_RING = { cx: 5, cz: 0, r0: 16, r1: 34 }

const desk = (id, dy = 0.9) => v(WORKSTATIONS[id].x, FY + dy, WORKSTATIONS[id].z)

export const EVENT_SPOTS = {
  spec: desk('product_spec_agent'), // Nova writes MVP specs
  opportunity: desk('manager_agent'), // Atlas scores + saves opportunities
}

/** Interaction points used by agent sounds. */
export const OFFICE_POINTS = {
  coffeeMachine: v(B.x1 - 0.45, FY + 1.25, -2.75),
  doors: [
    { id: 'front', pos: v(-1.8, FY, B.z1) },
    { id: 'deck', pos: v(B.x1, FY, 4.4) },
    { id: 'meeting', pos: v(5.2, FY, ZONES.meeting.z1) },
    { id: 'founder', pos: v(-9.0, FY, ZONES.founder.z1) },
  ],
}

export function deskKeyboard(agentId) {
  const w = WORKSTATIONS[agentId]
  return v(w.x, FY + 0.8, w.z + 0.25)
}
