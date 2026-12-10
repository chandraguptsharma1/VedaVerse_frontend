import * as THREE from 'three'

/*
 * Office layout (world units ≈ metres). +x right, +z towards the camera/front, y up.
 * Building footprint x[-13, 9] × z[-9, 6], floor at FY. Outdoor deck to the right (x 9..15),
 * sand + campfire + hammock + beach chairs beyond.
 */
export const FY = 0.2
export const B = { x0: -13, x1: 9, z0: -9, z1: 6, wallH: 3.4 }

export const DESK_X = [-5.0, -1.6, 1.8]
export const ROW_A_Z = -2.2
export const ROW_B_Z = 1.3
export const CHAIR_OFFSET = 0.78

/** Workstation per agent (identity order preserved). */
export const WORKSTATIONS = {
  pain_point_hunter: { x: DESK_X[0], z: ROW_A_Z },
  marketplace_map: { x: DESK_X[1], z: ROW_A_Z },
  product_spec_agent: { x: DESK_X[2], z: ROW_A_Z },
  gig_market_radar: { x: DESK_X[0], z: ROW_B_Z },
  revenue_monitor: { x: DESK_X[1], z: ROW_B_Z },
  manager_agent: { x: DESK_X[2], z: ROW_B_Z },
}

export const ZONES = {
  founder: { x0: -13, x1: -7.5, z0: -9, z1: -4.5, door: [-9.6, -8.4] },
  meeting: { x0: 3.5, x1: 9, z0: -9, z1: -4, door: [4.6, 5.8], table: [6.3, -6.4] },
  lounge: { x0: -13, x1: -7.5, z0: -3.5, z1: 6 },
  coffee: { x0: 3.5, x1: 9, z0: -3.5, z1: 3 },
  media: { x0: -17.6, x1: -13.0, z0: -7.6, z1: -1.4 },
  campfire: [19, 1.5],
  hammock: [new THREE.Vector3(17.2, 0, -5.4), new THREE.Vector3(20.8, 0, -4.0)],
}

export const FRONT_DOOR = [-2.8, -0.8]
export const RIGHT_DOOR = [3.4, 5.4]

// ---------- Waypoint graph ----------
const N = {}
const node = (id, x, z, y = FY) => (N[id] = new THREE.Vector3(x, y, z))
const AISLES = [-6.6, -3.3, 0.1, 3.0]
const corridor = (prefix, z, xs) => xs.forEach((x, i) => node(`${prefix}${i}`, x, z))
// main corridors (with stops in front of each desk column)
const HALL_X = [-6.6, -5.0, -3.3, -1.6, 0.1, 1.8, 3.0]
corridor('H', 3.2, HALL_X) // in front of row B
corridor('M', -0.1, HALL_X) // between rows
corridor('K', -3.9, [-6.6, -3.3, 0.1, 3.0]) // behind row A
node('frontIn', -1.8, 4.6)
node('frontOut', -1.8, 7.0)
node('loungeIn', -10.3, 3.4)
node('sofaFront', -10.15, 1.3)
node('founderDoor', -9.0, -4.0)
node('founderIn', -9.0, -5.4)
node('meetDoor', 5.2, -3.6)
node('meetIn', 5.2, -4.8)
const [tx, tz] = ZONES.meeting.table
// 8 ring waypoints around the round table (outside the chairs)
const RING_R = 2.05
for (let i = 0; i < 8; i++) node(`R${i}`, tx + Math.cos((i * Math.PI) / 4) * RING_R, tz + Math.sin((i * Math.PI) / 4) * RING_R)
const ringFor = (angle) => `R${(((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8)}`
node('coffee', 6.3, -0.4)
node('rightIn', 7.8, 4.4)
node('rightDoor', 9.0, 4.4)
node('deck', 11.5, 4.4)
node('deckMid', 12.2, 1.0)
node('deckEdge', 14.7, 1.0)
node('sand', 16.3, 1.0, 0)
node('fireW', 16.6, 1.5, 0)
node('fireN', 19.0, -1.0, 0)
node('fireS', 19.0, 4.0, 0)
node('hammock', 18.8, -3.1, 0)
node('beach', 20.8, 5.2, 0)

const E = []
const edge = (a, b) => E.push([a, b])
for (const p of ['H', 'M']) for (let i = 0; i < HALL_X.length - 1; i++) edge(`${p}${i}`, `${p}${i + 1}`)
for (let i = 0; i < 3; i++) edge(`K${i}`, `K${i + 1}`)
// vertical aisles: hall ↔ mid ↔ back
;[[0, 0], [2, 1], [4, 2], [6, 3]].forEach(([hi, ki]) => {
  edge(`H${hi}`, `M${hi}`)
  edge(`M${hi}`, `K${ki}`)
})
edge('frontIn', 'H2')
edge('frontIn', 'H4')
edge('frontIn', 'frontOut')
edge('loungeIn', 'H0')
edge('loungeIn', 'sofaFront')
edge('founderDoor', 'K0')
edge('founderDoor', 'founderIn')
edge('meetDoor', 'K3')
edge('meetDoor', 'meetIn')
edge('meetIn', 'R2')
edge('meetIn', 'R3')
for (let i = 0; i < 8; i++) edge(`R${i}`, `R${(i + 1) % 8}`)
edge('coffee', 'M6')
edge('coffee', 'rightIn')
edge('rightIn', 'H6')
edge('rightIn', 'rightDoor')
edge('rightDoor', 'deck')
edge('deck', 'deckMid')
edge('deckMid', 'deckEdge')
edge('deckEdge', 'sand')
edge('sand', 'fireW')
edge('fireW', 'fireN')
edge('fireW', 'fireS')
edge('fireN', 'hammock')
edge('fireS', 'beach')

export const NAV_NODES = N
const ADJ = {}
for (const id of Object.keys(N)) ADJ[id] = []
for (const [a, b] of E) {
  const d = N[a].distanceTo(N[b])
  ADJ[a].push([b, d])
  ADJ[b].push([a, d])
}

/** Dijkstra over the waypoint graph; returns node ids from `from` to `to` inclusive. */
export function findPath(from, to) {
  if (from === to) return [from]
  const dist = { [from]: 0 }
  const prev = {}
  const open = new Set([from])
  while (open.size) {
    let u = null
    for (const n of open) if (u === null || dist[n] < dist[u]) u = n
    open.delete(u)
    if (u === to) break
    for (const [v, w] of ADJ[u]) {
      const nd = dist[u] + w
      if (dist[v] === undefined || nd < dist[v]) {
        dist[v] = nd
        prev[v] = u
        open.add(v)
      }
    }
  }
  if (dist[to] === undefined) return [from]
  const path = [to]
  while (path[0] !== from) path.unshift(prev[path[0]])
  return path
}

export function nearestNode(pos) {
  let best = null
  let bd = Infinity
  for (const [id, p] of Object.entries(N)) {
    const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2
    if (d < bd) {
      bd = d
      best = id
    }
  }
  return best
}

// ---------- Activity spots ----------
// { pos, rotY (facing), action, seat (hip height above pos.y), node (approach waypoint) }
export const SPOTS = {}
const spot = (id, x, y, z, rotY, action, seat, nodeId) =>
  (SPOTS[id] = { id, pos: new THREE.Vector3(x, y, z), rotY, action, seat, node: nodeId })

Object.entries(WORKSTATIONS).forEach(([agentId, w]) => {
  const col = DESK_X.indexOf(w.x)
  const rowA = w.z === ROW_A_Z
  const approach = `${rowA ? 'M' : 'H'}${[1, 3, 5][col]}`
  spot(`desk:${agentId}`, w.x, FY, w.z + CHAIR_OFFSET, Math.PI, 'type', 0.5, approach)
  spot(`deskStand:${agentId}`, w.x, FY, w.z + CHAIR_OFFSET + 0.55, Math.PI, 'celebrate', 0, approach)
})

// meeting chairs around the round table, facing its centre
export const MEETING_CHAIRS = []
for (let k = 0; k < 6; k++) {
  const a = Math.PI / 2 + (k * Math.PI) / 3
  const x = tx + Math.cos(a) * 1.5
  const z = tz + Math.sin(a) * 1.5
  const rot = Math.atan2(tx - x, tz - z)
  spot(`meeting:${k}`, x, FY, z, rot, 'meeting', 0.5, ringFor(a))
  MEETING_CHAIRS.push({ x, z, rot })
}

// coffee corner
spot('coffee:counter', 7.7, FY, -1.9, Math.PI / 2, 'coffee', 0, 'coffee')
spot('coffee:tableA', 5.0, FY, 1.2, Math.PI / 2, 'coffee_sit', 0.5, 'coffee')
spot('coffee:tableB', 6.2, FY, 1.2, -Math.PI / 2, 'coffee_sit', 0.5, 'coffee')
// gaming lounge sofa (faces the TV on the left wall)
spot('lounge:sofaA', -9.3, FY, 0.75, -Math.PI / 2, 'gaming', 0.46, 'sofaFront')
spot('lounge:sofaB', -9.3, FY, 1.85, -Math.PI / 2, 'relax', 0.46, 'sofaFront')

// outdoor relaxation (off-duty)
const [fx, fz] = ZONES.campfire
const fireNodes = ['fireS', 'fireW', 'fireN']
;[Math.PI * 0.35, Math.PI * 0.95, Math.PI * 1.5].forEach((a, i) => {
  const x = fx + Math.cos(a) * 1.75
  const z = fz + Math.sin(a) * 1.75
  spot(`fire:${i}`, x, 0, z, Math.atan2(fx - x, fz - z), 'campfire', 0.48, fireNodes[i])
})
spot('beach:a', 21.4, 0, 6.3, 0.5, 'recline', 0.42, 'beach')
spot('beach:b', 23.0, 0, 5.6, 0.3, 'recline', 0.42, 'beach')
// hammock spot gets its exact position from the built geometry (see buildOffice)
spot('hammock', 19, 0.9, -4.7, 0, 'rest', 0, 'hammock')

export const BREAK_SPOTS = {
  coffee: ['coffee:counter', 'coffee:tableA', 'coffee:tableB'],
  lounge: ['lounge:sofaA', 'lounge:sofaB'],
}
export const OFF_DUTY_SPOTS = ['fire:0', 'hammock', 'fire:1', 'beach:a', 'fire:2', 'beach:b']

// ---------- Camera presets ----------
const v = (x, y, z) => new THREE.Vector3(x, y, z)
export const CAMERA_PRESETS = {
  overview: { pos: v(14, 21, 25), target: v(-1.5, 0, -1.2) },
  reset: { pos: v(14, 21, 25), target: v(-1.5, 0, -1.2) },
  workstations: { pos: v(3.5, 8.5, 9.5), target: v(-1.6, 0.8, -0.4) },
  meeting: { pos: v(6.0, 8.6, 0.2), target: v(6.3, 0.6, -6.6) },
  lounge: { pos: v(-2.5, 7, 8.5), target: v(-10.3, 0.9, 1.0) },
  founder: { pos: v(-4.8, 6.0, -0.6), target: v(-10.3, 0.9, -6.8) },
  coffee: { pos: v(13, 6.5, 6), target: v(6.5, 1, -0.6) },
  coding: { pos: v(31.5, 8.8, 22.5), target: v(25.5, 0.9, 13.0) },
  media: { pos: v(-10.5, 6.8, 3.8), target: v(-15.3, 0.9, -4.5) },
  campfire: { pos: v(18.4, 8.5, 10.2), target: v(19.4, 0.4, -0.5) },
}

export function deskCamera(agentId) {
  const w = WORKSTATIONS[agentId]
  if (!w) return CAMERA_PRESETS.workstations
  return { pos: v(w.x + 1.7, 2.7, w.z + 2.9), target: v(w.x, 0.95, w.z + 0.2) }
}
