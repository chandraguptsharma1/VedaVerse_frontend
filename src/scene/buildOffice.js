import * as THREE from 'three'
import {
  Batcher,
  ROCK_GEO,
  canvasScreen,
  createCampfire,
  createHammock,
  createPalms,
  createSea,
  frondGeometry,
  lantern,
  m4,
  materials,
  pottedPalm,
  rand,
  range,
  resetRand,
  roundBox,
  worldBox,
} from './kit'
import { boardTexture, sandTexture, vedaverseSign } from './textures'
import { B, FRONT_DOOR, FY, MEETING_CHAIRS, RIGHT_DOOR, SPOTS, ZONES } from './officeLayout'
import {
  drawArcade,
  drawCafeMenu,
  drawDashboard,
  drawPainting,
  drawPresentation,
  drawRug,
  drawTv,
  drawWhiteboard,
} from './officeScreens'

/*
 * Procedural tropical wooden studio with an open-roof cutaway: workspace, founder cabin, meeting room,
 * gaming lounge, coffee corner, outdoor deck, campfire, hammock and beach seating on a sand island.
 */

// Island ground: flat sand ellipse around (5, 0) sloping into the sea.
// The south shore was pushed ~4 m outward (centre z 0→2, radius z 23→25) to make room for RellyBee Creative Studio.
export const ISLAND_C = [6, 4]
export const ISLAND_R = [38, 30]
const islandE = (x, z) => Math.hypot((x - ISLAND_C[0]) / ISLAND_R[0], (z - ISLAND_C[1]) / ISLAND_R[1])
const PROFILE = [[0, 0], [0.88, 0], [0.97, -0.28], [1.04, -0.55], [1.16, -1.4], [1.34, -2.2]]
export function officeGroundY(x, z) {
  const e = islandE(x, z)
  for (let i = 1; i < PROFILE.length; i++) {
    if (e <= PROFILE[i][0]) {
      const [e0, y0] = PROFILE[i - 1]
      const [e1, y1] = PROFILE[i]
      return y0 + ((e - e0) / (e1 - e0)) * (y1 - y0)
    }
  }
  return PROFILE[PROFILE.length - 1][1]
}

export function buildOffice() {
  resetRand(11)
  const M = materials()
  const root = new THREE.Group()
  const batch = new Batcher()
  const own = [] // disposables created for this build only
  const ferns = []
  const T = (geo) => (own.push(geo), geo)

  const add = (geo, mat, x = 0, y = 0, z = 0, parent = root, shadow = true) => {
    const o = new THREE.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const box = (w, h, d, mat, x, y, z, unit = 1, parent = root) => add(T(worldBox(w, h, d, unit)), mat, x, y, z, parent)
  const rbox = (w, h, d, mat, x, y, z, r = 0.04, parent = root) => add(T(roundBox(w, h, d, r)), mat, x, y, z, parent)
  /** Axis-aligned wall slab between (x0,z0)-(x1,z1) from height y0 to y1 (relative to floor). */
  const slab = (x0, z0, x1, z1, y0, y1, mat = M.wall, t = 0.22) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0)
    return box(alongX ? len : t, y1 - y0, alongX ? t : len, mat, (x0 + x1) / 2, FY + (y0 + y1) / 2, (z0 + z1) / 2)
  }
  const glowMeshes = []
  const screens = {}
  const tex = (name, w, h, draw) => {
    const s = canvasScreen(w, h, draw)
    own.push(s.texture)
    screens[name] = s
    return s.texture
  }
  const plane = (w, h, map, x, y, z, ry = 0, opts = {}) => {
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.6, ...opts })
    own.push(mat)
    const m = add(T(new THREE.PlaneGeometry(w, h)), mat, x, y, z, root, false)
    m.rotation.y = ry
    return m
  }
  const screenMat = (map) => {
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false })
    own.push(m)
    return m
  }

  // ======================= GROUND & SEA =======================
  {
    const sTex = sandTexture()
    sTex.repeat.set(1, 1)
    own.push(sTex)
    const sandMat = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.95 })
    own.push(sandMat)
    const K = 28
    const J = 96
    const pos = []
    const uv = []
    for (let k = 0; k <= K; k++) {
      const e = 1.3 * (k / K)
      for (let j = 0; j <= J; j++) {
        const a = (j / J) * Math.PI * 2
        const x = ISLAND_C[0] + Math.cos(a) * ISLAND_R[0] * e
        const z = ISLAND_C[1] + Math.sin(a) * ISLAND_R[1] * e
        pos.push(x, officeGroundY(x, z), z)
        uv.push(x / 5, z / 5)
      }
    }
    const idx = []
    for (let k = 0; k < K; k++)
      for (let j = 0; j < J; j++) {
        const a = k * (J + 1) + j
        const b = a + J + 1
        idx.push(a, a + 1, b, a + 1, b + 1, b)
      }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(T(g), sandMat, 0, 0, 0, root, false)
  }
  const sea = createSea(root, (x, z) => (islandE(x, z) - 1) * 26, { inner: 12, outer: 160, shallowEdge: 3, deepEdge: 10 })
  sea.mesh.position.y = -0.24
  own.push(sea.geometry, sea.material)

  // ======================= PLATFORM, FLOOR, DECKS =======================
  const W = B.x1 - B.x0
  const D = B.z1 - B.z0
  const cx = (B.x0 + B.x1) / 2
  const cz = (B.z0 + B.z1) / 2
  box(W + 0.6, 0.5, D + 0.6, M.stone, cx, FY - 0.31, cz, 1.2)
  box(W, 0.08, D, M.floor, cx, FY - 0.04, cz, 1.4)
  // front deck strip and right deck (same height as the floor)
  box(B.x1 + 6.3 - (B.x0 - 0.3), 0.12, 1.6, M.deck, (B.x0 - 0.3 + B.x1 + 6.3) / 2, FY - 0.06, B.z1 + 1.0)
  box(6.0, 0.12, B.z1 + 0.2 + 4.2, M.deck, B.x1 + 3.3, FY - 0.06, (B.z1 + 0.2 - 4.2) / 2)
  // deck supports
  for (let x = B.x0; x <= B.x1 + 6; x += 2.4) batch.add('pile', () => T(new THREE.CylinderGeometry(0.1, 0.12, 1, 7)), M.darkWood, m4(x, -0.3, B.z1 + 1.7, 0, 0, 0, 1, 1.2, 1))
  for (let z = -4.1; z <= B.z1 + 1.7; z += 2.4) batch.add('pile', () => T(new THREE.CylinderGeometry(0.1, 0.12, 1, 7)), M.darkWood, m4(B.x1 + 6.2, -0.3, z, 0, 0, 0, 1, 1.2, 1))
  // steps: front (centre door) and right deck edge (towards the campfire)
  for (let i = 0; i < 2; i++) {
    box(2.4, FY - i * 0.1, 0.4, M.deck, (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2, (FY - i * 0.1) / 2 - 0.02, B.z1 + 1.95 + i * 0.4)
    box(0.4, FY - i * 0.1, 2.2, M.deck, B.x1 + 6.5 + i * 0.4, (FY - i * 0.1) / 2 - 0.02, 1.0)
  }
  // deck railing with lantern posts
  const railPosts = []
  const railRun = (x0, z0, x1, z1, gaps = []) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.round(len / 1.5))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = x0 + (x1 - x0) * t
      const z = z0 + (z1 - z0) * t
      if (gaps.some(([a, b]) => (Math.abs(x1 - x0) > 0.1 ? x : z) > a && (Math.abs(x1 - x0) > 0.1 ? x : z) < b)) continue
      batch.add('railPost', () => T(new THREE.BoxGeometry(0.12, 1, 0.12)), M.darkWood, m4(x, FY + 0.5, z))
      railPosts.push([x, z])
    }
    // top rail as segments skipping gaps
    const alongX = Math.abs(x1 - x0) > 0.1
    let start = alongX ? x0 : z0
    const end = alongX ? x1 : z1
    const segs = []
    for (const [a, b] of gaps) {
      segs.push([start, a])
      start = b
    }
    segs.push([start, end])
    for (const [a, b] of segs) {
      if (b - a < 0.2) continue
      const mid = (a + b) / 2
      box(alongX ? b - a : 0.1, 0.08, alongX ? 0.1 : b - a, M.darkWood, alongX ? mid : x0, FY + 0.98, alongX ? z0 : mid)
    }
  }
  railRun(B.x0 - 0.3, B.z1 + 1.75, B.x1 + 6.2, B.z1 + 1.75, [[FRONT_DOOR[0] - 0.2, FRONT_DOOR[1] + 0.2]])
  railRun(B.x1 + 6.2, -4.1, B.x1 + 6.2, B.z1 + 1.75, [[-0.2, 2.2]])
  railRun(B.x1 + 0.2, -4.1, B.x1 + 6.2, -4.1)
  railPosts.forEach(([x, z], i) => {
    if (i % 2 === 0) lantern(root, x, FY + 1.25, z, 0.7)
  })

  // ======================= WALLS (cutaway) =======================
  const SILL = 0.85
  const HEAD = 2.45
  const H = B.wallH
  const CUT = 1.1
  const windowWall = (axis, fixed, from, to, windows) => {
    // axis 'x': wall runs along x at z = fixed; 'z': runs along z at x = fixed
    const seg = (a, b, y0, y1) => (axis === 'x' ? slab(a, fixed, b, fixed, y0, y1) : slab(fixed, a, fixed, b, y0, y1))
    seg(from, to, 0, SILL)
    seg(from, to, HEAD, H)
    let cur = from
    for (const [a, b] of windows) {
      seg(cur, a, SILL, HEAD)
      cur = b
      const mid = (a + b) / 2
      const w = b - a
      const gx = axis === 'x' ? mid : fixed
      const gz = axis === 'x' ? fixed : mid
      const glass = box(axis === 'x' ? w : 0.04, HEAD - SILL, axis === 'x' ? 0.04 : w, M.glass, gx, FY + (SILL + HEAD) / 2, gz)
      glass.castShadow = false
      glowMeshes.push(glass)
      // frame + mullions
      for (const [fw, fh, fy] of [[w, 0.08, SILL], [w, 0.08, HEAD], [w, 0.06, (SILL + HEAD) / 2]])
        box(axis === 'x' ? fw : 0.28, fh, axis === 'x' ? 0.28 : fw, M.trim, gx, FY + fy, gz)
      box(axis === 'x' ? 0.08 : 0.28, HEAD - SILL, axis === 'x' ? 0.28 : 0.08, M.trim, gx, FY + (SILL + HEAD) / 2, gz)
      // window sill plants
      batch.add('sillPot', () => T(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 8)), M.terracotta, m4(gx + (axis === 'x' ? w * 0.3 : 0.2), FY + SILL + 0.11, gz + (axis === 'x' ? 0.2 : w * 0.3)))
    }
    seg(cur, to, SILL, HEAD)
  }
  windowWall('x', B.z0, B.x0, B.x1, [[-5.8, -3.4], [-0.8, 1.6]])
  windowWall('z', B.x0, B.z0, B.z1, [[-6.4, -4.8], [-2.4, -0.8], [3.7, 5.2]])
  // right wall: full height around the meeting room, cut elsewhere, open door to the deck
  windowWall('z', B.x1, B.z0, ZONES.meeting.z1, [[-7.4, -5.8]])
  slab(B.x1, ZONES.meeting.z1, B.x1, RIGHT_DOOR[0], 0, CUT)
  slab(B.x1, RIGHT_DOOR[1], B.x1, B.z1, 0, CUT)
  // front wall (cut) with central door
  slab(B.x0, B.z1, FRONT_DOOR[0], B.z1, 0, CUT)
  slab(FRONT_DOOR[1], B.z1, B.x1, B.z1, 0, CUT)
  // light "section cut" caps on cut walls
  for (const [x0, z0, x1, z1] of [
    [B.x0, B.z1, FRONT_DOOR[0], B.z1],
    [FRONT_DOOR[1], B.z1, B.x1, B.z1],
    [B.x1, ZONES.meeting.z1, B.x1, RIGHT_DOOR[0]],
    [B.x1, RIGHT_DOOR[1], B.x1, B.z1],
  ]) {
    const alongX = Math.abs(x1 - x0) > 0.1
    const len = alongX ? x1 - x0 : z1 - z0
    box(alongX ? len : 0.26, 0.05, alongX ? 0.26 : len, M.cutCap, (x0 + x1) / 2, FY + CUT + 0.025, (z0 + z1) / 2)
  }
  // wall-top caps where the open roof was cut
  box(W + 0.3, 0.06, 0.3, M.cutCap, cx, FY + H + 0.03, B.z0)
  box(0.3, 0.06, D + 0.3, M.cutCap, B.x0, FY + H + 0.03, cz)

  // Door frames with open wooden doors
  const doorLeaf = (hx, hz, dirAngle) => {
    const g = new THREE.Group()
    g.position.set(hx, FY, hz)
    g.rotation.y = dirAngle
    root.add(g)
    box(0.95, 2.3, 0.06, M.honey, 0.5, 1.15, 0, 1, g)
    for (const y of [0.5, 1.2, 1.9]) box(0.85, 0.05, 0.08, M.darkWood, 0.5, y, 0, 1, g)
    add(T(new THREE.SphereGeometry(0.04, 8, 6)), M.brass, 0.85, 1.05, 0.06, g)
  }
  const doorFrame = (alongX, a, b, fixed, swing) => {
    for (const v of [a, b]) box(0.2, 2.5, 0.26, M.darkWood, alongX ? v : fixed, FY + 1.25, alongX ? fixed : v)
    box(alongX ? b - a + 0.2 : 0.26, 0.22, alongX ? 0.26 : b - a + 0.2, M.darkWood, alongX ? (a + b) / 2 : fixed, FY + 2.6, alongX ? fixed : (a + b) / 2)
    if (alongX) {
      doorLeaf(a, fixed, -Math.PI / 2 - 0.25 + swing)
      doorLeaf(b, fixed, Math.PI / 2 + 0.25 + Math.PI - swing)
    } else {
      doorLeaf(fixed, a, -0.25)
      doorLeaf(fixed, b, Math.PI + 0.25)
    }
  }
  doorFrame(true, FRONT_DOOR[0], FRONT_DOOR[1], B.z1, 0)
  doorFrame(false, RIGHT_DOOR[0], RIGHT_DOOR[1], B.x1, 0)
  // little Vedaverse board over the front door
  const signTex = vedaverseSign()
  own.push(signTex)
  const smallSign = plane(1.7, 0.5, signTex, (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2, FY + 3.0, B.z1 + 0.14)
  box(1.8, 0.58, 0.06, M.darkWood, (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2, FY + 3.0, B.z1 + 0.1)
  for (const s of [-0.6, 0.6]) box(0.04, 0.4, 0.04, M.metal, (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2 + s, FY + 2.75, B.z1 + 0.1)


  // ======================= EXTERIOR SHELL (roof + upper walls + porch) =======================
  // The same building seen from the island landing. setShell(k) lifts the roof and lowers the
  // upper walls (k: 1 = closed house, 0 = open-roof cutaway office).
  const shell = new THREE.Group()
  const roofGroup = new THREE.Group()
  const upperWalls = new THREE.Group()
  shell.add(roofGroup, upperWalls)
  root.add(shell)
  const ub = (w, h, d, mat, x, y, z) => box(w, h, d, mat, x, y, z, 1, upperWalls)
  const rb = (w, h, d, mat, x, y, z) => box(w, h, d, mat, x, y, z, 0.9, roofGroup)
  const upperWall = (alongX, fixed, from, to, openings) => {
    const seg = (a, b, y0, y1) => {
      if (b - a < 0.05) return
      const mid = (a + b) / 2
      ub(alongX ? b - a : 0.22, y1 - y0, alongX ? 0.22 : b - a, M.wall, alongX ? mid : fixed, FY + (y0 + y1) / 2, alongX ? fixed : mid)
    }
    seg(from, to, HEAD, H)
    let cur = from
    for (const [a, b, kind] of [...openings].sort((p, q) => p[0] - q[0])) {
      seg(cur, a, CUT, HEAD)
      cur = b
      const mid = (a + b) / 2
      const w = b - a
      const gx = alongX ? mid : fixed
      const gz = alongX ? fixed : mid
      if (kind === 'door') {
        seg(a, b, 2.72, HEAD)
        continue
      }
      const glass = ub(alongX ? w : 0.04, HEAD - CUT, alongX ? 0.04 : w, M.glass, gx, FY + (CUT + HEAD) / 2, gz)
      glass.castShadow = false
      glowMeshes.push(glass)
      ub(alongX ? w + 0.1 : 0.28, 0.08, alongX ? 0.28 : w + 0.1, M.trim, gx, FY + HEAD, gz)
      ub(alongX ? w + 0.1 : 0.28, 0.08, alongX ? 0.28 : w + 0.1, M.trim, gx, FY + CUT, gz)
      ub(alongX ? 0.08 : 0.28, HEAD - CUT, alongX ? 0.28 : 0.08, M.trim, gx, FY + (CUT + HEAD) / 2, gz)
    }
    seg(cur, to, CUT, HEAD)
  }
  upperWall(true, B.z1, B.x0, B.x1, [
    [-11.6, -9.4], [-8.2, -6.0], [-4.6, -3.4], [FRONT_DOOR[0], FRONT_DOOR[1], 'door'], [0.2, 1.6], [3.4, 5.6], [6.6, 8.4],
  ])
  upperWall(false, B.x1, ZONES.meeting.z1, B.z1, [[-3.2, -1.2], [0.3, 2.4], [RIGHT_DOOR[0], RIGHT_DOOR[1], 'door']])

  // main gable roof, ridge along x (same footprint as the office below)
  const TOPY = FY + H
  const EAVE = 0.7
  const PITCH = 0.5
  const RISE = (D / 2) * Math.tan(PITCH)
  const RIDGE = TOPY + RISE
  const halfD = D / 2 + EAVE
  const roofSlabW = halfD / Math.cos(PITCH)
  for (const sgn of [-1, 1]) {
    const r = rb(W + 2 * EAVE, 0.2, roofSlabW, M.roof, cx, RIDGE - (halfD / 2) * Math.tan(PITCH) + 0.1, cz + (sgn * halfD) / 2)
    r.rotation.x = sgn * PITCH
    // fascia boards along the eaves
    const f = rb(W + 2 * EAVE, 0.26, 0.1, M.trim, cx, RIDGE - halfD * Math.tan(PITCH) + 0.05, cz + sgn * (halfD + 0.02))
    f.rotation.x = sgn * PITCH
  }
  const ridgeCap = add(T(new THREE.CylinderGeometry(0.18, 0.18, W + 2 * EAVE + 0.1, 10)), M.terracotta, cx, RIDGE + 0.2, cz, roofGroup)
  ridgeCap.rotation.z = Math.PI / 2
  const gableMat = new THREE.MeshStandardMaterial({ map: M.wall.map, roughness: 0.85, side: THREE.DoubleSide })
  own.push(gableMat)
  const gableGeo = (half, base, top) => {
    const sh = new THREE.Shape()
    sh.moveTo(-half, base)
    sh.lineTo(half, base)
    sh.lineTo(0, top)
    sh.closePath()
    return T(new THREE.ShapeGeometry(sh))
  }
  const mainGable = gableGeo(D / 2 + 0.12, TOPY, RIDGE)
  for (const x of [B.x0, B.x1]) add(mainGable, gableMat, x, 0, cz, roofGroup).rotation.y = Math.PI / 2

  // front porch: cross gable over the entrance carrying the big Vedaverse board (like the reference house)
  const PX = (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2
  const PHW = 3.3
  const PZ1 = B.z1 + 1.85
  const PPITCH = 0.62
  const PRIDGE = TOPY + PHW * Math.tan(PPITCH)
  const pLen = PZ1 + 0.4 - cz
  const pSlab = (PHW + 0.55) / Math.cos(PPITCH)
  for (const sgn of [-1, 1]) {
    const off = (PHW + 0.55) / 2
    const r = rb(pSlab, 0.2, pLen, M.roof, PX + sgn * off, PRIDGE - off * Math.tan(PPITCH) + 0.12, cz + pLen / 2)
    r.rotation.z = -sgn * PPITCH
    const bb = rb(pSlab, 0.28, 0.1, M.trim, PX + sgn * off, PRIDGE - off * Math.tan(PPITCH) + 0.02, PZ1 + 0.42)
    bb.rotation.z = -sgn * PPITCH
  }
  add(gableGeo(PHW + 0.1, TOPY, PRIDGE), gableMat, PX, 0, PZ1 + 0.3, roofGroup)
  const pRidge = add(T(new THREE.CylinderGeometry(0.16, 0.16, pLen + 0.1, 10)), M.terracotta, PX, PRIDGE + 0.18, cz + pLen / 2, roofGroup)
  pRidge.rotation.x = Math.PI / 2
  rb(4.6, 1.34, 0.14, M.trim, PX, TOPY + 0.95, PZ1 + 0.42)
  const bigSignMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.6 })
  own.push(bigSignMat)
  add(T(new THREE.PlaneGeometry(4.4, 1.18)), bigSignMat, PX, TOPY + 0.95, PZ1 + 0.5, roofGroup, false)
  screens.bigSignMat = bigSignMat
  for (const sgn of [-1, 1]) {
    rb(0.05, 0.05, 0.4, M.metal, PX + sgn * 1.3, TOPY + 1.75, PZ1 + 0.6)
    add(T(new THREE.ConeGeometry(0.12, 0.16, 10, 1, true)), M.metal, PX + sgn * 1.3, TOPY + 1.7, PZ1 + 0.8, roofGroup)
    add(T(new THREE.SphereGeometry(0.07, 8, 6)), M.glow, PX + sgn * 1.3, TOPY + 1.64, PZ1 + 0.8, roofGroup, false)
  }
  // porch posts + beam, with flowering vines
  for (const sgn of [-1, 1]) ub(0.24, H - 0.15, 0.24, M.darkWood, PX + sgn * PHW, FY + (H - 0.15) / 2, PZ1 - 0.1)
  ub(2 * PHW + 0.3, 0.26, 0.24, M.darkWood, PX, TOPY - 0.2, PZ1 - 0.1)
  // vines live in the shell so they disappear with the porch in the cutaway view
  const vineBatch = new Batcher()
  {
    const batch = vineBatch
    const leafGeo = () => T(new THREE.IcosahedronGeometry(0.16, 0))
    const flowerGeo = () => T(new THREE.SphereGeometry(0.06, 6, 4))
    const cols = [new THREE.Color('#e64a6a'), new THREE.Color('#f7a541'), new THREE.Color('#ffffff')]
    for (let i = 0; i < 26; i++) {
      const x = PX - PHW + (i / 25) * 2 * PHW
      const y = TOPY - 0.15 + Math.sin(i * 1.7) * 0.12
      batch.add('vineLeaf', leafGeo, M.leaf, m4(x, y, PZ1 + 0.05, rand() * 3, rand() * 3, 0, range(0.8, 1.3)), new THREE.Color().setHSL(0.3, 0.55, range(0.25, 0.38)))
      if (i % 2 === 0) batch.add('vineFlower', flowerGeo, M.flower, m4(x + 0.05, y - 0.08, PZ1 + 0.18), cols[i % 3])
    }
    for (const sgn of [-1, 1])
      for (let k = 0; k < 9; k++)
        batch.add('vineLeaf', leafGeo, M.leaf, m4(PX + sgn * PHW + range(-0.12, 0.12), TOPY - 0.4 - k * 0.32, PZ1 + 0.05, rand() * 3, rand() * 3, 0, range(0.7, 1.1)), new THREE.Color().setHSL(0.3, 0.55, range(0.25, 0.38)))
  }
  vineBatch.build(upperWalls)

  // Exposed structural beams (roof removed for the cutaway view)
  const BEAM_Y = FY + H - 0.12
  const BEAM_X = [-7.5, -4.2, 0.6, 3.5]
  for (const x of BEAM_X) {
    box(0.22, 0.3, D, M.darkWood, x, BEAM_Y, cz)
    box(0.2, H, 0.2, M.darkWood, x, FY + H / 2, B.z1)
  }
  // cross beams sit over the aisles, not over the desk rows, so the cutaway stays readable
  for (const z of [-0.4, 3.6]) box(W, 0.26, 0.2, M.darkWood, cx, BEAM_Y - 0.28, z)
  // the back cross beam stops at the meeting room so its camera view stays clear
  box(ZONES.meeting.x0 - B.x0, 0.26, 0.2, M.darkWood, (ZONES.meeting.x0 + B.x0) / 2, BEAM_Y - 0.28, -4.3)
  for (const z of [-2.2, 1.5]) box(0.2, H, 0.2, M.darkWood, B.x1, FY + H / 2, z)

  // Ceiling fans
  const fans = []
  const fanAt = (x, z) => {
    const y = BEAM_Y - 0.4
    add(T(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6)), M.metal, x, y + 0.2, z)
    add(T(new THREE.CylinderGeometry(0.16, 0.12, 0.14, 12)), M.darkWood, x, y - 0.05, z)
    const bowl = add(T(new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), M.glow, x, y - 0.1, z, root, false)
    glowMeshes.push(bowl)
    const blades = new THREE.Group()
    blades.position.set(x, y - 0.02, z)
    root.add(blades)
    for (let i = 0; i < 5; i++) {
      const b = add(T(roundBox(0.75, 0.02, 0.16, 0.01)), M.honey, Math.cos((i * 2 * Math.PI) / 5) * 0.48, 0, Math.sin((i * 2 * Math.PI) / 5) * 0.48, blades)
      b.rotation.y = (-i * 2 * Math.PI) / 5
      b.rotation.x = 0.12
    }
    fans.push(blades)
  }
  fanAt(-4.2, -0.4)
  fanAt(0.6, -0.4)
  fanAt(-10.3, -0.4)

  // Hanging pendant lamps (wicker shades) over desks and zones
  const pendant = (x, z, len = 0.9) => {
    add(T(new THREE.CylinderGeometry(0.008, 0.008, len)), M.metal, x, BEAM_Y - 0.4 - len / 2 + 0.25, z)
    const y = BEAM_Y - 0.4 - len + 0.25
    const shade = add(T(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), M.wicker, x, y, z)
    shade.material = M.wicker
    const bulb = add(T(new THREE.SphereGeometry(0.09, 8, 6)), M.glow, x, y - 0.06, z, root, false)
    glowMeshes.push(bulb)
  }
  // hung from the aisle cross beams (z -0.4 and 3.6)
  for (const x of [-5.0, -1.6, 1.8]) {
    pendant(x, -0.4)
    pendant(x, 3.6, 1.1)
  }
  pendant(-10.2, -6.8, 1.1)
  pendant(-11.0, -0.4, 1.1)
  pendant(5.6, -0.4, 1.1)
  pendant(8.4, -2.0, 1.0)
  // warm point lights per zone (intensity follows the day/night cycle)
  const zoneLights = [
    [-1.6, 2.6, -0.4, 7],
    [-10.3, 2.6, 1.2, 6],
    [6.3, 2.6, -6.6, 6],
    [-10.2, 2.6, -6.8, 6],
    [6.6, 2.6, -0.6, 6],
  ].map(([x, y, z, dist]) => {
    const l = new THREE.PointLight(0xffc98a, 1, dist * 1.6, 1.4)
    l.position.set(x, FY + y, z)
    root.add(l)
    return l
  })

  // Vedaverse signboard on the back wall + spot lamps
  {
    const sx = -2.2
    box(3.5, 1.08, 0.1, M.darkWood, sx, FY + 2.92, B.z0 + 0.16)
    const s = plane(3.3, 0.97, signTex, sx, FY + 2.92, B.z0 + 0.22, 0, { emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0 })
    s.userData.sign = true
    screens.signMat = s.material
    smallSign.material.emissiveMap = signTex
    smallSign.material.emissive = new THREE.Color(0xffffff)
    smallSign.material.emissiveIntensity = 0
    screens.smallSignMat = smallSign.material
    for (const dx of [-1.1, 1.1]) {
      box(0.04, 0.04, 0.35, M.metal, sx + dx, FY + 3.55, B.z0 + 0.3)
      const bulb = add(T(new THREE.SphereGeometry(0.06, 8, 6)), M.glow, sx + dx, FY + 3.5, B.z0 + 0.48, root, false)
      glowMeshes.push(bulb)
    }
  }

  // Wall artwork
  ;[
    [-6.65, B.z0 + 0.13, 0, 1.0, 0.8, 0],
    [2.55, B.z0 + 0.13, 0, 0.9, 1.1, 1],
    [B.x0 + 0.13, -3.25, Math.PI / 2, 1.0, 0.8, 2],
  ].forEach(([x, z, ry, w, h, kind]) => {
    const t = tex(`art${kind}`, 256, 220, (ctx, cw, ch) => drawPainting(ctx, cw, ch, kind))
    const frame = box(ry ? 0.06 : w + 0.12, h + 0.12, ry ? w + 0.12 : 0.06, M.darkWood, x, FY + 1.75, z)
    frame.castShadow = false
    plane(w, h, t, x + (ry ? 0.04 : 0), FY + 1.75, z + (ry ? 0 : 0.04), ry)
  })

  // Partitions: wood dado + glass, with a door gap
  const partition = (alongX, fixed, from, to, door) => {
    const run = (a, b) => {
      if (b - a < 0.05) return
      const mid = (a + b) / 2
      const len = b - a
      box(alongX ? len : 0.12, 0.95, alongX ? 0.12 : len, M.wall, alongX ? mid : fixed, FY + 0.475, alongX ? fixed : mid)
      const g = box(alongX ? len : 0.03, 1.5, alongX ? 0.03 : len, M.glass, alongX ? mid : fixed, FY + 1.7, alongX ? fixed : mid)
      g.castShadow = false
      box(alongX ? len : 0.14, 0.08, alongX ? 0.14 : len, M.trim, alongX ? mid : fixed, FY + 2.48, alongX ? fixed : mid)
      for (let v = a; v <= b + 0.01; v += Math.max(0.6, len / Math.ceil(len / 1.2)))
        box(0.08, 2.5, 0.08, M.trim, alongX ? Math.min(v, b) : fixed, FY + 1.25, alongX ? fixed : Math.min(v, b))
    }
    if (door) {
      run(from, door[0])
      run(door[1], to)
      box(alongX ? door[1] - door[0] + 0.1 : 0.16, 0.12, alongX ? 0.16 : door[1] - door[0] + 0.1, M.trim, alongX ? (door[0] + door[1]) / 2 : fixed, FY + 2.48, alongX ? fixed : (door[0] + door[1]) / 2)
    } else run(from, to)
  }
  const F = ZONES.founder
  partition(false, F.x1, F.z0, F.z1)
  partition(true, F.z1, F.x0, F.x1, F.door)
  const MR = ZONES.meeting
  partition(false, MR.x0, MR.z0, MR.z1)
  partition(true, MR.z1, MR.x0, MR.x1, MR.door)

  // ======================= RUGS =======================
  const rug = (w, d, x, z, colors) => {
    const t = tex(`rug${x}`, 256, 256, (ctx, cw, ch) => drawRug(ctx, cw, ch, colors))
    const r = plane(w, d, t, x, FY + 0.006, z)
    r.rotation.x = -Math.PI / 2
    r.receiveShadow = true
  }
  rug(9.2, 6.2, -1.6, -0.45, ['#c9a77c', '#efdcbc', '#8a6a48'])
  rug(3.6, 2.6, -10.2, -6.7, ['#7a2e2e', '#e8c9a0', '#4a1d1d'])
  rug(3.8, 3.6, -10.4, 1.3, ['#2f6f6a', '#e8d6b0', '#1d4a46'])
  rug(3.2, 3.2, 6.3, -6.6, ['#b5654a', '#f0d9b5', '#7a3a26'])

  // ======================= FOUNDER CABIN =======================
  {
    const dx = -10.2
    const dz = -7.4
    rbox(2.5, 0.08, 1.05, M.honey, dx, FY + 0.78, dz, 0.03)
    for (const s of [-1, 1]) rbox(0.55, 0.74, 0.95, M.darkWood, dx + s * 0.95, FY + 0.37, dz, 0.04)
    rbox(1.3, 0.5, 0.05, M.darkWood, dx, FY + 0.5, dz - 0.42, 0.02)
    // computer
    rbox(0.95, 0.56, 0.05, M.plasticDark, dx + 0.3, FY + 1.18, dz - 0.25, 0.02)
    box(0.06, 0.3, 0.06, M.metal, dx + 0.3, FY + 0.94, dz - 0.28)
    const fpc = tex('founderPc', 256, 150, (ctx, w, h) => drawDashboard(ctx, w, h, {}))
    plane(0.88, 0.5, fpc, dx + 0.3, FY + 1.18, dz - 0.22, 0, { emissiveMap: fpc, emissive: 0xffffff, emissiveIntensity: 0.6 })
    rbox(0.5, 0.02, 0.16, M.plasticLight, dx + 0.3, FY + 0.83, dz + 0.15, 0.01)
    // desk props
    add(T(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 12)), M.ceramic, dx - 0.6, FY + 0.87, dz + 0.1)
    add(T(new THREE.ConeGeometry(0.08, 0.25, 6)), M.brass, dx - 0.9, FY + 0.95, dz - 0.2)
    // executive chair (faces +z)
    const ch = new THREE.Group()
    ch.position.set(dx, FY, dz - 0.85)
    root.add(ch)
    rbox(0.62, 0.14, 0.6, M.leather, 0, 0.5, 0, 0.06, ch)
    rbox(0.62, 0.95, 0.14, M.leather, 0, 1.0, -0.3, 0.06, ch)
    add(T(new THREE.CylinderGeometry(0.04, 0.04, 0.42)), M.metal, 0, 0.22, 0, ch)
    // guest chairs (face -z)
    for (const gx of [-0.7, 0.7]) {
      const g = new THREE.Group()
      g.position.set(dx + gx, FY, dz + 1.3)
      g.rotation.y = Math.PI
      root.add(g)
      rbox(0.5, 0.08, 0.5, M.fabricRust, 0, 0.46, 0, 0.03, g)
      rbox(0.5, 0.5, 0.06, M.honey, 0, 0.75, -0.24, 0.03, g)
      for (const lx of [-0.2, 0.2]) for (const lz of [-0.2, 0.2]) batch.add('chairLeg', () => T(new THREE.BoxGeometry(0.05, 0.44, 0.05)), M.darkWood, m4(dx + gx - lx, FY + 0.22, dz + 1.3 - lz))
    }
    // live dashboard on the back wall
    box(2.85, 1.6, 0.08, M.plasticDark, dx, FY + 2.0, B.z0 + 0.16)
    const dash = tex('dashboard', 768, 420, (ctx, w, h) => drawDashboard(ctx, w, h, {}))
    screens.dashboardMesh = add(T(new THREE.PlaneGeometry(2.7, 1.48)), screenMat(dash), dx, FY + 2.0, B.z0 + 0.21, root, false)
    // bookshelves along the left wall
    const shelfX = B.x0 + 0.32
    rbox(0.4, 2.3, 2.4, M.darkWood, shelfX, FY + 1.15, -7.6, 0.02)
    const bookColors = ['#7a2e2e', '#2f4f6f', '#c49a3a', '#3e6b4a', '#8a5a9a', '#d9d2c0'].map((c) => new THREE.Color(c))
    for (const y of [0.45, 1.05, 1.65]) {
      box(0.36, 0.04, 2.3, M.honey, shelfX + 0.02, FY + y - 0.04, -7.6)
      let z = -8.7
      while (z < -6.5) {
        const w = range(0.06, 0.12)
        const h = range(0.3, 0.46)
        batch.add('book', () => T(new THREE.BoxGeometry(1, 1, 1)), M.tint, m4(shelfX + 0.04, FY + y + h / 2 - 0.02, z + w / 2, range(-0.05, 0.05), 0, 0, 0.26, h, w), bookColors[Math.floor(rand() * 6)])
        z += w + 0.012
      }
    }
    add(T(new THREE.SphereGeometry(0.14, 14, 10)), M.fabricTeal, shelfX + 0.02, FY + 2.42, -7.0)
    add(T(new THREE.CylinderGeometry(0.07, 0.1, 0.2, 8)), M.brass, shelfX + 0.02, FY + 2.4, -8.2)
    pottedPalm(root, batch, ferns, -8.0, FY, -8.5, 1.1)
  }

  // ======================= MEETING ROOM =======================
  {
    const [tx, tz] = MR.table
    add(T(new THREE.CylinderGeometry(1.15, 1.15, 0.07, 40)), M.honey, tx, FY + 0.75, tz)
    add(T(new THREE.CylinderGeometry(0.12, 0.16, 0.72, 12)), M.darkWood, tx, FY + 0.37, tz)
    add(T(new THREE.CylinderGeometry(0.5, 0.55, 0.05, 20)), M.darkWood, tx, FY + 0.03, tz)
    add(T(new THREE.CylinderGeometry(0.1, 0.12, 0.08, 10)), M.plasticDark, tx, FY + 0.82, tz)
    const seatG = T(roundBox(0.5, 0.08, 0.5, 0.03))
    const backG = T(roundBox(0.5, 0.55, 0.06, 0.03))
    const legG = T(new THREE.BoxGeometry(0.05, 0.44, 0.05))
    MEETING_CHAIRS.forEach(({ x, z, rot }) => {
      // chair faces the table (rot); the backrest sits behind the sitter
      const back = new THREE.Vector3(0, 0, -0.26).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot)
      batch.add('mSeat', seatG, M.fabricTeal, m4(x, FY + 0.46, z, 0, rot, 0))
      batch.add('mBack', backG, M.honey, m4(x + back.x, FY + 0.76, z + back.z, 0, rot, 0))
      for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
        const l = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot)
        batch.add('chairLeg', legG, M.darkWood, m4(x + l.x, FY + 0.22, z + l.z))
      }
    })
    // notebooks and mugs on the table
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + 0.3
      batch.add('mug', () => T(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10)), M.tint, m4(tx + Math.cos(a) * 0.75, FY + 0.84, tz + Math.sin(a) * 0.75))
      batch.add('notebook', () => T(new THREE.BoxGeometry(0.26, 0.02, 0.34)), M.tint, m4(tx + Math.cos(a + 0.4) * 0.6, FY + 0.8, tz + Math.sin(a + 0.4) * 0.6, 0, a, 0), new THREE.Color(['#2f4f6f', '#c96b3f', '#3e6b4a', '#f1e6cf'][i]))
    }
    // whiteboard on the back wall (latest MVP spec)
    box(2.4, 1.4, 0.06, M.trim, 5.1, FY + 1.6, B.z0 + 0.15)
    const wb = tex('whiteboard', 512, 300, (ctx, w, h) => drawWhiteboard(ctx, w, h, {}))
    plane(2.3, 1.3, wb, 5.1, FY + 1.6, B.z0 + 0.19)
    box(2.2, 0.05, 0.12, M.metal, 5.1, FY + 0.88, B.z0 + 0.2)
    // presentation screen on the back wall (live pipeline data)
    box(2.1, 1.22, 0.08, M.plasticDark, 7.65, FY + 1.75, B.z0 + 0.16)
    const pres = tex('presentation', 640, 360, (ctx, w, h) => drawPresentation(ctx, w, h, {}))
    add(T(new THREE.PlaneGeometry(1.98, 1.1)), screenMat(pres), 7.65, FY + 1.75, B.z0 + 0.21, root, false)
    pottedPalm(root, batch, ferns, 8.4, FY, -4.6, 0.9)
  }

  // ======================= GAMING LOUNGE =======================
  {
    // sofa facing the TV on the left wall (-x)
    const sx = -9.2
    rbox(0.95, 0.42, 2.7, M.fabricTeal, sx, FY + 0.21, 1.3, 0.08)
    rbox(0.25, 0.78, 2.7, M.fabricTeal, sx + 0.48, FY + 0.6, 1.3, 0.1)
    for (const z of [-0.07, 2.67]) rbox(0.95, 0.6, 0.24, M.fabricTeal, sx, FY + 0.32, z, 0.1)
    for (const z of [0.72, 1.88]) rbox(0.82, 0.14, 1.12, M.cream, sx - 0.05, FY + 0.48, z, 0.06)
    for (const z of [0.3, 2.3]) {
      const p = rbox(0.14, 0.4, 0.4, M.fabricRust, sx + 0.25, FY + 0.72, z, 0.08)
      p.rotation.z = 0.25
    }
    // coffee table + snacks + controller
    rbox(0.7, 0.06, 1.15, M.honey, -11.0, FY + 0.4, 1.3, 0.025)
    for (const [lx, lz] of [[-0.3, -0.5], [0.3, -0.5], [-0.3, 0.5], [0.3, 0.5]]) batch.add('tableLeg', () => T(new THREE.BoxGeometry(0.05, 0.38, 0.05)), M.darkWood, m4(-11.0 + lx, FY + 0.19, 1.3 + lz))
    add(T(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), M.ceramic, -11.0, FY + 0.58, 1.0).material.side = THREE.DoubleSide
    for (let i = 0; i < 6; i++) batch.add('snack', () => T(new THREE.SphereGeometry(0.035, 6, 5)), M.tint, m4(-11.0 + range(-0.08, 0.08), FY + 0.5, 1.0 + range(-0.08, 0.08)), new THREE.Color('#e0b24a'))
    add(T(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8).rotateZ(Math.PI / 2)), M.plasticDark, -11.0, FY + 0.46, 1.6)
    // TV cabinet, TV and console
    rbox(0.45, 0.5, 2.1, M.darkWood, B.x0 + 0.35, FY + 0.25, 1.0, 0.03)
    rbox(0.3, 0.06, 0.4, M.plasticLight, B.x0 + 0.35, FY + 0.53, 0.4, 0.02)
    box(0.07, 1.05, 1.85, M.plasticDark, B.x0 + 0.17, FY + 1.5, 1.0)
    const tv = tex('tv', 384, 216, (ctx, w, h) => drawTv(ctx, w, h, 0))
    const tvm = add(T(new THREE.PlaneGeometry(1.75, 0.98)), screenMat(tv), B.x0 + 0.215, FY + 1.5, 1.0, root, false)
    tvm.rotation.y = Math.PI / 2
    // arcade machine
    const ar = new THREE.Group()
    ar.position.set(B.x0 + 0.55, FY, 3.0)
    ar.rotation.y = Math.PI / 2
    root.add(ar)
    rbox(0.8, 1.85, 0.7, M.fabricRust, 0, 0.925, 0, 0.04, ar).material = M.fabricRust
    rbox(0.84, 0.1, 0.4, M.plasticDark, 0, 1.0, 0.35, 0.02, ar)
    add(T(new THREE.CylinderGeometry(0.02, 0.02, 0.12)), M.metal, -0.15, 1.1, 0.4, ar)
    add(T(new THREE.SphereGeometry(0.04, 8, 6)), M.flame[0], -0.15, 1.16, 0.4, ar)
    for (let i = 0; i < 3; i++) add(T(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10)), M.flame[i], 0.05 + i * 0.1, 1.06, 0.4, ar)
    const arc = tex('arcade', 256, 256, (ctx, w, h) => drawArcade(ctx, w, h, 0))
    const arm = add(T(new THREE.PlaneGeometry(0.62, 0.55)), screenMat(arc), 0, 1.4, 0.36, ar, false)
    arm.rotation.x = -0.25
    const marquee = box(0.78, 0.18, 0.05, M.glow, 0, 1.75, 0.34, 1, ar)
    glowMeshes.push(marquee)
    // bean bag + plant
    const bb = add(T(new THREE.SphereGeometry(0.5, 16, 12)), M.fabricRust, -11.6, FY + 0.28, 4.6)
    bb.scale.set(1, 0.6, 1)
    pottedPalm(root, batch, ferns, -8.0, FY, 5.3, 1.0)
  }

  // ======================= COFFEE CORNER =======================
  {
    const cx2 = B.x1 - 0.45
    rbox(0.7, 0.9, 2.6, M.darkWood, cx2, FY + 0.45, -2.0, 0.03)
    rbox(0.78, 0.06, 2.7, M.honey, cx2, FY + 0.93, -2.0, 0.02)
    // coffee machine
    rbox(0.42, 0.5, 0.4, M.metal, cx2, FY + 1.21, -2.75, 0.04)
    rbox(0.36, 0.1, 0.3, M.plasticDark, cx2 - 0.05, FY + 1.5, -2.75, 0.03)
    box(0.04, 0.12, 0.04, M.metal, cx2 - 0.15, FY + 1.1, -2.75)
    const led = add(T(new THREE.SphereGeometry(0.02, 6, 4)), M.flame[2], cx2 - 0.22, FY + 1.35, -2.62)
    led.castShadow = false
    // mugs, jars, fruit
    const mugColors = ['#f1ece2', '#c96b3f', '#2f8f8c', '#e0b24a'].map((c) => new THREE.Color(c))
    for (let i = 0; i < 6; i++) batch.add('mug', () => T(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10)), M.tint, m4(cx2 - 0.1 + (i % 2) * 0.12, FY + 1.01, -2.2 + Math.floor(i / 2) * 0.14), mugColors[i % 4])
    for (let i = 0; i < 3; i++) {
      add(T(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 12)), M.glass, cx2, FY + 1.07, -1.3 + i * 0.22, root, false)
      batch.add('jarFill', () => T(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10)), M.tint, m4(cx2, FY + 1.03, -1.3 + i * 0.22), new THREE.Color(['#e0b24a', '#7a4a2a', '#c96b3f'][i]))
      batch.add('jarLid', () => T(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 12)), M.honey, m4(cx2, FY + 1.19, -1.3 + i * 0.22))
    }
    // tall shelf unit in front of the meeting-room partition + café menu
    const shz = MR.z1 + 0.25
    rbox(1.8, 2.1, 0.36, M.darkWood, 7.9, FY + 1.05, shz, 0.03)
    for (const y of [0.6, 1.1, 1.6]) {
      box(1.7, 0.04, 0.32, M.honey, 7.9, FY + y, shz + 0.02)
      for (let i = 0; i < 5; i++) batch.add('mug', () => T(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 10)), M.tint, m4(7.2 + i * 0.32, FY + y + 0.07, shz + 0.04), mugColors[(i + Math.round(y * 3)) % 4])
    }
    const menu = tex('menu', 320, 240, drawCafeMenu)
    box(1.3, 1.0, 0.05, M.darkWood, 7.9, FY + 2.65, shz + 0.1)
    plane(1.22, 0.92, menu, 7.9, FY + 2.65, shz + 0.135)
    // bar stools
    for (const z of [-2.85, -1.05]) {
      add(T(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14)), M.honey, cx2 - 0.75, FY + 0.72, z)
      add(T(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 8)), M.metal, cx2 - 0.75, FY + 0.36, z)
      add(T(new THREE.TorusGeometry(0.14, 0.015, 6, 14).rotateX(Math.PI / 2)), M.metal, cx2 - 0.75, FY + 0.3, z)
    }
    // bistro table + 2 chairs
    add(T(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20)), M.honey, 5.6, FY + 0.74, 1.2)
    add(T(new THREE.CylinderGeometry(0.04, 0.06, 0.72, 8)), M.metal, 5.6, FY + 0.37, 1.2)
    add(T(new THREE.CylinderGeometry(0.06, 0.045, 0.1, 10)), M.ceramic, 5.5, FY + 0.82, 1.1)
    for (const [x, rot] of [[5.0, Math.PI / 2], [6.2, -Math.PI / 2]]) {
      const back = new THREE.Vector3(0, 0, -0.24).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot)
      batch.add('mSeat', () => T(roundBox(0.5, 0.08, 0.5, 0.03)), M.fabricTeal, m4(x, FY + 0.46, 1.2, 0, rot, 0))
      batch.add('mBack', () => T(roundBox(0.5, 0.55, 0.06, 0.03)), M.honey, m4(x + back.x, FY + 0.76, 1.2 + back.z, 0, rot, 0))
      for (const [lx, lz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) batch.add('chairLeg', () => T(new THREE.BoxGeometry(0.05, 0.44, 0.05)), M.darkWood, m4(x + lx, FY + 0.22, 1.2 + lz))
    }
    pottedPalm(root, batch, ferns, 8.4, FY, 2.6, 1.0)
  }

  // Indoor plants around the workspace
  pottedPalm(root, batch, ferns, -6.9, FY, 5.3, 1.0)
  pottedPalm(root, batch, ferns, 2.9, FY, 5.3, 1.0)
  pottedPalm(root, batch, ferns, -12.4, FY, -4.0, 0.9)

  // ======================= OUTDOOR RELAXATION =======================
  const [fx, fz] = ZONES.campfire
  const fire = createCampfire(root, batch, fx, officeGroundY(fx, fz), fz)
  // log benches (seats come from SPOTS fire:*)
  for (let i = 0; i < 3; i++) {
    const s = SPOTS[`fire:${i}`]
    const a = Math.atan2(s.pos.z - fz, s.pos.x - fx)
    const log = add(T(new THREE.CylinderGeometry(0.24, 0.26, 1.5, 10)), M.darkWood, s.pos.x, 0.24, s.pos.z)
    log.rotation.set(0, -(a + Math.PI / 2), Math.PI / 2)
  }
  // path planks from the deck steps to the fire
  for (let x = B.x1 + 7.2; x < fx - 1.6; x += 0.45) batch.add('pathPlank', () => T(new THREE.BoxGeometry(0.3, 0.05, 1.1)), M.deck, m4(x, 0.03, 1.0 + (x - B.x1 - 7) * 0.08, 0, range(-0.06, 0.06), 0))
  // tiki torches
  const torchFlames = []
  for (const [tx2, tz2] of [[16.4, -0.6], [16.4, 2.8], [21.5, 3.6]]) {
    add(T(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 7)), M.darkWood, tx2, 1.1, tz2)
    add(T(new THREE.CylinderGeometry(0.13, 0.09, 0.3, 8)), M.wicker, tx2, 2.3, tz2)
    const f = add(T(new THREE.ConeGeometry(0.1, 0.38, 7)), M.flame[1], tx2, 2.62, tz2, root, false)
    torchFlames.push(f)
  }
  // palms (incl. the two hammock palms)
  const [HA, HB] = ZONES.hammock
  const palms = createPalms(root, batch, [
    [HA.x, HA.z, 8.5, Math.PI + 0.5, 1.4],
    [HB.x, HB.z, 7.5, -0.4, 1.6],
    [23.8, 0.2, 9.5, 0.1, 2.2],
    [14.6, 9.3, 8.5, 0.9, 2.0],
    [31.8, 8.0, 7.5, 0.4, 1.8],
    [-15.4, 8.0, 9, 2.2, 2.2],
    [-21.2, -2.6, 10, Math.PI, 2.2],
    [-15.2, -10.2, 8.5, Math.PI + 0.6, 1.6],
    [-11.5, 11.0, 8.5, 1.8, 1.8],
    [17.0, 11.2, 8, 0.8, 1.5],
    [11.6, -10.2, 9.5, -1.2, 1.6],
    [26.0, -5.2, 8, -0.4, 1.6],
    [-4.5, -12.4, 10, -1.6, 1.4],
    [5.5, -12.8, 9, -1.4, 1.8],
    [18.0, -9.5, 8, -0.8, 1.4],
  ], officeGroundY)
  // hammock between the two palms
  const hammock = createHammock(root, new THREE.Vector3(HA.x, 1.9, HA.z), new THREE.Vector3(HB.x, 1.9, HB.z))
  SPOTS.hammock.pos.copy(hammock.pos)
  SPOTS.hammock.rotY = hammock.rotY
  // beach umbrella + loungers (spots beach:a/b)
  add(T(new THREE.CylinderGeometry(0.06, 0.07, 2.8, 8)), M.darkWood, 22.3, 1.4, 6.6)
  add(T(new THREE.ConeGeometry(1.9, 0.9, 16, 1, true)), M.thatch, 22.3, 2.75, 6.6)
  for (const id of ['beach:a', 'beach:b']) {
    const s = SPOTS[id]
    const g = new THREE.Group()
    g.position.copy(s.pos)
    g.rotation.y = s.rotY
    root.add(g)
    box(0.72, 0.1, 1.9, M.deck, 0, 0.32, 0.25, 1, g)
    box(0.72, 0.08, 0.8, M.deck, 0, 0.6, -0.8, 1, g).rotation.x = 0.75
    box(0.62, 0.05, 1.6, id === 'beach:a' ? M.fabricTeal : M.fabricRust, 0, 0.39, 0.35, 1, g)
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.55, 1.0]) box(0.06, 0.3, 0.06, M.trim, sx, 0.15, sz, 1, g)
  }
  // rocks, bushes, ferns outside
  const greens = ['#2f6f2a', '#3c8a34', '#4f9d3a', '#2a5e2a'].map((c) => new THREE.Color(c))
  const flowerCols = ['#e0303a', '#f04f6a', '#ff7a3a'].map((c) => new THREE.Color(c))
  const bushGeo = T(new THREE.IcosahedronGeometry(1, 1))
  const flowerGeo = T(new THREE.SphereGeometry(0.07, 6, 5))
  const bush = (x, z, s = 1) => {
    const y = officeGroundY(x, z)
    for (let i = 0; i < 3; i++) {
      const r = s * range(0.45, 0.75)
      batch.add('bush', bushGeo, M.leaf, m4(x + range(-0.5, 0.5) * s, y + r * 0.4, z + range(-0.5, 0.5) * s, 0, rand() * 6, 0, r, r * 0.75, r), greens[Math.floor(rand() * 4)])
    }
    for (let i = 0; i < 4; i++) batch.add('flower', flowerGeo, M.flower, m4(x + range(-0.7, 0.7) * s, y + range(0.4, 0.9) * s, z + range(-0.7, 0.7) * s, 0, 0, 0, 1.3 * s), flowerCols[Math.floor(rand() * 3)])
  }
  for (const [x, z, s] of [
    [-14.3, 7.4, 1], [-20.5, -6, 1.1], [10.2, 8.6, 0.9], [16.2, 6.2, 0.8], [15.8, -4.6, 0.9],
    [24.2, 2.6, 0.9], [-9, 8.8, 0.9], [4.5, 8.9, 0.9], [-1, -11.2, 1], [8.5, -11.0, 1], [-11.5, -11.0, 1],
  ])
    bush(x, z, s)
  for (const [cx3, cz3, n] of [[30, 3, 5], [32.8, 13.5, 4], [-18, 12, 4], [-24, -3, 5], [-6.5, 19.5, 4], [20, -16, 4], [-8, -18, 4]]) {
    for (let i = 0; i < n; i++) {
      const x = cx3 + range(-1.5, 1.5)
      const z = cz3 + range(-1.2, 1.2)
      const s = range(0.4, 1.2)
      batch.add('rock', ROCK_GEO, M.rock, m4(x, officeGroundY(x, z) + s * 0.2, z, rand() * 3, rand() * 3, rand() * 3, s, s * 0.7, s), new THREE.Color().setHSL(0.1, 0.06, range(0.32, 0.55)))
    }
  }

  // distant islands + clouds
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0xffffff, emissiveIntensity: 0.25 })
  own.push(cloudMat)
  for (const [x, z, sx, sy, sz] of [[-95, -70, 30, 7, 14], [120, -60, 26, 9, 12], [-30, -140, 30, 5, 10]]) {
    const m = add(T(new THREE.IcosahedronGeometry(1, 2)), M.island, x, -1, z, root, false)
    m.scale.set(sx, sy, sz)
  }
  const clouds = new THREE.Group()
  root.add(clouds)
  const puffGeo = T(new THREE.IcosahedronGeometry(1, 1))
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    const r = range(90, 125)
    const c = new THREE.Group()
    c.position.set(Math.cos(a) * r, range(24, 40), Math.sin(a) * r - 20)
    for (let k = 0; k < 5; k++) {
      const p = new THREE.Mesh(puffGeo, cloudMat)
      const s = range(3, 6.5)
      p.position.set(range(-7, 7), range(-1, 1.5), range(-2.5, 2.5))
      p.scale.set(s * 1.4, s * 0.75, s)
      c.add(p)
    }
    clouds.add(c)
  }


  // ---- finalize instancing ----
  // ======================= PIER + SIGNPOST (front, like the island landing) =======================
  {
    const PIER_X = PX
    const z0 = 25.5
    const z1 = 39.5
    const deckY = 0.6
    // stepping planks from the porch steps to the pier
    for (let z = B.z1 + 3.0; z < z0; z += 0.85)
      box(1.5, 0.06, 0.5, M.deck, PIER_X + Math.sin(z * 0.7) * 0.15, officeGroundY(PIER_X, z) + 0.04, z, 1)
    box(2.4, 0.12, z1 - z0, M.deck, PIER_X, deckY, (z0 + z1) / 2)
    box(4.2, 0.12, 3.2, M.deck, PIER_X, deckY, z1 + 1.5)
    const pierPost = () => T(new THREE.CylinderGeometry(0.11, 0.13, 1, 7))
    const posts = []
    for (let z = z0; z <= z1 + 3; z += 2.2) {
      const half = z > z1 ? 2.1 : 1.2
      for (const sgn of [-1, 1]) {
        const x = PIER_X + sgn * half
        batch.add('pierPost', pierPost, M.darkWood, m4(x, deckY - 0.6, z, 0, 0, 0, 1, 3.2, 1))
        batch.add('pierPost', pierPost, M.darkWood, m4(x, deckY + 0.55, z, 0, 0, 0, 0.8, 1.0, 0.8))
        posts.push([x, z, sgn])
      }
    }
    // rope rails between posts (same side)
    for (let i = 0; i + 2 < posts.length; i++) {
      const [xa, za, sa] = posts[i]
      const [xb, zb] = posts[i + 2]
      if (Math.abs(xa - xb) > 0.1) continue
      const len = Math.hypot(xb - xa, zb - za)
      const r = add(T(new THREE.CylinderGeometry(0.025, 0.025, len, 5)), M.rope, xa, deckY + 0.95, (za + zb) / 2, root, false)
      r.rotation.x = Math.PI / 2
      if (i % 4 === 0) lantern(root, xa, deckY + 1.25, za, 0.6)
    }
    // signpost by the path
    const spX = PIER_X - 2.6
    const spZ = B.z1 + 4.6
    const gy = officeGroundY(spX, spZ)
    box(0.16, 2.9, 0.16, M.darkWood, spX, gy + 1.45, spZ)
    ;[['Vedaverse Office', 0.3], ['RellyBee Studio', 2.2], ['Outdoor Cinema', 2.7], ['Fire Camp', -0.9]].forEach(([text, ry], i) => {
      const t = boardTexture(text)
      own.push(t)
      const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })
      own.push(mat)
      const g = new THREE.Group()
      g.position.set(spX, gy + 2.5 - i * 0.42, spZ)
      g.rotation.y = ry
      root.add(g)
      box(1.25, 0.3, 0.06, M.honey, 0.55, 0, 0, 1, g)
      const pl = add(T(new THREE.PlaneGeometry(1.2, 0.26)), mat, 0.55, 0, 0.035, g, false)
      const back = add(pl.geometry, mat, 0.55, 0, -0.035, g, false)
      back.rotation.y = Math.PI
    })
  }


  // ======================= 5-SEAT CODING LAB CABIN (Beach Corner x[21..30], z[9.5..16.5]) =======================
  {
    const cl = { x0: 21.0, x1: 30.0, z0: 9.5, z1: 16.5 }
    const clW = cl.x1 - cl.x0
    const clD = cl.z1 - cl.z0
    const clcx = (cl.x0 + cl.x1) / 2
    const clcz = (cl.z0 + cl.z1) / 2

    // Stone foundation + wooden floor + beach boardwalk steps at front
    box(clW + 0.5, 0.5, clD + 0.5, M.stone, clcx, FY - 0.31, clcz, 1.2)
    box(clW, 0.08, clD, M.floor, clcx, FY - 0.04, clcz, 1.4)
    box(2.8, 0.1, 1.3, M.deck, clcx, FY - 0.05, cl.z1 + 0.6)

    // Back wall (full height with 2 windows) + cutaway side/front walls
    slab(cl.x0, cl.z0, cl.x1, cl.z0, 0, SILL)
    slab(cl.x0, cl.z0, cl.x1, cl.z0, HEAD, H)
    slab(cl.x0, cl.z0, 22.8, cl.z0, SILL, HEAD)
    slab(24.6, cl.z0, 26.4, cl.z0, SILL, HEAD)
    slab(28.2, cl.z0, cl.x1, cl.z0, SILL, HEAD)
    for (const wx of [23.7, 27.3]) {
      const wg = box(1.8, HEAD - SILL, 0.04, M.glass, wx, FY + (SILL + HEAD) / 2, cl.z0)
      wg.castShadow = false
      glowMeshes.push(wg)
    }
    box(clW + 0.25, 0.06, 0.28, M.cutCap, clcx, FY + H + 0.03, cl.z0)

    // Cutaway left, right & front walls (entrance gap at x[24.6..26.4] on z1)
    slab(cl.x0, cl.z0, cl.x0, cl.z1, 0, CUT)
    slab(cl.x1, cl.z0, cl.x1, cl.z1, 0, CUT)
    slab(cl.x0, cl.z1, 24.6, cl.z1, 0, CUT)
    slab(26.4, cl.z1, cl.x1, cl.z1, 0, CUT)
    for (const [x0, z0, x1, z1] of [
      [cl.x0, cl.z0, cl.x0, cl.z1],
      [cl.x1, cl.z0, cl.x1, cl.z1],
      [cl.x0, cl.z1, 24.6, cl.z1],
      [26.4, cl.z1, cl.x1, cl.z1],
    ]) {
      const alongX = Math.abs(x1 - x0) > 0.1
      const len = alongX ? x1 - x0 : z1 - z0
      box(alongX ? len : 0.26, 0.05, alongX ? 0.26 : len, M.cutCap, (x0 + x1) / 2, FY + CUT + 0.025, (z0 + z1) / 2)
    }

    // "CODING LAB · 5 DEVS" Signboard over front entrance
    const cSign = boardTexture('CODING LAB')
    own.push(cSign)
    box(2.6, 0.44, 0.08, M.darkWood, clcx, FY + 2.45, cl.z1 + 0.06)
    plane(2.45, 0.36, cSign, clcx, FY + 2.45, cl.z1 + 0.11, 0, { emissive: 0x34d399, emissiveMap: cSign, emissiveIntensity: 0.35 })

    // 5 Dedicated Coding Workstations (3 back row + 2 front row)
    const devStations = [
      [22.7, 11.3, 0],
      [25.5, 11.3, 0],
      [28.3, 11.3, 0],
      [23.7, 14.3, Math.PI],
      [27.3, 14.3, Math.PI],
    ]
    for (const [dx, dz, rot] of devStations) {
      const sg = new THREE.Group()
      sg.position.set(dx, 0, dz)
      sg.rotation.y = rot
      root.add(sg)
      box(1.65, 0.07, 0.8, M.honey, 0, FY + 0.74, 0, 1, sg)
      for (const lx of [-0.72, 0.72]) for (const lz of [-0.32, 0.32]) box(0.06, 0.72, 0.06, M.darkWood, lx, FY + 0.36, lz, 1, sg)
      for (const mx of [-0.38, 0.38]) {
        box(0.66, 0.4, 0.04, M.darkWood, mx, FY + 1.04, -0.22, 1, sg)
        const gl = box(0.6, 0.34, 0.02, M.glow, mx, FY + 1.04, -0.19, 1, sg)
        gl.castShadow = false
        glowMeshes.push(gl)
      }
      box(0.48, 0.06, 0.46, M.fabricTeal, 0, FY + 0.44, 0.72, 1, sg)
      box(0.48, 0.42, 0.06, M.fabricTeal, 0, FY + 0.68, 0.94, 1, sg)
    }

    // Server rack tower + warm cabin light + ceiling fan + roof in shell
    box(0.55, 1.5, 0.55, M.darkWood, cl.x0 + 0.6, FY + 0.75, cl.z0 + 0.6)
    const srvLed = box(0.4, 0.08, 0.02, M.glow, cl.x0 + 0.6, FY + 1.25, cl.z0 + 0.89)
    glowMeshes.push(srvLed)

    const clLight = new THREE.PointLight(0xd1fae5, 3.5, 14, 1.6)
    clLight.position.set(clcx, FY + 2.7, clcz)
    root.add(clLight)
    zoneLights.push(clLight)

    const clFan = new THREE.Group()
    clFan.position.set(clcx, FY + 2.95, clcz)
    root.add(clFan)
    add(T(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6)), M.darkWood, 0, 0.1, 0, clFan, false)
    for (let b = 0; b < 4; b++) {
      const blade = box(0.9, 0.02, 0.16, M.honey, Math.cos((b * Math.PI) / 2) * 0.48, 0, Math.sin((b * Math.PI) / 2) * 0.48, 1, clFan)
      blade.rotation.y = (b * Math.PI) / 2
    }
    fans.push(clFan)

    const clRoof = box(clW + 1.0, 0.16, clD + 1.0, M.roof, clcx, FY + H + 0.25, clcz, 0.9, roofGroup)
    clRoof.castShadow = true
  }

  batch.build(root)
  const fernIM = new THREE.InstancedMesh(frondGeometry(), M.frond, ferns.length)
  ferns.forEach((m, i) => fernIM.setMatrixAt(i, m))
  fernIM.castShadow = fernIM.receiveShadow = true
  root.add(fernIM)

  // ======================= per-frame animation =======================
  function animate(t, dt) {
    sea.update(t)
    palms.update(t)
    fire.update(t, dt)
    fans.forEach((f, i) => (f.rotation.y += dt * (3.2 + i * 0.2)))
    torchFlames.forEach((f, i) => f.scale.set(1, 1 + 0.2 * Math.sin(t * 11 + i * 2), 1))
    clouds.children.forEach((c, i) => {
      c.position.x += dt * (0.25 + (i % 3) * 0.1)
      if (c.position.x > 150) c.position.x = -150
    })
  }

  /** Lamps/lanterns/fire/window glow follow env.lamps (0 day … 1 night). */

  /** k = 1: closed house with roof (island view); k = 0: open-roof cutaway (office view). */
  function setShell(k) {
    const e = k * k * (3 - 2 * k)
    shell.visible = k > 0.01
    roofGroup.position.y = (1 - e) * 16
    roofGroup.rotation.x = (1 - e) * -0.08
    const sy = Math.max(0.001, e)
    upperWalls.scale.y = sy
    upperWalls.position.y = (FY + CUT) * (1 - sy)
  }
  setShell(0)

  function applyEnvironment(env, t) {
    const lamps = env.lamps
    M.glow.emissiveIntensity = 0.35 + 3.4 * lamps
    M.glass.emissive = M.glass.emissive || new THREE.Color()
    M.glass.emissive.set(0xffc27a)
    M.glass.emissiveIntensity = 0.5 * lamps
    zoneLights.forEach((l) => (l.intensity = 1.5 + 10 * lamps))
    const flicker = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3)
    fire.light.intensity = (4 + 26 * lamps) * flicker
    if (screens.signMat) screens.signMat.emissiveIntensity = 0.45 * lamps
    if (screens.smallSignMat) screens.smallSignMat.emissiveIntensity = 0.45 * lamps
    if (screens.bigSignMat) screens.bigSignMat.emissiveIntensity = 0.5 * lamps
    sea.material.color.copy(env.water)
    cloudMat.color.copy(env.cloud)
    cloudMat.emissive.copy(env.cloud)
    cloudMat.emissiveIntensity = 0.25 - 0.2 * env.stars
  }

  /** Redraw data screens from real store state (called a few times per second). */
  function updateScreens(state, t) {
    screens.tv.redraw(t)
    screens.arcade.redraw(t)
    if (state) {
      screens.dashboard.redraw(state)
      screens.founderPc.redraw(state)
      screens.presentation.redraw(state)
      screens.whiteboard.redraw(state)
    }
  }

  // Free GPU resources on unmount. Shared kit geometries/materials are simply re-uploaded on the next mount.
  function dispose() {
    own.forEach((d) => d.dispose && d.dispose())
    fire.dispose()
    root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry) o.geometry.dispose()
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      mats.forEach((m) => m.dispose())
    })
  }

  // clickable entrance (island landing): handled in OfficeScene via userData.hit
  const doorHit = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.6), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }))
  doorHit.position.set(PX, FY + 1.3, B.z1 + 1.2)
  doorHit.userData.hit = 'main-door'
  root.add(doorHit)
  own.push(doorHit.geometry, doorHit.material)

  return { root, animate, applyEnvironment, updateScreens, setShell, dispose }
}
