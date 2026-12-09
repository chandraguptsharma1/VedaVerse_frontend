import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { frondTexture, hammockTexture, roofTiles, sandTexture, stoneWall, thatchTexture, woodPlanks } from './textures'

/* Shared building blocks for the procedural office island (geometry helpers, cached materials, props). */

const _e = new THREE.Euler()
const _q = new THREE.Quaternion()
const _p = new THREE.Vector3()
const _s = new THREE.Vector3()
export function m4(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))
}

let seed = 7
export const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}
export const range = (a, b) => a + rand() * (b - a)
export const resetRand = (s = 7) => {
  seed = s
}

/** Collects repeated parts and turns each group into one InstancedMesh. */
export class Batcher {
  constructor() {
    this.groups = new Map()
  }
  add(key, geo, mat, matrix, color) {
    let g = this.groups.get(key)
    if (!g) {
      // geo may be a factory so repeated calls don't allocate unused geometries
      g = { geo: typeof geo === 'function' ? geo() : geo, mat, items: [] }
      this.groups.set(key, g)
    }
    g.items.push({ matrix, color })
  }
  build(parent, castShadow = true) {
    const out = []
    for (const { geo, mat, items } of this.groups.values()) {
      const im = new THREE.InstancedMesh(geo, mat, items.length)
      items.forEach(({ matrix, color }, i) => {
        im.setMatrixAt(i, matrix)
        if (color) im.setColorAt(i, color)
      })
      im.instanceMatrix.needsUpdate = true
      if (im.instanceColor) im.instanceColor.needsUpdate = true
      im.castShadow = castShadow
      im.receiveShadow = true
      im.computeBoundingSphere()
      parent.add(im)
      out.push(im)
    }
    return out
  }
}

/** Box with UVs in world units so tiling wood keeps a constant plank size. */
export function worldBox(w, h, d, unit = 1) {
  const geo = new THREE.BoxGeometry(w, h, d)
  const uv = geo.attributes.uv
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  for (let f = 0; f < 6; f++)
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v
      uv.setXY(i, (uv.getX(i) * dims[f][0]) / unit, (uv.getY(i) * dims[f][1]) / unit)
    }
  return geo
}

/** Rounded box (premium furniture edges) with world-scaled UVs. */
export function roundBox(w, h, d, r = 0.04, unit = 1) {
  const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1))
  const uv = geo.attributes.uv
  const sc = Math.max(w, d) / unit
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sc, uv.getY(i) * sc)
  return geo
}

// ---------- Cached materials (shared across mounts on purpose) ----------
let MATS = null
export function materials() {
  if (MATS) return MATS
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o })
  const tex = {
    wall: woodPlanks([156, 104, 64]),
    floor: woodPlanks([176, 122, 78]),
    deck: woodPlanks([128, 82, 50]),
    dark: woodPlanks([92, 58, 34]),
    honey: woodPlanks([196, 140, 82]),
    roof: roofTiles(),
    stone: stoneWall(),
    sand: sandTexture(),
    frond: frondTexture(),
    thatch: thatchTexture(),
    hammock: hammockTexture(),
  }
  tex.floor.repeat.set(1, 1)
  MATS = {
    tex,
    wall: std({ map: tex.wall, roughness: 0.85 }),
    floor: std({ map: tex.floor, roughness: 0.6 }),
    deck: std({ map: tex.deck }),
    darkWood: std({ map: tex.dark, roughness: 0.7 }),
    honey: std({ map: tex.honey, roughness: 0.55 }),
    trim: std({ color: 0x4a2e1a, roughness: 0.7 }),
    cutCap: std({ color: 0xe9d2a8, roughness: 0.9 }),
    stone: std({ map: tex.stone }),
    sand: std({ map: tex.sand, roughness: 0.95 }),
    roof: std({ map: tex.roof }),
    leaf: std({ color: 0xffffff, flatShading: true }),
    flower: std({ color: 0xffffff, roughness: 0.6 }),
    tint: std({ color: 0xffffff, roughness: 0.7 }),
    frond: std({ map: tex.frond, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }),
    trunk: std({ color: 0xffffff, roughness: 0.95 }),
    coconut: std({ color: 0x6b4a22, roughness: 0.7 }),
    terracotta: std({ color: 0xb4602f }),
    ceramic: std({ color: 0xf1ece2, roughness: 0.35 }),
    cream: std({ color: 0xf3ead8, roughness: 0.95 }),
    fabricTeal: std({ color: 0x2f8f8c, roughness: 0.95 }),
    fabricRust: std({ color: 0xc96b3f, roughness: 0.95 }),
    fabricSand: std({ color: 0xd8c3a0, roughness: 0.95 }),
    leather: std({ color: 0x5a3220, roughness: 0.45 }),
    wicker: std({ color: 0xb58a55, roughness: 0.95 }),
    rope: std({ color: 0xd8c39a, roughness: 1 }),
    metal: std({ color: 0x2b2b2b, roughness: 0.45, metalness: 0.6 }),
    brass: std({ color: 0xb08a3e, roughness: 0.35, metalness: 0.8 }),
    plasticDark: std({ color: 0x23262d, roughness: 0.5 }),
    plasticLight: std({ color: 0xe8e6e1, roughness: 0.5 }),
    rock: std({ color: 0xffffff, flatShading: true, roughness: 0.9 }),
    whiteboard: std({ color: 0xf7f7f2, roughness: 0.3 }),
    thatch: std({ map: tex.thatch, side: THREE.DoubleSide }),
    hammock: std({ map: tex.hammock, side: THREE.DoubleSide, roughness: 0.95 }),
    charcoal: std({ color: 0x2a1d14 }),
    island: std({ color: 0x3f7a4a, flatShading: true }),
    glass: new THREE.MeshStandardMaterial({
      color: 0xd8f0f2, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false,
    }),
    // Lamp bulbs / lantern glass; emissiveIntensity animated by the day-night cycle
    glow: new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb455, emissiveIntensity: 0.2, toneMapped: false }),
    flame: [0xff5a1f, 0xff9a2e, 0xffd36b].map(
      (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false }),
    ),
  }
  return MATS
}

// ---------- Palm fronds ----------
let FROND = null
export function frondGeometry() {
  if (FROND) return FROND
  const N = 14
  const L = 3.4
  const pos = []
  const uv = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    const x = t * L
    const y = 0.9 * Math.sin(t * Math.PI * 0.75) - 1.7 * t * t
    const w = 0.85 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 0.05
    pos.push(x, y - 0.12 * w, -w, x, y + 0.04, 0, x, y - 0.12 * w, w)
    uv.push(t, 0, t, 0.5, t, 1)
  }
  const idx = []
  for (let i = 0; i < N; i++) {
    const a = i * 3
    idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5)
  }
  FROND = new THREE.BufferGeometry()
  FROND.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  FROND.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  FROND.setIndex(idx)
  FROND.computeVertexNormals()
  return FROND
}

const trunkGeo = new THREE.CylinderGeometry(1, 1.15, 1, 8, 1)
export const ROCK_GEO = new THREE.DodecahedronGeometry(1, 0)
const coconutGeo = new THREE.SphereGeometry(0.2, 8, 6)

/**
 * Coconut palms: static instanced trunks (added to `batch`) plus instanced fronds/coconuts that sway.
 * defs: [x, z, height, leanAngle, leanAmount, scale?]; groundY(x,z) gives the base height.
 */
export function createPalms(root, batch, defs, groundY) {
  const M = materials()
  const browns = ['#8a6a48', '#6f5236'].map((c) => new THREE.Color(c))
  const palms = []
  for (const [x, z, h, leanA, lean, sc = 1] of defs) {
    const base = new THREE.Vector3(x, groundY(x, z) - 0.1, z)
    const dir = new THREE.Vector3(Math.cos(leanA), 0, Math.sin(leanA))
    const at = (t) => base.clone().addScaledVector(dir, lean * t * t).add(new THREE.Vector3(0, h * t, 0))
    const segs = 14
    for (let i = 0; i < segs; i++) {
      const a = at(i / segs)
      const b = at((i + 1) / segs)
      const mid = a.clone().add(b).multiplyScalar(0.5)
      const d = b.clone().sub(a)
      const len = d.length()
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
      const r = (0.26 - 0.1 * (i / segs)) * sc
      batch.add('palmTrunk', trunkGeo, M.trunk, new THREE.Matrix4().compose(mid, q, new THREE.Vector3(r, len * 1.02, r)), browns[i % 2])
    }
    const fronds = []
    for (let i = 0; i < 11; i++) {
      fronds.push(
        new THREE.Matrix4()
          .makeRotationY((i / 11) * Math.PI * 2 + range(-0.2, 0.2))
          .multiply(new THREE.Matrix4().makeRotationZ(range(-0.25, 0.15)))
          .multiply(new THREE.Matrix4().makeScale(range(0.85, 1.15) * sc, sc, sc)),
      )
    }
    for (let i = 0; i < 3; i++)
      fronds.push(new THREE.Matrix4().makeRotationY(rand() * 6).multiply(new THREE.Matrix4().makeRotationZ(0.75)).multiply(new THREE.Matrix4().makeScale(0.6 * sc, 0.6 * sc, 0.6 * sc)))
    const nuts = []
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      nuts.push(m4(Math.cos(a) * 0.28 * sc, (-0.25 - (i % 2) * 0.15) * sc, Math.sin(a) * 0.28 * sc, 0, 0, 0, sc))
    }
    palms.push({ crown: at(1), fronds, nuts, phase: rand() * 6 })
  }
  const frondIM = new THREE.InstancedMesh(frondGeometry(), M.frond, palms.reduce((n, p) => n + p.fronds.length, 0))
  const nutIM = new THREE.InstancedMesh(coconutGeo, M.coconut, palms.reduce((n, p) => n + p.nuts.length, 0))
  for (const im of [frondIM, nutIM]) {
    im.castShadow = true
    im.receiveShadow = true
    im.frustumCulled = false
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    root.add(im)
  }
  const crownM = new THREE.Matrix4()
  const tmp = new THREE.Matrix4()
  function update(t) {
    let fi = 0
    let ni = 0
    for (const p of palms) {
      crownM.compose(p.crown, _q.setFromEuler(_e.set(0.05 * Math.cos(t * 0.9 + p.phase), 0, 0.07 * Math.sin(t * 1.2 + p.phase))), _s.set(1, 1, 1))
      for (const L of p.fronds) frondIM.setMatrixAt(fi++, tmp.multiplyMatrices(crownM, L))
      for (const L of p.nuts) nutIM.setMatrixAt(ni++, tmp.multiplyMatrices(crownM, L))
    }
    frondIM.instanceMatrix.needsUpdate = true
    nutIM.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { update, meshes: [frondIM, nutIM] }
}

/** Small potted plant with fronds (indoor palm) using instanced fronds collected in `fernList`. */
export function pottedPalm(root, batch, fernList, x, y, z, s = 1) {
  const M = materials()
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.55 * s, 14), M.terracotta)
  pot.position.set(x, y + 0.275 * s, z)
  pot.castShadow = pot.receiveShadow = true
  root.add(pot)
  for (let i = 0; i < 8; i++) {
    fernList.push(
      new THREE.Matrix4()
        .makeTranslation(x, y + 0.6 * s + (i % 3) * 0.15 * s, z)
        .multiply(new THREE.Matrix4().makeRotationY((i / 8) * Math.PI * 2 + rand()))
        .multiply(new THREE.Matrix4().makeRotationZ(range(0.3, 0.8)))
        .multiply(new THREE.Matrix4().makeScale(0.32 * s, 0.32 * s, 0.32 * s)),
    )
  }
}

// ---------- Sea with turquoise shallows ----------
export function createSea(root, islandDist, { inner = 7, outer = 150, shallowEdge = 2, deepEdge = 8 } = {}) {
  const K = 46
  const J = 110
  const pos = []
  const col = []
  const shallow = new THREE.Color('#62e3d6')
  const mid = new THREE.Color('#1fb3c4')
  const deep = new THREE.Color('#0a6f9e')
  const c = new THREE.Color()
  for (let k = 0; k <= K; k++) {
    const r = inner + (outer - inner) * Math.pow(k / K, 2.3)
    for (let j = 0; j <= J; j++) {
      const a = (j / J) * Math.PI * 2
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      pos.push(x, 0, z)
      const e = islandDist(x, z) // distance beyond the shoreline (negative = under the island)
      let alpha
      if (e < shallowEdge) {
        c.copy(shallow)
        alpha = 0.55
      } else if (e < deepEdge) {
        const t = (e - shallowEdge) / (deepEdge - shallowEdge)
        c.copy(shallow).lerp(mid, t)
        alpha = 0.55 + 0.33 * t
      } else {
        const t = Math.min(1, (e - deepEdge) / 20)
        c.copy(mid).lerp(deep, t)
        alpha = 0.88 + 0.12 * t
      }
      col.push(c.r, c.g, c.b, alpha)
    }
  }
  const idx = []
  for (let k = 0; k < K; k++)
    for (let j = 0; j < J; j++) {
      const a = k * (J + 1) + j
      const b = a + J + 1
      idx.push(a, a + 1, b, a + 1, b + 1, b)
    }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.12, metalness: 0.08 })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.receiveShadow = true
  root.add(mesh)
  function update(t) {
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      p.setY(i, 0.09 * Math.sin(x * 0.55 + t * 1.3) + 0.06 * Math.cos(z * 0.7 + t * 1.05) + 0.03 * Math.sin((x + z) * 1.3 + t * 2.1))
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { update, material: mat, geometry: geo, mesh }
}

// ---------- Lanterns, campfire, hammock ----------
const lanternGeos = {
  cap: new THREE.BoxGeometry(0.26, 0.05, 0.26),
  base: new THREE.BoxGeometry(0.22, 0.05, 0.22),
  glass: new THREE.BoxGeometry(0.17, 0.34, 0.17),
  roof: new THREE.ConeGeometry(0.18, 0.14, 4),
}
export function lantern(parent, x, y, z, scale = 1) {
  const M = materials()
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.scale.setScalar(scale)
  const add = (geo, mat, py, shadow = true) => {
    const m = new THREE.Mesh(geo, mat)
    m.position.y = py
    m.castShadow = shadow
    g.add(m)
    return m
  }
  add(lanternGeos.cap, M.metal, 0.2)
  add(lanternGeos.base, M.metal, -0.2)
  add(lanternGeos.glass, M.glow, 0, false)
  add(lanternGeos.roof, M.metal, 0.29).rotation.y = Math.PI / 4
  parent.add(g)
  return g
}

export function createCampfire(root, batch, fx, fy, fz) {
  const M = materials()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    batch.add('rock', ROCK_GEO, M.rock, m4(fx + Math.cos(a) * 0.62, fy + 0.06, fz + Math.sin(a) * 0.62, rand(), rand(), rand(), 0.2, 0.14, 0.2), new THREE.Color().setHSL(0.08, 0.05, range(0.35, 0.5)))
  }
  const logGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.9, 7)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    const log = new THREE.Mesh(logGeo, M.charcoal)
    log.position.set(fx + Math.cos(a) * 0.18, fy + 0.3, fz + Math.sin(a) * 0.18)
    log.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)
    log.castShadow = true
    root.add(log)
  }
  const flames = []
  ;[[0.32, 0.95, 0], [0.22, 0.7, 1], [0.13, 0.5, 2]].forEach(([r, h, m], i) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), M.flame[m])
    f.position.set(fx, fy + 0.18 + h / 2, fz)
    root.add(f)
    flames.push({ mesh: f, base: h, phase: i * 1.7 })
  })
  const light = new THREE.PointLight(0xff7a2a, 3, 12, 1.5)
  light.position.set(fx, fy + 1.1, fz)
  root.add(light)

  const N = 36
  const emberGeo = new THREE.BufferGeometry()
  const emberPos = new Float32Array(N * 3)
  const life = new Float32Array(N).map(() => rand())
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3))
  const emberMat = new THREE.PointsMaterial({ color: 0xffa040, size: 0.07, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false })
  const embers = new THREE.Points(emberGeo, emberMat)
  embers.frustumCulled = false
  root.add(embers)

  function update(t, dt) {
    flames.forEach(({ mesh, base, phase }) => {
      const k = 1 + 0.18 * Math.sin(t * 9 + phase) + 0.1 * Math.sin(t * 15.3 + phase * 2)
      mesh.scale.set(1 + 0.08 * Math.sin(t * 7 + phase), k, 1 + 0.08 * Math.cos(t * 8 + phase))
      mesh.position.y = fy + 0.18 + (base * k) / 2
      mesh.rotation.y = t * 0.8 + phase
    })
    const ep = emberGeo.attributes.position
    for (let i = 0; i < N; i++) {
      life[i] = (life[i] + dt * 0.45) % 1
      const l = life[i]
      ep.setXYZ(i, fx + Math.sin(i * 12.9 + t * 1.5) * 0.25 * (0.3 + l), fy + 0.4 + l * 2.6, fz + Math.cos(i * 7.3 + t * 1.2) * 0.25 * (0.3 + l))
    }
    ep.needsUpdate = true
  }
  return { update, light, dispose: () => [logGeo, emberGeo, emberMat].forEach((d) => d.dispose()) }
}

/** Sagging striped hammock between anchors A and B (Vector3). Returns the lying spot. */
export function createHammock(root, A, B) {
  const M = materials()
  const a = A.clone().lerp(B, 0.14)
  const b = A.clone().lerp(B, 0.86)
  const axis = b.clone().sub(a)
  const side = new THREE.Vector3(-axis.z, 0, axis.x).normalize()
  const NU = 18
  const NV = 6
  const pos = []
  const uv = []
  for (let i = 0; i <= NU; i++) {
    const u = i / NU
    const sag = Math.sin(Math.PI * u)
    for (let j = 0; j <= NV; j++) {
      const v = j / NV
      const across = (v - 0.5) * 2
      const p = a.clone().lerp(b, u).addScaledVector(side, across * 0.5 * (Math.sqrt(sag) * 0.9 + 0.1))
      p.y += -0.95 * sag + 0.16 * across * across * sag
      pos.push(p.x, p.y, p.z)
      uv.push(u * 2, v)
    }
  }
  const idx = []
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const q = i * (NV + 1) + j
      idx.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const bed = new THREE.Mesh(g, M.hammock)
  bed.castShadow = bed.receiveShadow = true
  root.add(bed)
  for (const [from, to] of [[A, a], [B, b]]) {
    const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(from, to), 1, 0.03, 5), M.rope)
    root.add(rope)
  }
  const mid = a.clone().lerp(b, 0.5)
  mid.y -= 0.8
  return { pos: mid, rotY: Math.atan2(axis.x, axis.z) }
}

/** Canvas-backed texture whose drawing function can be re-run (live screens, boards). */
export function canvasScreen(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  const redraw = (...args) => {
    draw(ctx, w, h, ...args)
    texture.needsUpdate = true
  }
  redraw()
  return { texture, redraw, ctx }
}

export { roofTiles, sandTexture, stoneWall }
