import * as THREE from 'three'
import { FY } from '../officeLayout'

/*
 * RellyBee Creative Studio — layout, waypoint graph and camera presets.
 *
 * The cottage is authored in a LOCAL frame (origin = floor centre, +x / +z on the floor plan) and the
 * whole building group is rotated by RB.rot so its front door (local +z wall) faces WEST, towards the
 * boardwalk that links it with the Vedaverse main office and the pier.
 *   world(x, z) = (RB.cx - lz, RB.cz + lx)      heading_world = heading_local + RB.rot
 * Exterior and interior share this one footprint: the roof, upper walls, floor and furniture are the
 * same meshes, so the dimensions always match.
 */

export const RB = {
  cx: 8.5,
  cz: 16.0,
  rot: -Math.PI / 2,
  w: 9, // local x extent
  d: 7, // local z extent
  wallH: 3.0,
  cut: 1.1, // height of the always-present lower wall (the cutaway line)
  veranda: 1.9, // porch depth beyond the local +z wall
}
export const HX = RB.w / 2
export const HZ = RB.d / 2

/** local floor-plan coordinates → world */
export const lw = (lx, lz) => [RB.cx - lz, RB.cz + lx]
export const lwv = (lx, lz, y = FY) => {
  const [x, z] = lw(lx, lz)
  return new THREE.Vector3(x, y, z)
}
/** world → local */
export const wl = (x, z) => [z - RB.cz, RB.cx - x]
export const headingToWorld = (h) => h + RB.rot

/** Door in the local +z wall (faces west in the world). */
export const DOOR = { x0: -1.1, x1: 0.1 }
export const DOOR_CX = (DOOR.x0 + DOOR.x1) / 2

// ---------------------------------------------------------------- workstations (local)
// chair = where the employee sits; face = local heading (atan2(dx, dz)) while working
export const STUDIO_AGENTS = {
  rb_rex: {
    id: 'rb_rex', name: 'Rex', role: 'Creative Director', color: '#e9a826', zone: 'Creative Director Desk',
    desk: [-3.4, -2.85], chair: [-3.4, -1.85], face: Math.PI,
    blurb: 'Sets the creative direction and approves ideas before any script is written.',
  },
  rb_ivy: {
    id: 'rb_ivy', name: 'Ivy', role: 'Movie Researcher', color: '#3f9e86', zone: 'Research Desk',
    desk: [-1.5, -2.85], chair: [-1.5, -1.85], face: Math.PI,
    blurb: 'Researches films, trends and references, and runs the copyright & licence checks.',
  },
  rb_luna: {
    id: 'rb_luna', name: 'Luna', role: 'Scriptwriter', color: '#8f6cc4', zone: 'Scriptwriting Desk',
    desk: [0.4, -2.85], chair: [0.4, -1.85], face: Math.PI,
    blurb: 'Writes scripts and storyboards; steps into the booth for voiceover takes.',
  },
  rb_kai: {
    id: 'rb_kai', name: 'Kai', role: 'Video Editor', color: '#3d72d6', zone: 'Editing Station',
    desk: [-4.05, 0.3], chair: [-3.05, 0.3], face: -Math.PI / 2,
    blurb: 'Cuts, grades and renders the videos on the triple-monitor editing station.',
  },
  rb_pixel: {
    id: 'rb_pixel', name: 'Pixel', role: 'Visual Designer', color: '#e2587a', zone: 'Visual Design Station',
    desk: [2.3, -2.85], chair: [2.3, -1.85], face: Math.PI,
    blurb: 'Designs thumbnails, titles and graphic assets on the drawing-tablet station.',
  },
  rb_buzz: {
    id: 'rb_buzz', name: 'Buzz', role: 'Channel Manager', color: '#33343a', zone: 'Channel Desk',
    desk: [1.6, 3.1], chair: [1.6, 2.2], face: 0,
    blurb: 'Owns the publishing queue, human approvals and channel analytics.',
  },
}
export const STUDIO_AGENT_IDS = Object.keys(STUDIO_AGENTS)

// ---------------------------------------------------------------- furniture collision boxes (local x0,z0,x1,z1)
// Used to validate the waypoint graph (see validateGraph) so nobody walks through walls or furniture.
export const BLOCKERS = [
  // north desks (+ shelves on the wall behind)
  [-4.1, -3.5, -2.7, -2.3],
  [-2.2, -3.5, -0.8, -2.3],
  [-0.3, -3.5, 1.1, -2.3],
  [1.6, -3.5, 3.0, -2.3],
  [-4.5, -3.5, -4.15, -2.6], // bookshelf by Rex
  [3.5, -3.5, 4.5, -2.6], // plant + shelf in the NE corner
  // editing desk on the west wall
  [-4.5, -0.7, -3.65, 1.3],
  // voiceover booth (walls only; the doorway on its east face is open at z 2.3..3.1)
  [-4.5, 1.95, -2.3, 2.3],
  [-4.5, 3.1, -2.3, 3.5],
  [-4.5, 2.3, -4.35, 3.1],
  // buzz desk on the door wall
  [0.8, 2.7, 2.4, 3.5],
  // theatre: speakers, screen wall zone
  [4.2, -0.9, 4.5, 1.8],
  [4.2, -3.5, 4.5, -2.8],
  [4.2, 2.6, 4.5, 3.5],
  // theatre seat blocks (the two reserved seats at the north end of each row are spots, not blockers)
  [1.65, -0.1, 2.15, 1.8],
  [2.75, -0.1, 3.25, 1.8],
  // plant pots
  [-4.5, -1.6, -4.0, -1.0],
]
// theatre seats are only blocked from z -0.1 southwards: the two northern seats (z=-0.5) are the reserved
// sitting spots for reviews/meetings. They are approached along the z=-1.2 aisle.

// ---------------------------------------------------------------- waypoint graph
const N = {}
const node = (id, lx, lz, indoors = true) => {
  const [x, z] = lw(lx, lz)
  N[id] = new THREE.Vector3(x, indoors ? FY : 0.05, z)
  N[id].userData = { lx, lz, indoors }
}
const nodeW = (id, x, z, y = 0.05) => {
  N[id] = new THREE.Vector3(x, y, z)
  N[id].userData = { indoors: false, world: true }
}

// indoors: main E-W aisle at z = -1.2 and a N-S spine through the door at x = -0.5
node('a0', -3.4, -1.2)
node('a1', -1.5, -1.2)
node('a2', -0.5, -1.2)
node('a3', 0.4, -1.2)
node('a4', 1.4, -1.2)
node('a5', 2.3, -1.2)
node('a6', 3.0, -1.2)
node('s1', -0.5, 0.4)
node('s2', -0.5, 1.6)
node('s3', -0.5, 2.7)
node('doorIn', DOOR_CX, 3.8)
node('doorOut', DOOR_CX, 5.6, false)
node('kaiN', -2.3, 0.3)
node('boothOut', -1.7, 2.7)
node('boothIn', -2.8, 2.7)
node('buzzN', 0.9, 1.7)
node('seatA', 1.9, -1.2)
// outdoors (world coordinates)
nodeW('porch', 3.6, 15.5)
nodeW('trail', -0.6, 15.5)
nodeW('trailN', 3.0, 10.7)
nodeW('gardenE', 13.4, 10.7)
nodeW('plaza', 14.6, 13.0)
nodeW('cineN', 16.6, 13.4)
nodeW('cineS', 16.6, 18.5)
nodeW('beachWalk', 21.0, 11.0)
nodeW('beachEdge', 22.2, 8.6, 0)
nodeW('bench', 2.2, 13.2)

const E = []
const edge = (a, b) => E.push([a, b])
;[['a0', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a3', 'a4'], ['a4', 'a5'], ['a5', 'a6']].forEach(([a, b]) => edge(a, b))
edge('a2', 's1'); edge('s1', 's2'); edge('s2', 's3'); edge('s3', 'doorIn'); edge('doorIn', 'doorOut'); edge('doorOut', 'porch')
edge('s1', 'kaiN')
edge('s2', 'boothOut'); edge('boothOut', 'boothIn')
edge('s2', 'buzzN')
edge('a4', 'seatA')
edge('porch', 'trail')
edge('porch', 'trailN')
edge('trailN', 'gardenE')
edge('gardenE', 'plaza')
edge('plaza', 'cineN')
edge('cineN', 'cineS')
edge('plaza', 'beachWalk')
edge('beachWalk', 'beachEdge')
edge('trail', 'bench')
edge('bench', 'trailN')

export const NAV_NODES = N
const ADJ = {}
for (const id of Object.keys(N)) ADJ[id] = []
for (const [a, b] of E) {
  const d = N[a].distanceTo(N[b])
  ADJ[a].push([b, d])
  ADJ[b].push([a, d])
}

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

// ---------------------------------------------------------------- activity spots
export const SPOTS = {}
const spotL = (id, lx, lz, face, action, seat, nodeId) =>
  (SPOTS[id] = { id, pos: lwv(lx, lz), rotY: headingToWorld(face), action, seat, node: nodeId, local: [lx, lz] })
const spotW = (id, x, z, y, rotY, action, seat, nodeId) =>
  (SPOTS[id] = { id, pos: new THREE.Vector3(x, y, z), rotY, action, seat, node: nodeId })

// desk node per agent (the aisle / spine node closest in front of the chair)
const APPROACH = { rb_rex: 'a0', rb_ivy: 'a1', rb_luna: 'a3', rb_pixel: 'a5', rb_kai: 'kaiN', rb_buzz: 'buzzN' }
for (const a of Object.values(STUDIO_AGENTS)) {
  spotL(`desk:${a.id}`, a.chair[0], a.chair[1], a.face, 'type', 0.5, APPROACH[a.id])
  // stand beside the chair to celebrate (still on the walkable side)
  const stand = {
    rb_rex: [-3.4, -1.45], rb_ivy: [-1.5, -1.45], rb_luna: [0.4, -1.45], rb_pixel: [2.3, -1.45],
    rb_kai: [-2.7, 0.3], rb_buzz: [1.15, 1.75],
  }[a.id]
  spotL(`stand:${a.id}`, stand[0], stand[1], a.face, 'celebrate', 0, APPROACH[a.id])
}
// recording booth: standing at the microphone
spotL('booth', -3.3, 2.7, -Math.PI / 2, 'record', 0, 'boothIn')
// theatre: two reserved seats facing the screen (+x)
spotL('theatre:0', 1.9, -0.5, Math.PI / 2, 'review', 0.46, 'seatA')
spotL('theatre:1', 3.0, -0.5, Math.PI / 2, 'review', 0.46, 'a6')
// "huddle" on the centre rug (standing review / quick meeting)
spotL('huddle:0', -0.9, 0.4, 1.9, 'think', 0, 's1')
spotL('huddle:1', 0.1, 0.4, -1.9, 'think', 0, 's1')
// breaks
spotW('bench:0', 2.2, 13.2, 0.05, Math.PI / 2 + 0.2, 'relax', 0.46, 'bench')
spotW('cinema:0', 17.8, 14.9, 0.05, Math.PI / 2, 'review', 0.4, 'cineN')
spotW('cinema:1', 17.8, 17.1, 0.05, Math.PI / 2, 'review', 0.4, 'cineS')
spotW('beach:0', 22.2, 8.6, 0, 0.3, 'think', 0, 'beachEdge')

export const BREAK_SPOTS = ['bench:0', 'cinema:0', 'cinema:1', 'beach:0']

// ---------------------------------------------------------------- validation (dev / tests)
function segHitsBox(a, b, [x0, z0, x1, z1], pad) {
  // slab test in 2D with padded box
  const bx0 = x0 - pad
  const bz0 = z0 - pad
  const bx1 = x1 + pad
  const bz1 = z1 + pad
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  for (const [p, q, lo, hi] of [[a[0], dx, bx0, bx1], [a[1], dz, bz0, bz1]]) {
    if (Math.abs(q) < 1e-9) {
      if (p < lo || p > hi) return false
    } else {
      let u0 = (lo - p) / q
      let u1 = (hi - p) / q
      if (u0 > u1) [u0, u1] = [u1, u0]
      t0 = Math.max(t0, u0)
      t1 = Math.min(t1, u1)
      if (t0 > t1) return false
    }
  }
  return true
}

/** Returns a list of problems: graph edges / spot approaches crossing furniture or walls. Empty = OK. */
export function validateGraph(pad = 0.18) {
  const problems = []
  const local = (id) => [N[id].userData.lx, N[id].userData.lz]
  const wallBoxes = [
    [-HX - 1, -HZ - 1, HX + 1, -HZ], // north
    [-HX - 1, HZ, HX + 1, HZ + 1], // south (door wall) — door gap handled below
    [-HX - 1, -HZ, -HX, HZ], // west
    [HX, -HZ, HX + 1, HZ], // east
  ]
  const inside = (id) => N[id].userData.indoors
  for (const [a, b] of E) {
    if (!inside(a) || !inside(b)) {
      continue
    }
    const pa = local(a)
    const pb = local(b)
    for (const box of BLOCKERS) if (segHitsBox(pa, pb, box, pad)) problems.push(`edge ${a}-${b} hits furniture ${box}`)
    for (const box of wallBoxes) {
      if (segHitsBox(pa, pb, box, 0)) {
        // the doorway is the only legal crossing of the door wall
        const crossesDoorWall = box === wallBoxes[1] && pa[0] >= DOOR.x0 && pb[0] >= DOOR.x0 && pa[0] <= DOOR.x1 && pb[0] <= DOOR.x1
        if (!crossesDoorWall) problems.push(`edge ${a}-${b} crosses wall ${box}`)
      }
    }
  }
  for (const [id, s] of Object.entries(SPOTS)) {
    if (!s.local) continue
    const from = N[s.node]
    if (!from?.userData?.indoors) continue
    const pa = [from.userData.lx, from.userData.lz]
    for (const box of BLOCKERS) if (segHitsBox(pa, s.local, box, 0.05)) problems.push(`spot ${id} approach hits ${box}`)
  }
  return problems
}

// ---------------------------------------------------------------- outdoor layout (world)
export const CAMPUS = {
  // footprint incl. veranda, used to keep vegetation out
  footprint: { x0: RB.cx - HZ - RB.veranda - 0.2, x1: RB.cx + HZ + 0.4, z0: RB.cz - HX - 0.4, z1: RB.cz + HX + 0.4 },
  cinema: { cx: 14.6, cz: 16.0, screenW: 4.4, screenH: 2.5, seatX: [17.6, 18.9] },
  signpost: [-0.2, 13.9],
}

// ---------------------------------------------------------------- camera presets
const v = (x, y, z) => new THREE.Vector3(x, y, z)
const lp = (lx, y, lz) => {
  const [x, z] = lw(lx, lz)
  return v(x, y, z)
}
export const RB_CAMERAS = {
  exterior: { pos: v(-1.2, 3.6, 21.5), target: v(6.2, 1.9, 15.6), label: 'Studio exterior' },
  overview: { pos: v(15.5, 12.5, 27.5), target: v(8.4, 0.4, 15.6), label: 'Studio overview' },
  research: { pos: lp(-0.6, 3.1, 1.9), target: lp(-2.5, 0.9, -2.7), label: 'Research desk' },
  editing: { pos: lp(-0.4, 2.9, 0.4), target: lp(-4.0, 1.0, 0.3), label: 'Editing station' },
  booth: { pos: lp(-0.5, 2.9, 1.0), target: lp(-3.6, 1.1, 2.7), label: 'Recording booth' },
  design: { pos: lp(1.9, 2.9, 0.5), target: lp(2.3, 1.0, -2.9), label: 'Design station' },
  theatre: { pos: lp(0.2, 2.5, 1.3), target: lp(4.2, 1.5, 0.4), label: 'Screening theatre' },
  cinema: { pos: v(21.8, 3.4, 20.5), target: v(14.6, 1.5, 16.0), label: 'Outdoor cinema' },
  beach: { pos: v(15.5, 5.2, 14.5), target: v(21.8, 0.4, 6.4), label: 'Beach & relaxation' },
}
export const RB_INTERIOR_PRESETS = ['overview', 'research', 'editing', 'booth', 'design', 'theatre']
