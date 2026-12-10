import * as THREE from 'three'
import { FY } from './officeLayout'

/*
 * RellyBee Creative Studio — independent tropical film-production cottage on the west side
 * of the Vedaverse island. Footprint: x[-25.5, -16.5] (9 m) × z[-7.5, 1.5] (9 m).
 * Separated from Vedaverse (x[-13, 9]) by a 3.5 m tropical garden & wooden pathway.
 */
export const RB = { x0: -25.5, x1: -16.5, z0: -7.5, z1: 1.5, wallH: 3.2, cut: 1.1 }
export const RB_DOOR = [-21.8, -20.2] // front veranda entrance along z = RB.z1 (1.5)

export const RB_ZONES = {
  director: { x0: -25.5, x1: -21.0, z0: -7.5, z1: -3.4 }, // A. Creative Director & Research
  script: { x0: -21.0, x1: -16.5, z0: -7.5, z1: -3.4 }, // B. Scriptwriting
  editing: { x0: -25.5, x1: -21.2, z0: -3.4, z1: 1.5 }, // C. Video Editing Station
  booth: { x0: -21.2, x1: -18.8, z0: -3.4, z1: -0.6 }, // D. Voiceover Recording Booth
  design: { x0: -18.8, x1: -16.5, z0: -3.4, z1: 1.5 }, // E. Visual Design Station
  theatre: { x0: -21.2, x1: -18.8, z0: -0.6, z1: 1.5 }, // F. Mini Screening Theatre (front-center)
  outdoorCinema: { x: -21.0, z: 9.2 },
  gardenBench: { x: -14.8, z: -2.5 },
}

export const RB_AGENTS = {
  rex: { name: 'Rex', role: 'Creative Director', color: '#eab308', zone: 'Director & Research' },
  ivy: { name: 'Ivy', role: 'Movie Researcher', color: '#fef08a', zone: 'Director & Research' },
  luna: { name: 'Luna', role: 'Scriptwriter', color: '#f59e0b', zone: 'Scriptwriting Area' },
  kai: { name: 'Kai', role: 'Video Editor', color: '#334155', zone: 'Video Editing Station' },
  pixel: { name: 'Pixel', role: 'Visual Designer', color: '#14b8a6', zone: 'Visual Design Station' },
  buzz: { name: 'Buzz', role: 'Channel Manager', color: '#facc15', zone: 'Screening & Publishing' },
}

export const RB_WORKSTATIONS = {
  rex: { x: -23.8, z: -6.0, rotY: 0 },
  ivy: { x: -22.0, z: -6.0, rotY: 0 },
  luna: { x: -18.4, z: -6.0, rotY: 0 },
  kai: { x: -23.9, z: -1.4, rotY: -Math.PI / 2 },
  pixel: { x: -17.6, z: -0.9, rotY: Math.PI / 2 },
  buzz: { x: -20.0, z: 0.2, rotY: Math.PI },
}

// ---------- Waypoint navigation graph ----------
const N = {}
const node = (id, x, z, y = FY) => (N[id] = new THREE.Vector3(x, y, z))

node('hallW', -22.6, -3.5)
node('hallC', -20.5, -3.5)
node('hallE', -18.2, -3.5)
node('dirN', -22.9, -4.7)
node('scrN', -18.4, -4.7)
node('editC', -22.8, -1.4)
node('desC', -18.2, -0.9)
node('boothDoor', -20.0, -3.5)
node('boothIn', -20.0, -2.1)
node('theatreC', -20.0, 0.3)
node('rbDoorIn', -21.0, 0.9)
node('rbVeranda', -21.0, 2.3)
node('pathMid', -15.0, 3.8, 0.14)
node('garden', -14.8, -1.6, 0.06)
node('cinema', -21.0, 7.6, 0.06)

const E = [
  ['hallW', 'hallC'],
  ['hallC', 'hallE'],
  ['hallW', 'dirN'],
  ['hallE', 'scrN'],
  ['hallW', 'editC'],
  ['hallE', 'desC'],
  ['hallC', 'boothDoor'],
  ['boothDoor', 'boothIn'],
  ['hallW', 'rbDoorIn'],
  ['editC', 'rbDoorIn'],
  ['rbDoorIn', 'theatreC'],
  ['rbDoorIn', 'rbVeranda'],
  ['rbVeranda', 'pathMid'],
  ['pathMid', 'garden'],
  ['rbVeranda', 'cinema'],
]

export const RB_NAV_NODES = N
const ADJ = {}
for (const id of Object.keys(N)) ADJ[id] = []
for (const [a, b] of E) {
  const d = N[a].distanceTo(N[b])
  ADJ[a].push([b, d])
  ADJ[b].push([a, d])
}

export function findRellyBeePath(from, to) {
  if (!N[from] || !N[to]) return [from]
  if (from === to) return [from]
  const dist = { [from]: 0 }
  const prev = {}
  const open = new Set([from])
  while (open.size) {
    let u = null
    for (const id of open) if (u === null || dist[id] < dist[u]) u = id
    if (u === to) break
    open.delete(u)
    for (const [v, w] of ADJ[u] || []) {
      const alt = dist[u] + w
      if (alt < (dist[v] ?? Infinity)) {
        dist[v] = alt
        prev[v] = u
        open.add(v)
      }
    }
  }
  const out = []
  for (let cur = to; cur; cur = prev[cur]) out.push(cur)
  return out.reverse()
}

export function nearestRellyBeeNode(pos) {
  let best = 'hallC'
  let bestD = Infinity
  for (const [id, p] of Object.entries(N)) {
    const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2
    if (d < bestD) {
      bestD = d
      best = id
    }
  }
  return best
}

// ---------- Functional spots ----------
export const RB_SPOTS = {
  'desk:rex': { pos: new THREE.Vector3(-23.8, FY, -5.22), rotY: Math.PI, action: 'type', seat: 0.45, node: 'dirN' },
  'desk:ivy': { pos: new THREE.Vector3(-22.0, FY, -5.22), rotY: Math.PI, action: 'type', seat: 0.45, node: 'dirN' },
  'desk:luna': { pos: new THREE.Vector3(-18.4, FY, -5.22), rotY: Math.PI, action: 'type', seat: 0.45, node: 'scrN' },
  'desk:kai': { pos: new THREE.Vector3(-23.15, FY, -1.4), rotY: -Math.PI / 2, action: 'type', seat: 0.45, node: 'editC' },
  'desk:pixel': { pos: new THREE.Vector3(-18.35, FY, -0.9), rotY: Math.PI / 2, action: 'type', seat: 0.45, node: 'desC' },
  'desk:buzz': { pos: new THREE.Vector3(-20.0, FY, 0.4), rotY: Math.PI, action: 'type', seat: 0.45, node: 'theatreC' },
  booth: { pos: new THREE.Vector3(-20.0, FY, -2.0), rotY: Math.PI, action: 'stand', seat: 0, node: 'boothIn' },
  theatreA: { pos: new THREE.Vector3(-20.4, FY, 0.25), rotY: Math.PI, action: 'sit', seat: 0.45, node: 'theatreC' },
  theatreB: { pos: new THREE.Vector3(-19.6, FY, 0.25), rotY: Math.PI, action: 'sit', seat: 0.45, node: 'theatreC' },
  garden: { pos: new THREE.Vector3(-14.8, 0.06, -2.2), rotY: -Math.PI / 2, action: 'sit', seat: 0.45, node: 'garden' },
  cinema: { pos: new THREE.Vector3(-21.0, 0.06, 8.2), rotY: 0, action: 'sit', seat: 0.45, node: 'cinema' },
}

// ---------- Camera presets ----------
const v = (x, y, z) => new THREE.Vector3(x, y, z)
export const RB_CAMERA_PRESETS = {
  rellybee: { pos: v(-13.5, 11.5, 11.5), target: v(-21.0, 0.8, -3.0) },
  rb_overview: { pos: v(-13.5, 11.5, 11.5), target: v(-21.0, 0.8, -3.0) },
  rb_research: { pos: v(-19.2, 5.2, -1.5), target: v(-22.9, 1.0, -5.8) },
  rb_editing: { pos: v(-19.5, 4.8, 2.2), target: v(-23.8, 1.0, -1.4) },
  rb_booth: { pos: v(-17.4, 4.6, 0.8), target: v(-20.0, 1.1, -2.0) },
  rb_design: { pos: v(-21.5, 4.8, 2.5), target: v(-17.8, 1.0, -0.9) },
  rb_theatre: { pos: v(-20.0, 4.4, 3.6), target: v(-20.0, 1.0, -0.2) },
  outdoor_cinema: { pos: v(-14.5, 5.8, 14.8), target: v(-21.0, 1.1, 9.2) },
}
