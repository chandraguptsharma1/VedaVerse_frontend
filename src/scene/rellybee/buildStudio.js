import * as THREE from 'three'
import {
  Batcher, canvasScreen, createPalms, frondGeometry, lantern, m4, materials, pottedPalm, rand, range, resetRand, roundBox, worldBox,
} from '../kit'
import { FY } from '../officeLayout'
import { officeGroundY } from '../buildOffice'
import { CAMPUS, DOOR, DOOR_CX, HX, HZ, RB, STUDIO_AGENTS, lw } from './layout'
import {
  BRAND, arrowBoard, colourPaletteTexture, drawBee, nameplate, posterTexture, rugTexture, signTexture, storyboardTexture, thumbnailTexture,
} from './studioTextures'
import { drawChannel, drawDesign, drawDirector, drawRender, drawTaskBoard, drawTheatre, drawTimeline, drawWaveform } from './studioScreens'

/*
 * RellyBee Creative Studio. ONE building: lower walls, floor, porch, roof, upper walls and furniture are the
 * same meshes whether you look from the island or from inside. Entering lifts the roof and lowers the upper
 * walls (setShell), exactly like the Vedaverse main office does.
 *
 * Build is split so cost is paid lazily:
 *   buildStudio()          exterior shell + campus (path, garden, cinema)         — at scene start
 *   studio.ensureInterior() furniture, props, screens                              — first time someone gets close / enters
 */

const W = RB.w
const D = RB.d
const H = RB.wallH
const CUT = RB.cut
const T_WALL = 0.2
const WORLD = new THREE.Vector3()

export function buildStudio() {
  resetRand(23)
  const M = materials()
  const root = new THREE.Group()
  root.name = 'rellybee'
  const building = new THREE.Group()
  building.position.set(RB.cx, FY, RB.cz)
  building.rotation.y = RB.rot
  root.add(building)
  const campus = new THREE.Group()
  root.add(campus)
  const interior = new THREE.Group()
  interior.visible = false
  building.add(interior)

  const own = []
  const keep = (o) => (own.push(o), o)
  const batch = new Batcher() // exterior + campus instances
  const ibatch = new Batcher() // interior instances (built lazily)
  const ferns = []
  const glow = [] // meshes whose emissive follows the lamps level (own material)
  const screens = {}
  const hits = [] // clickable meshes
  const fans = []
  const bookLocal = []
  const vineLeaves = []
  const vineBlooms = []

  // ---------- own materials (brand palette)
  const std = (o) => keep(new THREE.MeshStandardMaterial({ roughness: 0.8, ...o }))
  const P = {
    honey: std({ color: 0xe9a826, roughness: 0.55 }),
    honeyDeep: std({ color: 0xc98a14, roughness: 0.6 }),
    ink: std({ color: 0x25262b, roughness: 0.55 }),
    inkSoft: std({ color: 0x3a3b42, roughness: 0.7 }),
    cream: std({ color: 0xf4ead2, roughness: 0.9 }),
    creamWall: std({ color: 0xe9dcbc, roughness: 0.95 }),
    tile: std({ map: M.tex.roof, color: 0xf0b872, roughness: 0.7 }), // warm golden-brown clay
    foam: std({ color: 0x2f3036, roughness: 1 }),
    velvet: std({ color: 0x7a1f2b, roughness: 1 }),
    screenOff: std({ color: 0x0e0f12, roughness: 0.3 }),
    paper: std({ color: 0xfbf7ea, roughness: 0.95 }),
    leafDark: std({ color: 0x2f6f2a, flatShading: true }),
    leaf: std({ color: 0x4f9d3a, flatShading: true }),
    bloomPink: std({ color: 0xe0407a, roughness: 0.6 }),
    bloomOrange: std({ color: 0xff8a2a, roughness: 0.6 }),
    ledGreen: new THREE.MeshBasicMaterial({ color: 0x4ade80, toneMapped: false }),
    ledRed: new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false }),
    ledAmber: new THREE.MeshBasicMaterial({ color: 0xfbbf24, toneMapped: false }),
    lamp: keep(new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb455, emissiveIntensity: 0.25, toneMapped: false })),
    onAir: keep(new THREE.MeshStandardMaterial({ color: 0x4a0d0d, emissive: 0xff2a2a, emissiveIntensity: 0.1, toneMapped: false })),
    beam: keep(new THREE.MeshBasicMaterial({ color: 0xcfe3ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
    stripLed: keep(new THREE.MeshBasicMaterial({ color: 0xf6cf62, toneMapped: false })),
    wing: keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })),
  }
  keep(P.ledGreen); keep(P.ledRed); keep(P.ledAmber)

  const T = (g) => keep(g)
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = building, shadow = true) => {
    const o = new THREE.Mesh(geo, mat)
    o.position.set(x, y, z)
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const box = (w, h, d, mat, x, y, z, parent = building, unit = 1) => add(T(worldBox(w, h, d, unit)), mat, x, y, z, parent)
  const rbox = (w, h, d, mat, x, y, z, parent = building, r = 0.03) => add(T(roundBox(w, h, d, r)), mat, x, y, z, parent)
  const cyl = (rt, rb, h, mat, x, y, z, parent = building, seg = 12) => add(T(new THREE.CylinderGeometry(rt, rb, h, seg)), mat, x, y, z, parent)
  const planeOf = (map, w, h, x, y, z, ry = 0, parent = building, basic = false) => {
    const mat = keep(basic ? new THREE.MeshBasicMaterial({ map, toneMapped: false }) : new THREE.MeshStandardMaterial({ map, roughness: 0.6 }))
    const m = add(T(new THREE.PlaneGeometry(w, h)), mat, x, y, z, parent, false)
    m.rotation.y = ry
    return m
  }
  const tex = (name, w, h, draw) => {
    const s = canvasScreen(w, h, draw)
    keep(s.texture)
    screens[name] = s
    return s.texture
  }
  const staticTex = (s) => keep(s.texture || s)

  // =====================================================================================================
  // 1. GROUND, PLINTH, FLOOR, PORCH
  // =====================================================================================================
  box(W + 0.7, 0.5, D + 0.7, M.stone, 0, -0.31, 0, building, 1.2)
  box(W, 0.08, D, M.floor, 0, -0.04, 0, building, 1.4)
  // porch (on the +z / door side)
  const PORCH_D = RB.veranda
  box(W + 0.6, 0.12, PORCH_D, M.deck, 0, -0.06, HZ + PORCH_D / 2)
  const pile = T(new THREE.CylinderGeometry(0.09, 0.11, 1, 7))
  for (let x = -HX; x <= HX + 0.1; x += 2.25) add(pile, M.darkWood, x, -0.55, HZ + PORCH_D - 0.2)
  // two steps down from the porch at the door (floor top is local y 0, ground is y = -FY)
  for (let i = 0; i < 2; i++) {
    const top = -0.1 - i * 0.1
    box(2.0, top + FY, 0.4, M.deck, DOOR_CX, (top - FY) / 2, HZ + PORCH_D + 0.2 + i * 0.4)
  }

  // =====================================================================================================
  // 2. LOWER WALLS (always there) — run exactly around the floor plan
  // =====================================================================================================
  const wallSlab = (axis, fixed, a, b, y0, y1, parent = building, mat = M.wall) => {
    const len = b - a
    const mid = (a + b) / 2
    return axis === 'x'
      ? box(len, y1 - y0, T_WALL, mat, mid, (y0 + y1) / 2, fixed, parent)
      : box(T_WALL, y1 - y0, len, mat, fixed, (y0 + y1) / 2, mid, parent)
  }
  const wallCap = (axis, fixed, a, b, y, parent = building) =>
    axis === 'x' ? box(b - a, 0.05, T_WALL + 0.06, M.cutCap, (a + b) / 2, y, fixed, parent) : box(T_WALL + 0.06, 0.05, b - a, M.cutCap, fixed, y, (a + b) / 2, parent)
  // north / west / east full lower walls
  wallSlab('x', -HZ, -HX - T_WALL / 2, HX + T_WALL / 2, 0, CUT)
  wallSlab('z', -HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, 0, CUT)
  wallSlab('z', HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, 0, CUT)
  // door wall with the doorway
  wallSlab('x', HZ, -HX - T_WALL / 2, DOOR.x0, 0, CUT)
  wallSlab('x', HZ, DOOR.x1, HX + T_WALL / 2, 0, CUT)
  wallCap('x', -HZ, -HX - T_WALL / 2, HX + T_WALL / 2, CUT + 0.025)
  wallCap('z', -HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, CUT + 0.025)
  wallCap('z', HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, CUT + 0.025)
  wallCap('x', HZ, -HX - T_WALL / 2, DOOR.x0, CUT + 0.025)
  wallCap('x', HZ, DOOR.x1, HX + T_WALL / 2, CUT + 0.025)
  // honey wainscot band inside (brand colour accent)
  for (const [axis, fixed, a, b, dir] of [['x', -HZ + 0.11, -HX, HX, 1], ['z', -HX + 0.11, -HZ, HZ, 1], ['z', HX - 0.11, -HZ, HZ, -1]]) {
    if (axis === 'x') box(b - a, 0.08, 0.03, P.honey, (a + b) / 2, 0.55, fixed)
    else box(0.03, 0.08, b - a, P.honey, fixed, 0.55, (a + b) / 2)
  }

  // =====================================================================================================
  // 3. UPPER WALLS (lowered on entry) incl. big windows + door frame
  // =====================================================================================================
  const shell = new THREE.Group()
  const upper = new THREE.Group()
  const roofG = new THREE.Group()
  shell.add(upper, roofG)
  building.add(shell)
  const SILL = CUT
  const HEAD = 2.5
  const upperWall = (axis, fixed, from, to, windows, doorGap) => {
    const seg = (a, b, y0, y1, mat = M.wall) => {
      if (b - a < 0.03) return
      wallSlab(axis, fixed, a, b, y0, y1, upper, mat)
    }
    seg(from, to, HEAD, H)
    let cur = from
    const items = [...windows.map((w) => ({ a: w[0], b: w[1], door: false })), ...(doorGap ? [{ a: doorGap[0], b: doorGap[1], door: true }] : [])].sort((p, q) => p.a - q.a)
    for (const it of items) {
      seg(cur, it.a, SILL, HEAD)
      cur = it.b
      const mid = (it.a + it.b) / 2
      const w = it.b - it.a
      const gx = axis === 'x' ? mid : fixed
      const gz = axis === 'x' ? fixed : mid
      if (it.door) {
        // transom above the door: a honeycomb of glass hexagons
        const g = box(axis === 'x' ? w : 0.04, HEAD - 2.25, axis === 'x' ? 0.04 : w, M.glass, gx, (2.25 + HEAD) / 2, gz, upper)
        g.castShadow = false
        glow.push(g)
        box(axis === 'x' ? w + 0.12 : 0.26, 0.1, axis === 'x' ? 0.26 : w + 0.12, M.darkWood, gx, 2.25, gz, upper)
        continue
      }
      const glass = box(axis === 'x' ? w : 0.04, HEAD - SILL, axis === 'x' ? 0.04 : w, M.glass, gx, (SILL + HEAD) / 2, gz, upper)
      glass.castShadow = false
      glow.push(glass)
      for (const [yy, hh] of [[SILL, 0.09], [HEAD, 0.09], [(SILL + HEAD) / 2, 0.06]])
        box(axis === 'x' ? w + 0.1 : 0.28, hh, axis === 'x' ? 0.28 : w + 0.1, M.darkWood, gx, yy, gz, upper)
      for (const mx of [-w / 2, 0, w / 2])
        box(axis === 'x' ? 0.07 : 0.28, HEAD - SILL, axis === 'x' ? 0.28 : 0.07, M.darkWood, axis === 'x' ? gx + mx : gx, (SILL + HEAD) / 2, axis === 'x' ? gz : gz + mx, upper)
    }
    seg(cur, to, SILL, HEAD)
  }
  const ex = HX + T_WALL / 2
  upperWall('x', -HZ, -ex, ex, [[-2.15, -0.85], [1.8, 2.9]])
  upperWall('x', HZ, -ex, ex, [[-3.9, -2.6], [0.9, 2.3], [2.9, 4.1]], [DOOR.x0, DOOR.x1])
  upperWall('z', -HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, [[-3.2, -1.7]])
  upperWall('z', HX, -HZ + T_WALL / 2, HZ - T_WALL / 2, [[-3.1, -1.6], [2.2, 3.2]])
  // timber corner posts + wall-top beam so the cottage reads as framed wood
  for (const [x, z] of [[-HX, -HZ], [HX, -HZ], [-HX, HZ], [HX, HZ]]) box(0.3, H - CUT + 0.05, 0.3, M.darkWood, x, (CUT + H) / 2, z, upper)
  box(W + 0.5, 0.18, 0.3, M.darkWood, 0, H, -HZ, upper)
  box(W + 0.5, 0.18, 0.3, M.darkWood, 0, H, HZ, upper)
  box(0.3, 0.18, D + 0.3, M.darkWood, -HX, H, 0, upper)
  box(0.3, 0.18, D + 0.3, M.darkWood, HX, H, 0, upper)
  // flowering window boxes (outside the lower wall of the windows)
  const flowerBox = (x, z, ry, len) => {
    const g = new THREE.Group()
    g.position.set(x, CUT - 0.02, z)
    g.rotation.y = ry
    upper.add(g)
    box(len, 0.2, 0.22, M.darkWood, 0, 0, 0, g)
    for (let i = 0; i < Math.round(len / 0.22); i++) {
      const bloom = new THREE.Mesh(T(new THREE.SphereGeometry(0.09, 6, 5)), i % 3 ? P.bloomPink : P.bloomOrange)
      bloom.position.set(-len / 2 + 0.12 + i * 0.22, 0.2 + (i % 2) * 0.04, 0)
      g.add(bloom)
      const leaf = new THREE.Mesh(T(new THREE.IcosahedronGeometry(0.1, 0)), P.leaf)
      leaf.position.set(-len / 2 + 0.12 + i * 0.22, 0.1, 0.03)
      g.add(leaf)
    }
  }
  flowerBox(1.6, HZ + 0.18, 0, 1.4)
  flowerBox(-3.25, HZ + 0.18, 0, 1.3)
  flowerBox(HX + 0.18, -2.35, Math.PI / 2, 1.5)
  flowerBox(0, -HZ - 0.18, 0, 1.2)

  // =====================================================================================================
  // 4. ROOF — terracotta/golden clay tiles, same footprint (+ eaves) as the floor plan below
  // =====================================================================================================
  const EAVE = 0.75
  const PITCH = 0.52
  const RISE = HZ * Math.tan(PITCH)
  const halfRoof = HZ + EAVE
  const slabLen = halfRoof / Math.cos(PITCH)
  const roofLen = W + 1.3
  for (const sgn of [-1, 1]) {
    const off = halfRoof / 2
    const slab = add(T(worldBox(roofLen, 0.16, slabLen, 0.9)), P.tile, 0, H + RISE - off * Math.tan(PITCH) + 0.1, sgn * off, roofG)
    slab.rotation.x = sgn * PITCH
    // charcoal fascia along the eave
    const f = box(roofLen, 0.16, 0.08, P.ink, 0, H + RISE - halfRoof * Math.tan(PITCH) + 0.02, sgn * (halfRoof + 0.02), roofG)
    void f
  }
  const ridge = cyl(0.16, 0.16, roofLen + 0.05, M.terracotta, 0, H + RISE + 0.2, 0, roofG, 10)
  ridge.rotation.z = Math.PI / 2
  // gable ends: plank infill + charcoal barge boards
  const gableShape = new THREE.Shape()
  gableShape.moveTo(-HZ - 0.05, 0)
  gableShape.lineTo(HZ + 0.05, 0)
  gableShape.lineTo(0, RISE + 0.02)
  gableShape.closePath()
  const gableGeo = T(new THREE.ShapeGeometry(gableShape))
  for (const sgn of [-1, 1]) {
    const g = add(gableGeo, M.wall, sgn * (HX + 0.02), H, 0, roofG)
    g.rotation.y = sgn * Math.PI / 2
    // vertical battens
    for (let i = -3; i <= 3; i++) {
      const bx = sgn * (HX + 0.05)
      const hh = (RISE * (1 - Math.abs(i) / 3.4)) * 0.92
      if (hh > 0.1) box(0.03, hh, 0.06, P.honeyDeep, bx, H + hh / 2, i * 0.5, roofG)
    }
  }
  // hung roof sign on the +x gable (what you see from the island view) — exactly "RellyBee" / "Creative Studio"
  const signS = signTexture()
  const signMapMat = keep(new THREE.MeshStandardMaterial({ map: keep(signS.texture), roughness: 0.7, emissive: 0xffffff, emissiveMap: signS.texture, emissiveIntensity: 0 }))
  const gableSign = (x, ry) => {
    const g = new THREE.Group()
    g.position.set(x, H + 0.62, 0)
    g.rotation.y = ry
    roofG.add(g)
    box(2.3, 0.86, 0.1, P.ink, 0, 0, 0, g)
    add(T(new THREE.PlaneGeometry(2.2, 0.78)), signMapMat, 0, 0, 0.056, g, false)
    // honey bee perched on the corner of the board
    const bee = makeBee(0.9)
    bee.position.set(1.0, 0.5, 0.1)
    g.add(bee)
  }
  gableSign(HX + 0.12, Math.PI / 2)
  gableSign(-HX - 0.12, -Math.PI / 2)

  // weather-vane bee on the ridge
  const vane = new THREE.Group()
  vane.position.set(0, H + RISE + 0.45, 0)
  roofG.add(vane)
  cyl(0.02, 0.02, 0.7, M.metal, 0, 0, 0, vane, 5)
  const vBee = makeBee(1.6)
  vBee.position.set(0, 0.55, 0)
  vane.add(vBee)

  function makeBee(s = 1) {
    const g = new THREE.Group()
    const body = new THREE.Mesh(T(new THREE.SphereGeometry(0.1, 12, 8)), P.honey)
    body.scale.set(1.45, 1, 1)
    g.add(body)
    for (const x of [-0.03, 0.045]) {
      const stripe = new THREE.Mesh(T(new THREE.TorusGeometry(0.085, 0.017, 6, 14)), P.ink)
      stripe.rotation.y = Math.PI / 2
      stripe.position.x = x
      g.add(stripe)
    }
    const head = new THREE.Mesh(T(new THREE.SphereGeometry(0.058, 8, 6)), P.ink)
    head.position.x = 0.16
    g.add(head)
    for (const z of [-1, 1]) {
      const w = new THREE.Mesh(T(new THREE.CircleGeometry(0.075, 8)), P.wing)
      w.scale.set(1.2, 1, 1)
      w.position.set(-0.01, 0.1, z * 0.08)
      w.rotation.set(z * 0.6, 0, 0.5)
      g.add(w)
    }
    g.scale.setScalar(s)
    return g
  }

  // =====================================================================================================
  // 5. PORCH FURNISHING (veranda posts + lean-to roof, lamps, camera, clapperboard, vines)
  // =====================================================================================================
  const porch = new THREE.Group()
  building.add(porch)
  const PZ = HZ + PORCH_D - 0.15
  const postXs = [-HX - 0.1, -2.4, 1.2, 3.1, HX + 0.1]
  for (const x of postXs) box(0.16, 2.5, 0.16, M.darkWood, x, 1.25, PZ, porch)
  box(W + 0.7, 0.16, 0.2, M.darkWood, 0, 2.5, PZ, porch)
  const lean = add(T(worldBox(W + 0.9, 0.12, PORCH_D + 0.5, 0.9)), P.tile, 0, 2.95, HZ + PORCH_D / 2 - 0.05, porch)
  lean.rotation.x = 0.22
  // railing (gap for the door/steps)
  const rail = (x0, x1) => {
    box(x1 - x0, 0.07, 0.07, M.darkWood, (x0 + x1) / 2, 0.95, PZ, porch)
    for (let x = x0 + 0.2; x < x1; x += 0.45) box(0.04, 0.85, 0.04, M.darkWood, x, 0.5, PZ, porch)
  }
  rail(-HX - 0.1, -1.4)
  rail(0.7, HX + 0.1)
  // hanging warm lamps on the porch beam
  const hang = (x, y) => {
    cyl(0.006, 0.006, 0.5, M.metal, x, y + 0.25, PZ, porch, 4)
    const shade = add(T(new THREE.ConeGeometry(0.17, 0.2, 10, 1, true)), P.honey, x, y, PZ, porch)
    shade.material = P.honey
    const bulb = add(T(new THREE.SphereGeometry(0.07, 8, 6)), P.lamp, x, y - 0.04, PZ, porch, false)
    glow.push(bulb)
  }
  hang(-1.5, 2.1)
  hang(1.5, 2.1)
  hang(-3.4, 2.1)
  hang(3.5, 2.1)
  // vintage movie camera on a tripod (porch, left of the door)
  {
    const g = new THREE.Group()
    g.position.set(-2.1, 0, HZ + 1.0)
    g.rotation.y = 0.5
    porch.add(g)
    for (const a of [0, 2.1, 4.2]) {
      const leg = cyl(0.018, 0.012, 1.25, M.darkWood, Math.cos(a) * 0.22, 0.6, Math.sin(a) * 0.22, g, 5)
      leg.rotation.set(Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22)
    }
    box(0.18, 0.06, 0.18, M.metal, 0, 1.22, 0, g)
    box(0.34, 0.26, 0.2, P.ink, 0, 1.42, 0, g)
    box(0.36, 0.04, 0.22, P.honey, 0, 1.56, 0, g)
    for (const [x, y] of [[-0.06, 1.69], [0.1, 1.69]]) {
      const r = cyl(0.11, 0.11, 0.05, P.ink, x, y, 0, g, 16)
      r.rotation.x = Math.PI / 2
      cyl(0.04, 0.04, 0.056, M.brass, x, y, 0, g, 8).rotation.x = Math.PI / 2
    }
    const lens = cyl(0.07, 0.085, 0.22, M.metal, 0.28, 1.42, 0, g, 12)
    lens.rotation.z = Math.PI / 2
    cyl(0.062, 0.062, 0.02, M.glass, 0.4, 1.42, 0, g, 12).rotation.z = Math.PI / 2
  }
  // clapperboard on the wall beside the door
  {
    const g = new THREE.Group()
    g.position.set(1.0, 1.6, HZ + 0.16)
    g.rotation.z = -0.08
    porch.add(g)
    box(0.5, 0.36, 0.04, P.ink, 0, 0, 0, g)
    const cm = staticTex(canvasScreen(256, 180, (ctx, w, h) => {
      ctx.fillStyle = BRAND.charcoal; ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = BRAND.cream; ctx.lineWidth = 2
      ctx.font = '16px "Segoe UI", sans-serif'; ctx.fillStyle = BRAND.cream
      ;['PROD  RellyBee', 'SCENE  01', 'TAKE   01', 'DIR    Rex'].forEach((t, i) => { ctx.fillText(t, 14, 36 + i * 34); ctx.beginPath(); ctx.moveTo(10, 46 + i * 34); ctx.lineTo(w - 10, 46 + i * 34); ctx.stroke() })
    }))
    planeOf(cm, 0.46, 0.32, 0, 0, 0.023, 0, g)
    const arm = new THREE.Group()
    arm.position.set(-0.25, 0.2, 0.03)
    arm.rotation.z = 0.32
    g.add(arm)
    box(0.5, 0.07, 0.04, P.ink, 0.25, 0, 0, arm)
    for (let i = 0; i < 5; i++) box(0.06, 0.075, 0.045, P.honey, 0.07 + i * 0.1, 0, 0, arm).rotation.z = 0.5
    box(0.5, 0.07, 0.04, P.ink, 0.25, 0.0, 0, g).position.set(0, 0.18, 0)
  }
  // flowering vines (bougainvillea) climbing the porch posts and along the beam (instanced)
  {
    const leafGeo = T(new THREE.IcosahedronGeometry(0.09, 0))
    const bloomGeo = T(new THREE.SphereGeometry(0.06, 6, 5))
    const pinks = [new THREE.Color('#e0407a'), new THREE.Color('#ff7aa8'), new THREE.Color('#ff8a2a')]
    const spots = []
    for (const x of [-HX - 0.1, -2.4, 3.1, HX + 0.1])
      for (let k = 0; k < 16; k++) spots.push([x + Math.cos(k * 1.9) * 0.1, 0.2 + k * 0.15, PZ + Math.sin(k * 1.9) * 0.1, k % 3 === 0])
    for (let x = -HX; x < HX; x += 0.28) spots.push([x + range(-0.05, 0.05), 2.38 + range(-0.1, 0.05), PZ + range(-0.08, 0.08), rand() > 0.4])
    for (const [x, y, z, bloom] of spots) {
      vineLeaves.push(m4(x, y, z, 0, 0, 0, range(0.9, 1.6)))
      if (bloom) vineBlooms.push([m4(x + range(-0.06, 0.06), y + range(-0.04, 0.06), z + 0.05, 0, 0, 0, range(0.8, 1.4)), pinks[Math.floor(rand() * 3)]])
    }
    const lim = new THREE.InstancedMesh(leafGeo, P.leaf, vineLeaves.length)
    vineLeaves.forEach((m, i) => lim.setMatrixAt(i, m))
    lim.castShadow = true
    porch.add(lim)
    const bim = new THREE.InstancedMesh(bloomGeo, M.flower, vineBlooms.length)
    vineBlooms.forEach(([m, c], i) => (bim.setMatrixAt(i, m), bim.setColorAt(i, c)))
    porch.add(bim)
  }
  // entrance door with a swinging leaf (animated by setDoor)
  const doorPivot = new THREE.Group()
  doorPivot.position.set(DOOR.x0, 0, HZ)
  building.add(doorPivot)
  {
    const dw = DOOR.x1 - DOOR.x0
    box(dw - 0.04, 2.2, 0.06, M.honey, (dw - 0.04) / 2 + 0.02, 1.1, 0, doorPivot)
    box(0.5, 0.9, 0.07, M.glass, dw / 2, 1.55, 0, doorPivot)
    for (const y of [0.5, 1.0]) box(dw - 0.2, 0.05, 0.08, M.darkWood, dw / 2, y, 0, doorPivot)
    add(T(new THREE.SphereGeometry(0.04, 8, 6)), M.brass, dw - 0.12, 1.05, 0.07, doorPivot)
  }
  for (const x of [DOOR.x0 - 0.06, DOOR.x1 + 0.06]) box(0.12, 2.3, 0.28, M.darkWood, x, 1.15, HZ)
  box(DOOR.x1 - DOOR.x0 + 0.3, 0.14, 0.28, M.darkWood, DOOR_CX, 2.27, HZ)
  const doorHit = add(T(new THREE.PlaneGeometry(1.5, 2.3)), keep(new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })), DOOR_CX, 1.15, HZ + 0.9, building, false)
  doorHit.userData.hit = 'rb-door'
  hits.push(doorHit)
  // the same board hung from the porch beam, centred over the door (above head height)
  {
    const g = new THREE.Group()
    g.position.set(DOOR_CX, 2.18, PZ + 0.1)
    porch.add(g)
    box(1.62, 0.6, 0.06, P.ink, 0, 0, 0, g)
    add(T(new THREE.PlaneGeometry(1.54, 0.54)), signMapMat, 0, 0, 0.034, g, false)
    for (const sx of [-0.6, 0.6]) cyl(0.008, 0.008, 0.32, M.metal, sx, 0.46, 0, g, 4)
    const bee = makeBee(0.6)
    bee.position.set(0.78, 0.36, 0.05)
    g.add(bee)
  }

  // =====================================================================================================
  // 6. LIGHTS (two only — intensity follows the Indian day/night state)
  // =====================================================================================================
  const lights = [
    [-1.6, 2.3, -0.8, 0xffc98a],
    [2.6, 2.2, 0.6, 0xffb673],
  ].map(([x, y, z, c]) => {
    const l = new THREE.PointLight(c, 0, 12, 1.4)
    l.position.set(x, y, z)
    building.add(l)
    return l
  })
  const doorLight = new THREE.PointLight(0xffc27a, 0, 7, 1.6)
  doorLight.position.set(DOOR_CX, 2.2, HZ + 1.1)
  building.add(doorLight)

  // =====================================================================================================
  // 7. CAMPUS: pathway, garden, benches, lanterns, signposts, outdoor cinema
  // =====================================================================================================
  const plank = T(new THREE.BoxGeometry(1, 0.06, 1))
  const walk = (pts, width = 1.5) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, z0] = pts[i]
      const [x1, z1] = pts[i + 1]
      const len = Math.hypot(x1 - x0, z1 - z0)
      const n = Math.ceil(len / 0.55)
      const ang = Math.atan2(x1 - x0, z1 - z0)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        const x = x0 + (x1 - x0) * t
        const z = z0 + (z1 - z0) * t
        batch.add('rbPlank', plank, M.deck, m4(x, officeGroundY(x, z) + 0.055, z, 0, ang, 0, width, 1, len / n + 0.02))
      }
      // side rails of darker wood
      for (const s of [-1, 1]) {
        const cx = (x0 + x1) / 2 + Math.cos(ang) * s * (width / 2)
        const cz = (z0 + z1) / 2 - Math.sin(ang) * s * (width / 2)
        batch.add('rbPlankEdge', plank, M.darkWood, m4(cx, officeGroundY(cx, cz) + 0.06, cz, 0, ang, 0, 0.1, 1.4, len))
      }
    }
  }
  // Main office front trail → porch steps; porch → north boardwalk → plaza → cinema / beach
  walk([[-0.9, 15.5], [3.3, 15.5]])
  walk([[3.0, 15.5], [3.0, 10.7]], 1.4)
  walk([[3.0, 10.7], [13.4, 10.7]], 1.4)
  walk([[13.4, 10.7], [14.6, 13.0]], 1.4)
  walk([[14.6, 13.0], [16.6, 13.4], [16.6, 18.5]], 1.4)
  walk([[14.6, 13.0], [21.0, 11.0], [22.2, 8.9]], 1.4)
  // connection from the main-office porch trail (-1.8, 9.2…) to the boardwalk
  walk([[-1.8, 11.2], [-1.2, 15.5]], 1.3)

  // lanterns along the walkways (the shared M.glow follows lamps → also lit at night)
  for (const [x, z] of [[1.7, 14.6], [3.8, 11.5], [7.0, 10.0], [11.0, 10.0], [14.2, 11.9], [15.4, 15.4], [15.4, 18.7], [18.2, 12.1], [21.2, 10.0], [-0.4, 14.5]]) {
    const gy = officeGroundY(x, z)
    box(0.1, 1.5, 0.1, M.darkWood, x, gy + 0.75, z, campus)
    lantern(campus, x, gy + 1.62, z, 0.75)
  }
  // benches
  const bench = (x, z, ry) => {
    const g = new THREE.Group()
    g.position.set(x, officeGroundY(x, z), z)
    g.rotation.y = ry
    campus.add(g)
    box(1.6, 0.08, 0.5, M.honey, 0, 0.46, 0, g)
    box(1.6, 0.5, 0.06, M.honey, 0, 0.78, -0.24, g).rotation.x = -0.12
    for (const sx of [-0.7, 0.7]) box(0.08, 0.46, 0.46, M.darkWood, sx, 0.23, 0, g)
  }
  bench(2.2, 13.2, -Math.PI / 2 + 0.2)
  bench(9.0, 9.6, 0)
  bench(18.0, 10.0, 0.4)
  bench(1.8, 17.8, -Math.PI / 2)
  // directional signpost at the trail junction
  {
    const [sx, sz] = CAMPUS.signpost
    const gy = officeGroundY(sx, sz)
    box(0.16, 3.0, 0.16, M.darkWood, sx, gy + 1.5, sz, campus)
    ;[['RellyBee Studio', 'Creative Studio', -1.45], ['Outdoor Cinema', '', 0.55], ['Beach & Chill', '', 0.2], ['Vedaverse Office', 'Main Office', 1.85]].forEach(([t, sub, ry], i) => {
      const map = keep(arrowBoard(t, sub))
      const mat = keep(new THREE.MeshStandardMaterial({ map, roughness: 0.8 }))
      const g = new THREE.Group()
      g.position.set(sx, gy + 2.7 - i * 0.46, sz)
      g.rotation.y = ry
      campus.add(g)
      box(1.35, 0.34, 0.06, M.honey, 0.62, 0, 0, g)
      const a = add(T(new THREE.PlaneGeometry(1.3, 0.3)), mat, 0.62, 0, 0.034, g, false)
      const b = add(a.geometry, mat, 0.62, 0, -0.034, g, false)
      b.rotation.y = Math.PI
    })
    add(T(new THREE.SphereGeometry(0.12, 8, 6)), P.honey, sx, gy + 3.05, sz, campus)
  }
  // freestanding board by the path facing the trail ("RellyBee" / "Creative Studio")
  {
    const g = new THREE.Group()
    g.position.set(1.3, officeGroundY(1.3, 17.3), 17.3)
    g.rotation.y = -Math.PI / 2 - 0.35
    campus.add(g)
    for (const sx of [-1.0, 1.0]) box(0.12, 1.9, 0.12, M.darkWood, sx, 0.95, 0, g)
    box(2.4, 0.9, 0.1, P.ink, 0, 1.55, 0, g)
    for (const sgn of [-1, 1]) add(T(new THREE.PlaneGeometry(2.3, 0.82)), signMapMat, 0, 1.55, sgn * 0.056, g, false).rotation.y = sgn > 0 ? 0 : Math.PI
  }

  // garden: tropical plants, flowers, coconut trees (kept off the footprint, porch and walkways)
  {
    const bushGeo = T(new THREE.IcosahedronGeometry(1, 1))
    const greens = ['#2f6f2a', '#3c8a34', '#4f9d3a', '#2a5e2a'].map((c) => new THREE.Color(c))
    const blooms = ['#e0407a', '#ff8a2a', '#f6cf62', '#f4ead2'].map((c) => new THREE.Color(c))
    const flowerGeo = T(new THREE.SphereGeometry(0.07, 6, 5))
    const f = CAMPUS.footprint
    const free = (x, z) =>
      !(x > f.x0 - 0.4 && x < f.x1 && z > f.z0 && z < f.z1) &&
      !(Math.abs(z - 15.5) < 1.1 && x < 4) &&
      !(Math.abs(z - 10.7) < 1.1 && x > 2.2 && x < 14.4) &&
      !(x > 15 && x < 18.2 && z > 12.5 && z < 19.2) &&
      !(x > 12.5 && x < 15.6 && z > 12 && z < 20) &&
      !(x > 13 && x < 22.8 && z > 8 && z < 13.8 && Math.abs(z - (11 + (x - 14.6) * -0.3)) < 1.2)
    const shrub = (x, z, s = 1) => {
      if (!free(x, z)) return
      const y = officeGroundY(x, z)
      for (let i = 0; i < 3; i++) {
        const r = s * range(0.4, 0.7)
        batch.add('rbBush', bushGeo, M.leaf, m4(x + range(-0.45, 0.45) * s, y + r * 0.4, z + range(-0.45, 0.45) * s, 0, rand() * 6, 0, r, r * 0.75, r), greens[Math.floor(rand() * 4)])
      }
      for (let i = 0; i < 5; i++) batch.add('rbFlower', flowerGeo, M.flower, m4(x + range(-0.7, 0.7) * s, y + range(0.4, 0.95) * s, z + range(-0.7, 0.7) * s, 0, 0, 0, 1.3 * s), blooms[Math.floor(rand() * 4)])
    }
    for (let i = 0; i < 30; i++) shrub(range(2.2, 16), range(8.8, 22.5), range(0.7, 1.2))
    for (const [x, z] of [[4.2, 21.5], [6.5, 22.0], [9, 22.3], [11.5, 22.0], [13.2, 21.5], [4.0, 9.2], [12.2, 9.4]]) shrub(x, z, 1.0)
    // large leaf plants (birds-of-paradise style): tall instanced fronds
    for (let i = 0; i < 9; i++) {
      const x = range(3.2, 13.5)
      const z = i % 2 ? range(21.6, 22.6) : range(9.0, 9.8)
      if (!free(x, z)) continue
      for (let k = 0; k < 5; k++) ferns.push(new THREE.Matrix4().makeTranslation(x, officeGroundY(x, z), z).multiply(new THREE.Matrix4().makeRotationY(k * 1.26 + rand())).multiply(new THREE.Matrix4().makeRotationZ(range(0.25, 0.6))).multiply(new THREE.Matrix4().makeScale(0.55, 0.55, 0.55)))
    }
  }
  const palms = createPalms(campus, batch, [
    [3.0, 20.4, 8.5, 0.4, 1.5],
    [13.6, 21.2, 9.5, 1.9, 1.7],
    [20.6, 17.4, 9.0, 2.4, 1.8],
    [14.2, 20.2, 7.5, 1.0, 1.3, 0.9],
  ], officeGroundY)

  // outdoor cinema
  const cinemaMat = {}
  {
    const { cx, cz, screenW, screenH, seatX } = CAMPUS.cinema
    const g = new THREE.Group()
    g.position.set(cx, officeGroundY(cx, cz), cz)
    campus.add(g)
    // base platform + screen frame (faces +x)
    box(0.9, 0.12, screenW + 1.2, M.deck, 0, 0.06, 0, g)
    box(0.18, 0.14, screenW + 0.4, M.darkWood, 0, 0.18, 0, g)
    for (const sz of [-1, 1]) box(0.18, screenH + 1.1, 0.18, M.darkWood, 0, (screenH + 1.1) / 2 + 0.1, sz * (screenW / 2 + 0.12), g)
    box(0.2, 0.2, screenW + 0.55, M.darkWood, 0, screenH + 1.2, 0, g)
    box(0.12, screenH + 0.1, screenW + 0.1, P.ink, 0.06, 1.55 + screenH / 2 - 0.5, 0, g)
    const screenTex = tex('cinema', 640, 360, (ctx, w, h, st, t) => drawTheatre(ctx, w, h, st, t))
    const sm = planeOf(screenTex, screenW, screenH, 0.13, 1.5 + screenH / 2 - 0.5, 0, Math.PI / 2, g, true)
    cinemaMat.screen = sm
    // wooden stand-by bee on the frame
    const bee = makeBee(1.4)
    bee.position.set(0.18, screenH + 1.55, screenW / 2 - 0.3)
    g.add(bee)
    // benches + log seats in two rows facing the screen (−x)
    for (const x of seatX) for (const z of [-1.6, 0, 1.6]) {
      const lx = x - cx
      box(0.55, 0.08, 1.25, M.honey, lx, 0.46, z, g)
      box(0.08, 0.5, 1.25, M.honey, lx + 0.26, 0.78, z, g).rotation.z = 0.12
      for (const sz of [-0.5, 0.5]) box(0.5, 0.44, 0.07, M.darkWood, lx, 0.22, z + sz, g)
    }
    // projector on a wooden post at the back, beam cone toward the screen
    const px = 21.1 - cx
    box(0.14, 1.4, 0.14, M.darkWood, px, 0.7, 0, g)
    box(0.5, 0.2, 0.3, P.ink, px, 1.5, 0, g)
    const lensCin = cyl(0.07, 0.07, 0.1, M.metal, px - 0.3, 1.5, 0, g, 10)
    lensCin.rotation.z = Math.PI / 2
    const beam = add(T(new THREE.ConeGeometry(2.4, px - 0.5, 20, 1, true)), P.beam, px / 2 - 0.1, 1.5, 0, g, false)
    beam.rotation.z = Math.PI / 2
    beam.scale.set(1, 1, 1)
    cinemaMat.beam = beam
    // popcorn cart
    box(0.9, 0.7, 0.6, M.honey, 3.6, 0.35 + 0.1, 3.5, g)
    box(1.0, 0.06, 0.7, P.ink, 3.6, 0.78, 3.5, g)
    // speakers
    for (const sz of [-1, 1]) box(0.3, 0.5, 0.25, P.ink, 0.0, 0.35, sz * (screenW / 2 + 0.9), g)
    // string lights above the seating
    for (let i = 0; i < 9; i++) {
      const bulb = add(T(new THREE.SphereGeometry(0.06, 6, 5)), P.lamp, 3.4 - i * 0.0, 3.2 - Math.sin((i / 8) * Math.PI) * -0.0 - 0.15 * Math.sin((i / 8) * Math.PI), -3.2 + i * 0.8, g, false)
      glow.push(bulb)
    }
  }

  // =====================================================================================================
  // finalize exterior instancing
  // =====================================================================================================
  batch.build(campus)
  const fernIM = new THREE.InstancedMesh(frondGeometry(), M.frond, Math.max(1, ferns.length))
  ferns.forEach((m, i) => fernIM.setMatrixAt(i, m))
  fernIM.count = ferns.length
  fernIM.castShadow = fernIM.receiveShadow = true
  campus.add(fernIM)

  // =====================================================================================================
  // INTERIOR (lazy)
  // =====================================================================================================
  let interiorBuilt = false
  const iferns = []
  function ensureInterior() {
    if (interiorBuilt) return
    interiorBuilt = true
    buildInterior()
  }

  function buildInterior() {
    const I = interior
    const ib = (w, h, d, mat, x, y, z, parent = I) => box(w, h, d, mat, x, y, z, parent)
    const irb = (w, h, d, mat, x, y, z, parent = I, r = 0.03) => rbox(w, h, d, mat, x, y, z, parent, r)
    const face = (heading, group) => (group.rotation.y = heading)

    // ---- rugs
    const rug = planeOf(keep(rugTexture()), 3.4, 2.7, -0.5, 0.012, 0.3, 0, I)
    rug.rotation.set(-Math.PI / 2, 0, 0)
    ;(() => {
      const r2 = add(T(new THREE.PlaneGeometry(3.0, 3.4)), keep(new THREE.MeshStandardMaterial({ color: 0x2a2b31, roughness: 1 })), 2.7, 0.011, 0.55, I, false)
      r2.rotation.x = -Math.PI / 2
    })()
    // theatre floor LED strips
    for (const x of [1.45, 3.55]) ib(0.03, 0.02, 3.1, P.stripLed, x, 0.03, 0.55)

    // ---- generic furniture
    const chair = (x, z, heading, mat = P.ink, wood = M.honey) => {
      const g = new THREE.Group()
      g.position.set(x, 0, z)
      g.rotation.y = heading
      I.add(g)
      cyl(0.04, 0.04, 0.3, M.metal, 0, 0.2, 0, g, 6)
      for (let i = 0; i < 5; i++) irb(0.3, 0.025, 0.04, M.metal, Math.cos(i * 1.2566) * 0.14, 0.05, Math.sin(i * 1.2566) * 0.14, g).rotation.y = -i * 1.2566
      irb(0.48, 0.08, 0.46, mat, 0, 0.42, 0, g, 0.03)
      irb(0.46, 0.5, 0.07, mat, 0, 0.72, -0.2, g, 0.03).rotation.x = -0.08
      box(0.5, 0.03, 0.5, wood, 0, 0.39, 0, g)
      return g
    }
    const desk = (x, z, w, d, heading = 0) => {
      const g = new THREE.Group()
      g.position.set(x, 0, z)
      g.rotation.y = heading
      I.add(g)
      irb(w, 0.05, d, M.honey, 0, 0.74, 0, g, 0.015)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.72, 0.05, M.darkWood, sx * (w / 2 - 0.06), 0.36, sz * (d / 2 - 0.06), g)
      irb(0.4, 0.5, d - 0.1, M.darkWood, w / 2 - 0.25, 0.46, 0, g)
      for (const dy of [0.32, 0.5, 0.68]) box(0.01, 0.1, d - 0.2, M.brass, w / 2 - 0.045, dy - 0.04, 0, g)
      return g
    }
    const monitor = (parent, x, y, z, w, h, heading, name) => {
      const g = new THREE.Group()
      g.position.set(x, y, z)
      g.rotation.y = heading
      parent.add(g)
      irb(w + 0.04, h + 0.04, 0.035, P.ink, 0, 0, 0, g, 0.01)
      cyl(0.03, 0.03, 0.18, M.metal, 0, -h / 2 - 0.07, -0.02, g, 6)
      irb(0.24, 0.015, 0.16, M.metal, 0, -h / 2 - 0.16, -0.02, g, 0.005)
      let mat = P.screenOff
      if (name) {
        mat = keep(new THREE.MeshBasicMaterial({ map: screens[name].texture, toneMapped: false }))
      }
      add(T(new THREE.PlaneGeometry(w, h)), mat, 0, 0, 0.0185, g, false)
      return g
    }
    const keyboard = (parent, x, y, z, heading = 0) => {
      const g = new THREE.Group()
      g.position.set(x, y, z)
      g.rotation.y = heading
      parent.add(g)
      irb(0.42, 0.018, 0.14, P.inkSoft, 0, 0, 0, g, 0.006)
      irb(0.06, 0.02, 0.1, P.inkSoft, 0.34, 0, 0.02, g, 0.008)
      return g
    }
    const lampDesk = (parent, x, z, y = 0.77, heading = 0) => {
      const g = new THREE.Group()
      g.position.set(x, y, z)
      g.rotation.y = heading
      parent.add(g)
      cyl(0.07, 0.08, 0.02, M.metal, 0, 0, 0, g, 12)
      cyl(0.01, 0.01, 0.34, M.metal, 0, 0.17, 0, g, 5)
      const arm = cyl(0.01, 0.01, 0.28, M.metal, 0.1, 0.35, 0, g, 5)
      arm.rotation.z = -1.1
      const head = add(T(new THREE.ConeGeometry(0.09, 0.12, 12, 1, true)), P.honey, 0.22, 0.42, 0, g)
      head.rotation.z = 0.6
      const bulb = add(T(new THREE.SphereGeometry(0.035, 8, 6)), P.lamp, 0.24, 0.39, 0, g, false)
      glow.push(bulb)
    }
    const nameplateAt = (agent, x, y, z, heading) => {
      const map = keep(nameplate(agent.name, agent.role, agent.color))
      const g = new THREE.Group()
      g.position.set(x, y, z)
      g.rotation.y = heading
      I.add(g)
      const m = add(T(new THREE.BoxGeometry(0.22, 0.07, 0.025)), keep(new THREE.MeshStandardMaterial({ map, roughness: 0.5 })), 0, 0.035, 0, g, false)
      m.rotation.x = -0.45
      m.position.y = 0.04
    }
    const paperStack = (parent, x, y, z, n = 3, rot = 0) => {
      for (let i = 0; i < n; i++) irb(0.2, 0.006, 0.28, P.paper, x, y + i * 0.007, z, parent, 0.002).rotation.y = rot + i * 0.12
    }
    const mug = (parent, x, y, z, mat = M.ceramic) => cyl(0.035, 0.03, 0.08, mat, x, y + 0.04, z, parent, 10)

    // ---- shared structure: desks and chairs per agent (north wall row)
    const A = STUDIO_AGENTS
    const northDesk = (id, w = 1.4) => {
      const a = A[id]
      desk(a.desk[0], a.desk[1], w, 0.8)
      chair(a.chair[0], a.chair[1], 0, id === 'rb_luna' ? M.fabricRust : P.ink)
      return a
    }

    // ================= A. CREATIVE DIRECTOR (Rex) & RESEARCH (Ivy)
    {
      const rex = northDesk('rb_rex')
      const ivy = northDesk('rb_ivy')
      tex('director', 480, 300, (ctx, w, h, st) => drawDirector(ctx, w, h, st))
      monitor(I, rex.desk[0] - 0.3, 1.08, rex.desk[1] - 0.2, 0.62, 0.38, 0, 'director')
      monitor(I, rex.desk[0] + 0.42, 1.06, rex.desk[1] - 0.2, 0.42, 0.3, -0.35, null)
      keyboard(I, rex.desk[0] - 0.2, 0.775, rex.desk[1] + 0.12)
      nameplateAt(rex, rex.desk[0] + 0.5, 0.765, rex.desk[1] + 0.3, 0)
      lampDesk(I, rex.desk[0] + 0.55, rex.desk[1] - 0.15, 0.77, 0)
      paperStack(I, rex.desk[0] - 0.55, 0.77, rex.desk[1] + 0.05, 4, 0.3)
      mug(I, rex.desk[0] + 0.1, 0.765, rex.desk[1] + 0.3)
      // small clapperboard on the director's desk
      irb(0.14, 0.1, 0.012, P.ink, rex.desk[0] + 0.3, 0.83, rex.desk[1] + 0.28, I).rotation.y = 0.5
      // Ivy: laptop + reference stacks, magnifier, notebook
      irb(0.34, 0.012, 0.23, P.inkSoft, ivy.desk[0] - 0.1, 0.77, ivy.desk[1] + 0.08, I)
      const lid = irb(0.34, 0.22, 0.01, P.inkSoft, ivy.desk[0] - 0.1, 0.88, ivy.desk[1] - 0.04, I)
      lid.rotation.x = -0.15
      paperStack(I, ivy.desk[0] + 0.42, 0.77, ivy.desk[1] + 0.05, 5, 0.1)
      paperStack(I, ivy.desk[0] - 0.55, 0.77, ivy.desk[1] + 0.2, 3, -0.4)
      nameplateAt(ivy, ivy.desk[0] + 0.5, 0.765, ivy.desk[1] + 0.3, 0)
      // film reels on a research shelf above Ivy's desk
      box(1.0, 0.04, 0.22, M.darkWood, ivy.desk[0], 2.55, -HZ + 0.14)
      for (let i = 0; i < 4; i++) {
        const reel = cyl(0.11, 0.11, 0.035, P.ink, ivy.desk[0] - 0.36 + i * 0.24, 2.7, -HZ + 0.16, I, 16)
        reel.rotation.x = Math.PI / 2
      }
      // movie reference board over Rex: cork + original posters + string
      const cork = keep(new THREE.MeshStandardMaterial({ color: 0xb98b55, roughness: 1 }))
      add(T(new THREE.BoxGeometry(1.35, 1.0, 0.04)), cork, A.rb_rex.desk[0], 1.85, -HZ + 0.13, I)
      box(1.43, 0.05, 0.05, M.darkWood, A.rb_rex.desk[0], 2.37, -HZ + 0.14)
      box(1.43, 0.05, 0.05, M.darkWood, A.rb_rex.desk[0], 1.33, -HZ + 0.14)
      for (let i = 0; i < 3; i++) planeOf(staticTex(posterTexture(i)), 0.38, 0.55, A.rb_rex.desk[0] - 0.43 + i * 0.43, 1.85 + (i % 2) * 0.1, -HZ + 0.16, 0, I)
      // calendar next to it
      const cal = staticTex(canvasScreen(200, 260, (ctx, w, h) => {
        ctx.fillStyle = BRAND.cream; ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = BRAND.honey; ctx.fillRect(0, 0, w, 52)
        ctx.fillStyle = BRAND.charcoal; ctx.font = '700 30px sans-serif'; ctx.fillText('SHOOT', 54, 38)
        ctx.font = '16px sans-serif'
        for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) ctx.fillText(String(r * 7 + c + 1), 10 + c * 26, 80 + r * 34)
      }))
      planeOf(cal, 0.34, 0.44, A.rb_rex.desk[0] + 1.0, 1.9, -HZ + 0.13, 0, I)
      // Ivy window: nothing on the wall (window above); research strings board stands on the desk
    }

    // ================= bookshelf west wall (north corner) — instanced books
    {
      const sx = -HX + 0.2
      const g = new THREE.Group()
      g.position.set(sx, 0, -3.05)
      g.rotation.y = Math.PI / 2
      I.add(g)
      irb(0.9, 2.1, 0.32, M.darkWood, 0, 1.05, 0, g, 0.02)
      const cols = [BRAND.honey, BRAND.charcoal, '#8f6cc4', '#3f9e86', '#e2587a', '#3d72d6', BRAND.cream].map((c) => new THREE.Color(c))
      for (let sh = 0; sh < 5; sh++) {
        box(0.86, 0.03, 0.3, M.honey, 0, 0.18 + sh * 0.42, 0, g)
        for (let bx = -0.38; bx < 0.38; bx += 0.052) bookLocal.push({ g, s: sh, bx, hgt: range(0.8, 1.15), c: cols[Math.floor(rand() * 7)] })
      }
    }

    // ================= B. SCRIPTWRITING (Luna)
    {
      const luna = northDesk('rb_luna')
      const [dx, dz] = luna.desk
      irb(0.34, 0.012, 0.23, P.inkSoft, dx - 0.15, 0.77, dz + 0.1, I)
      const lid = irb(0.34, 0.22, 0.01, P.inkSoft, dx - 0.15, 0.88, dz - 0.02, I)
      lid.rotation.x = -0.15
      // notebooks + pencils + script pages
      for (let i = 0; i < 3; i++) irb(0.17, 0.02, 0.23, [P.honey, P.ink, M.fabricTeal][i], dx + 0.35, 0.775 + i * 0.02, dz + 0.1, I).rotation.y = i * 0.3
      for (let i = 0; i < 4; i++) cyl(0.006, 0.006, 0.17, [P.honey, P.ink][i % 2], dx + 0.5 + i * 0.015, 0.8, dz - 0.15, I, 5).rotation.z = Math.PI / 2 + i * 0.1
      paperStack(I, dx - 0.5, 0.77, dz + 0.15, 6, 0.2)
      lampDesk(I, dx + 0.55, dz - 0.18, 0.77, 0.4)
      nameplateAt(luna, dx + 0.1, 0.765, dz + 0.31, 0)
      // storyboard wall (original sketch frames) + pinned script pages
      planeOf(staticTex(storyboardTexture()), 1.35, 0.68, dx + 0.2, 1.9, -HZ + 0.125, 0, I)
      box(1.43, 0.04, 0.05, M.darkWood, dx + 0.2, 2.27, -HZ + 0.13)
      box(1.43, 0.04, 0.05, M.darkWood, dx + 0.2, 1.53, -HZ + 0.13)
      for (let i = 0; i < 3; i++) irb(0.2, 0.28, 0.006, P.paper, dx - 0.4 + i * 0.4, 1.34 - 0.02, -HZ + 0.12, I, 0.002).rotation.z = (i - 1) * 0.06
    }

    // ================= C. EDITING STATION (Kai, west wall)
    {
      const kai = A.rb_kai
      const g = new THREE.Group()
      g.position.set(-HX + 0.43, 0, 0.3)
      g.rotation.y = Math.PI / 2
      I.add(g)
      // local group: +z points to the room (east); desk top 1.9 wide
      irb(2.0, 0.05, 0.85, M.honey, 0, 0.74, 0, g, 0.015)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.05, 0.72, 0.05, M.darkWood, sx * 0.94, 0.36, sz * 0.38, g)
      irb(0.7, 0.5, 0.78, M.darkWood, 0.62, 0.46, 0, g)
      tex('timeline', 480, 270, (ctx, w, h, st, t) => drawTimeline(ctx, w, h, st, t))
      tex('waveformEdit', 480, 270, (ctx, w, h, st, t) => drawWaveform(ctx, w, h, st, t))
      tex('preview', 480, 270, (ctx, w, h, st, t) => drawTheatre(ctx, w, h, st, t))
      for (const [x, ry, name] of [[-0.62, 0.45, 'waveformEdit'], [0, 0, 'timeline'], [0.62, -0.45, 'preview']]) {
        monitor(g, x, 1.12, -0.28 + (x === 0 ? 0 : 0.07), 0.56, 0.32, ry, name)
      }
      keyboard(g, -0.05, 0.775, 0.1)
      irb(0.06, 0.025, 0.1, P.inkSoft, 0.32, 0.78, 0.12, g, 0.01)
      // headphones on a stand
      cyl(0.012, 0.012, 0.28, M.metal, 0.82, 0.88, 0.2, g, 5)
      add(T(new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI)), P.ink, 0.82, 1.03, 0.2, g)
      for (const sx of [-1, 1]) cyl(0.04, 0.04, 0.03, P.honey, 0.82 + sx * 0.075, 0.98, 0.2, g, 10).rotation.z = Math.PI / 2
      // rendering status indicator (LED + tiny render screen)
      tex('render', 240, 140, (ctx, w, h, st) => drawRender(ctx, w, h, st))
      const rend = new THREE.Group()
      rend.position.set(-0.85, 0.77, 0.05)
      g.add(rend)
      ib(0.22, 0.14, 0.14, P.ink, 0, 0.07, 0, rend)
      const rs = add(T(new THREE.PlaneGeometry(0.2, 0.115)), keep(new THREE.MeshBasicMaterial({ map: screens.render.texture, toneMapped: false })), 0, 0.075, 0.072, rend, false)
      void rs
      const led = add(T(new THREE.SphereGeometry(0.018, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0x6b7280, toneMapped: false })), 0.07, 0.15, 0.06, rend, false)
      screens.renderLed = led
      nameplateAt(kai, 0.5, 0.765, 0.33, 0)
      chair(kai.chair[0], kai.chair[1], kai.face, P.ink)
    }

    // ================= E. VISUAL DESIGN (Pixel)
    {
      const pix = northDesk('rb_pixel')
      const [dx, dz] = pix.desk
      tex('design', 420, 260, (ctx, w, h, st) => drawDesign(ctx, w, h, st))
      monitor(I, dx - 0.15, 1.06, dz - 0.22, 0.6, 0.36, 0, 'design')
      // drawing tablet + stylus
      irb(0.34, 0.012, 0.22, P.ink, dx - 0.1, 0.77, dz + 0.16, I, 0.005)
      irb(0.2, 0.006, 0.12, P.inkSoft, dx - 0.1, 0.78, dz + 0.16, I, 0.003)
      cyl(0.006, 0.006, 0.15, P.honey, dx + 0.12, 0.78, dz + 0.14, I, 5).rotation.z = Math.PI / 2
      nameplateAt(pix, dx + 0.45, 0.765, dz + 0.3, 0)
      // colour palette + thumbnail previews pinned on a rail under the window sill
      planeOf(keep(colourPaletteTexture()), 0.5, 0.19, dx + 0.45, 0.83, dz - 0.3, 0, I)
      for (let i = 0; i < 3; i++) planeOf(keep(thumbnailTexture(i)), 0.22, 0.124, dx - 0.55 + i * 0.26, 0.82, dz - 0.375, 0, I).rotation.x = -0.25
      // paint pots, pencil cup, graphic assets folders
      cyl(0.04, 0.035, 0.1, M.ceramic, dx + 0.55, 0.82, dz + 0.1, I, 10)
      for (let i = 0; i < 5; i++) cyl(0.004, 0.004, 0.16, [P.honey, P.bloomPink, M.fabricTeal][i % 3], dx + 0.55 + (i - 2) * 0.008, 0.92, dz + 0.1, I, 4)
      for (let i = 0; i < 3; i++) irb(0.22, 0.02, 0.3, [P.honey, P.ink, M.fabricTeal][i], dx - 0.6, 0.77 + i * 0.022, dz + 0.12, I, 0.004).rotation.y = i * 0.15
      lampDesk(I, dx + 0.3, dz - 0.25, 0.77, 0.2)
    }

    // ================= BUZZ channel desk (door wall)
    {
      const buzz = A.rb_buzz
      desk(buzz.desk[0], buzz.desk[1], 1.6, 0.8, Math.PI)
      chair(buzz.chair[0], buzz.chair[1], Math.PI, P.ink)
      tex('channel', 420, 260, (ctx, w, h, st) => drawChannel(ctx, w, h, st))
      monitor(I, buzz.desk[0], 1.06, buzz.desk[1] + 0.2, 0.62, 0.38, Math.PI, 'channel')
      keyboard(I, buzz.desk[0], 0.775, buzz.desk[1] - 0.12, Math.PI)
      nameplateAt(buzz, buzz.desk[0] - 0.55, 0.765, buzz.desk[1] - 0.3, Math.PI)
      paperStack(I, buzz.desk[0] + 0.55, 0.77, buzz.desk[1] - 0.05, 3, 0.2)
      // a small ceramic bee on the desk
      const b = makeBee(0.7)
      b.position.set(buzz.desk[0] + 0.62, 0.84, buzz.desk[1] - 0.25)
      I.add(b)
    }

    // ================= D. VOICEOVER BOOTH (SW corner)
    {
      // acoustic foam panels on three inner sides (instanced)
      const foamGeo = T(new THREE.BoxGeometry(0.4, 0.4, 0.06))
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        const col = (r + c) % 2 ? P.foam : P.honeyDeep
        // west wall inside
        const m1 = new THREE.Matrix4().compose(new THREE.Vector3(-HX + 0.2, 0.9 + r * 0.42, 2.2 + c * 0.36 - 0.0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1))
        if (c < 3) addFoam(foamGeo, m1, col)
        // south (door wall) inside
        if (c < 4) {
          const m2 = new THREE.Matrix4().compose(new THREE.Vector3(-HX + 0.4 + c * 0.45, 0.9 + r * 0.42, HZ - 0.15), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1))
          addFoam(foamGeo, m2, col)
        }
      }
      // booth floor pad + glass walls (north face glass window, east face glass with doorway)
      ib(2.15, 0.03, 1.5, keep(new THREE.MeshStandardMaterial({ color: 0x3a3b42, roughness: 1 })), -3.4, 0.02, 2.75)
      const glassMat = M.glass
      const gl = (w, h, d, x, y, z) => {
        const m = ib(w, h, d, glassMat, x, y, z)
        m.castShadow = false
        glow.push(m)
        return m
      }
      gl(2.2, 1.3, 0.04, -3.4, 1.4, 1.97) // north window
      gl(0.04, 1.3, 0.3, -2.3, 1.4, 2.15) // east pane beside the doorway
      gl(0.04, 1.3, 0.35, -2.3, 1.4, 3.3)
      for (const [x, z] of [[-2.3, 1.97], [-2.3, 2.3], [-2.3, 3.1], [-4.4, 1.97]]) ib(0.07, 2.2, 0.07, P.ink, x, 1.1, z)
      ib(2.3, 0.07, 0.09, P.ink, -3.4, 2.2, 1.97)
      ib(0.09, 0.07, 1.65, P.ink, -2.3, 2.2, 2.75)
      // ON AIR sign
      const onair = ib(0.5, 0.16, 0.05, P.onAir, -2.3, 2.38, 2.7)
      onair.rotation.y = Math.PI / 2
      screens.onAir = onair
      // microphone: stand, boom, condenser mic, pop filter
      const mic = new THREE.Group()
      mic.position.set(-HX + 0.55, 0, 2.7)
      I.add(mic)
      cyl(0.16, 0.18, 0.03, M.metal, 0, 0.02, 0, mic, 14)
      cyl(0.015, 0.015, 1.25, M.metal, 0, 0.65, 0, mic, 6)
      const boom = cyl(0.012, 0.012, 0.4, M.metal, 0.17, 1.36, 0, mic, 6)
      boom.rotation.z = -1.2
      cyl(0.035, 0.035, 0.18, P.ink, 0.32, 1.47, 0, mic, 12)
      add(T(new THREE.SphereGeometry(0.036, 10, 8)), P.honey, 0.32, 1.57, 0, mic)
      const pop = add(T(new THREE.TorusGeometry(0.1, 0.006, 6, 20)), M.metal, 0.43, 1.47, 0, mic)
      pop.rotation.y = Math.PI / 2
      const popDisc = add(T(new THREE.CircleGeometry(0.1, 20)), keep(new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.35, side: THREE.DoubleSide })), 0.43, 1.47, 0, mic, false)
      popDisc.rotation.y = Math.PI / 2
      // headphones on a hook, recording controls (mixer with LED), booth waveform screen, small stool
      cyl(0.01, 0.01, 0.18, M.metal, -HX + 0.2, 1.7, 3.15, I, 5)
      add(T(new THREE.TorusGeometry(0.08, 0.013, 6, 14, Math.PI)), P.ink, -HX + 0.24, 1.64, 3.15, I)
      ib(0.3, 0.07, 0.2, P.ink, -HX + 0.4, 1.0, 3.2)
      for (let i = 0; i < 4; i++) cyl(0.012, 0.012, 0.015, M.brass, -HX + 0.3 + i * 0.07, 1.04, 3.2, I, 8)
      screens.recLed = add(T(new THREE.SphereGeometry(0.014, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0x6b7280, toneMapped: false })), -HX + 0.5, 1.045, 3.12, I, false)
      tex('waveformBooth', 360, 200, (ctx, w, h, st, t) => drawWaveform(ctx, w, h, st, t))
      const wf = planeOf(screens.waveformBooth.texture, 0.62, 0.34, -HX + 0.11, 1.45, 2.3, Math.PI / 2, I, true)
      void wf
      // "SOUND BOOTH" sign
      planeOf(staticTex(canvasScreen(256, 64, (ctx, w, h) => { ctx.fillStyle = BRAND.charcoal; ctx.fillRect(0, 0, w, h); ctx.fillStyle = BRAND.honey; ctx.font = '700 30px sans-serif'; ctx.fillText('VOICE BOOTH', 22, 42) })), 0.6, 0.15, -2.8, 2.08, 1.95, Math.PI, I)
    }

    // ================= F. MINI SCREENING THEATRE (east wall)
    {
      tex('theatre', 640, 360, (ctx, w, h, st, t) => drawTheatre(ctx, w, h, st, t))
      const sx = HX - 0.06
      ib(0.06, 1.64, 2.84, P.ink, sx - 0.0, 1.78, 0.45)
      const scr = planeOf(screens.theatre.texture, 2.7, 1.52, sx - 0.04, 1.78, 0.45, -Math.PI / 2, I, true)
      scr.rotation.y = -Math.PI / 2
      // curtains
      for (const z of [-1.2, 2.1]) {
        const c = ib(0.1, 2.3, 0.55, P.velvet, sx - 0.06, 1.2, z)
        void c
        for (let k = 0; k < 4; k++) ib(0.06, 2.3, 0.06, keep(new THREE.MeshStandardMaterial({ color: 0x5a1520, roughness: 1 })), sx - 0.13, 1.2, z - 0.2 + k * 0.13)
      }
      ib(0.2, 0.3, 3.9, P.velvet, sx - 0.07, 2.45, 0.45)
      // speakers
      for (const z of [-1.0, 1.9]) {
        ib(0.22, 0.45, 0.22, P.ink, sx - 0.2, 0.2, z)
        ib(0.2, 0.4, 0.2, P.ink, sx - 0.2, 2.1, z)
        cyl(0.07, 0.07, 0.02, P.honey, sx - 0.31, 0.25, z, I, 10).rotation.z = Math.PI / 2
      }
      screens.speakers = [new THREE.Vector3(sx - 0.2, 0.4, -1.0), new THREE.Vector3(sx - 0.2, 0.4, 1.9)]
      // projector hanging from a ceiling bracket + subtle beam
      const proj = new THREE.Group()
      proj.position.set(0.9, 2.45, 0.45)
      I.add(proj)
      cyl(0.012, 0.012, 0.4, M.metal, 0, 0.3, 0, proj, 5)
      ib(0.42, 0.14, 0.3, P.inkSoft, 0, 0, 0, proj)
      cyl(0.065, 0.075, 0.1, M.metal, 0.26, 0, 0, proj, 12).rotation.z = Math.PI / 2
      screens.projLed = add(T(new THREE.SphereGeometry(0.014, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0x6b7280, toneMapped: false })), -0.15, 0.04, 0.16, proj, false)
      const beam = add(T(new THREE.ConeGeometry(1.35, 3.1, 20, 1, true)), P.beam, 0.26 + 1.55, 0, 0, proj, false)
      beam.rotation.z = Math.PI / 2
      screens.beam = beam
      screens.projPos = new THREE.Vector3(0.9, 2.45, 0.45)
      // seats: 2 rows × 3 (the north end seats are the reviewers' spots)
      for (const [x, lift] of [[1.9, 0], [3.0, 0]]) for (const z of [-0.5, 0.4, 1.3]) {
        const g = new THREE.Group()
        g.position.set(x, lift, z)
        g.rotation.y = Math.PI / 2
        I.add(g)
        irb(0.5, 0.14, 0.5, P.velvet, 0, 0.3, 0, g, 0.04)
        irb(0.5, 0.55, 0.12, P.velvet, 0, 0.62, -0.26, g, 0.04).rotation.x = -0.1
        irb(0.08, 0.2, 0.5, P.ink, 0.28, 0.4, 0, g, 0.02)
        irb(0.08, 0.2, 0.5, P.ink, -0.28, 0.4, 0, g, 0.02)
        box(0.5, 0.2, 0.4, M.darkWood, 0, 0.1, 0, g)
      }
      // wall sconces for subtle cinema lighting
      for (const z of [-1.5, 2.4]) {
        const s = add(T(new THREE.SphereGeometry(0.06, 8, 6)), P.lamp, HX - 0.12, 1.5, z, I, false)
        glow.push(s)
      }
    }

    // ================= decoration (posters, plants, fans, pendants, clock)
    // two original posters on the west wall between Rex's shelf and Kai's desk
    for (let i = 0; i < 2; i++) planeOf(staticTex(posterTexture(i + 1)), 0.62, 0.9, -HX + 0.115, 1.75, -2.0 - i * 0.0 + i * 0.85 - 0.5 + 0.0, Math.PI / 2, I)
    // honeycomb art above the door (inside) and framed film-reel wheels
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const h = add(T(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 6)), r === 1 && c === 1 ? P.honey : P.honeyDeep, -2.15 + c * 0.25 + (r % 2) * 0.125, 2.1 + r * 0.22, HZ - 0.13, I, false)
      h.rotation.x = Math.PI / 2
    }
    // hexagon wall decor on the east wall above windows already handled by glass; add film-reel wheel decor
    for (const [x, z] of [[HX - 0.14, -2.7]]) {
      const reel = cyl(0.3, 0.3, 0.05, P.ink, x, 1.9, z, I, 16)
      reel.rotation.z = Math.PI / 2
      for (let k = 0; k < 6; k++) cyl(0.07, 0.07, 0.06, M.metal, x, 1.9 + Math.cos(k * 1.047) * 0.17, z + Math.sin(k * 1.047) * 0.17, I, 10).rotation.z = Math.PI / 2
    }
    // production task board in the NE corner
    tex('taskboard', 400, 270, (ctx, w, h, st) => drawTaskBoard(ctx, w, h, st))
    planeOf(screens.taskboard.texture, 1.2, 0.8, 3.7, 1.8, -HZ + 0.125, 0, I)
    box(1.3, 0.05, 0.05, M.darkWood, 3.7, 2.23, -HZ + 0.13, I)
    box(1.3, 0.05, 0.05, M.darkWood, 3.7, 1.37, -HZ + 0.13, I)
    // indoor plants (instanced fronds)
    for (const [x, z, s] of [[-4.2, -1.3, 0.9], [3.95, -3.1, 1.1], [-2.0, 3.1, 0.8], [3.9, 2.6, 1.0], [-0.4, -3.1, 0.0]]) if (s) pottedPalm(I, ibatch, iferns, x, 0, z, s)
    // ceiling fans + pendant lamps hung from tie beams (stay visible in the cutaway, like the main office)
    for (const z of [-0.6, 1.6]) box(W - 0.2, 0.16, 0.16, M.darkWood, 0, H - 0.12, z, I)
    const fan = (x, z) => {
      cyl(0.012, 0.012, 0.35, M.metal, x, H - 0.3, z, I, 5)
      cyl(0.1, 0.12, 0.1, M.darkWood, x, H - 0.5, z, I, 12)
      const bl = new THREE.Group()
      bl.position.set(x, H - 0.55, z)
      I.add(bl)
      for (let i = 0; i < 5; i++) {
        const b = irb(0.75, 0.02, 0.16, M.honey, Math.cos((i * 2 * Math.PI) / 5) * 0.48, 0, Math.sin((i * 2 * Math.PI) / 5) * 0.48, bl, 0.01)
        b.rotation.y = (-i * 2 * Math.PI) / 5
        b.rotation.x = 0.12
      }
      fans.push(bl)
    }
    fan(-2.0, -0.6)
    fan(1.9, 1.6)
    const pendant = (x, z, len = 0.9) => {
      cyl(0.008, 0.008, len, M.metal, x, H - 0.2 - len / 2, z, I, 4)
      const y = H - 0.2 - len
      const shade = add(T(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), P.honey, x, y, z, I)
      void shade
      const bulb = add(T(new THREE.SphereGeometry(0.08, 8, 6)), P.lamp, x, y - 0.05, z, I, false)
      glow.push(bulb)
    }
    for (const x of [-3.4, -1.5, 0.4, 2.3]) pendant(x, -2.3, 1.2)
    pendant(-0.5, 2.4, 1.2)
    // coat / honey stool near the door, umbrella stand
    cyl(0.17, 0.15, 0.45, M.darkWood, -1.0, 0.22, 3.1, I, 10)
    for (let i = 0; i < 3; i++) cyl(0.012, 0.012, 0.7, [P.honey, P.ink, P.bloomPink][i], -1.0 + (i - 1) * 0.04, 0.7, 3.1, I, 4).rotation.z = (i - 1) * 0.08
    // resolve book instances
    finishBooks()
    ibatch.build(I, true)
    const fi = new THREE.InstancedMesh(frondGeometry(), M.frond, Math.max(1, iferns.length))
    iferns.forEach((m, i) => fi.setMatrixAt(i, m))
    fi.count = iferns.length
    fi.castShadow = true
    I.add(fi)
    // interior meshes
    I.traverse((o) => {
      if (o.isMesh) o.matrixAutoUpdate = true
    })
  }
  function addFoam(geo, matrix, mat) {
    const m = new THREE.Mesh(geo, mat)
    m.matrixAutoUpdate = false
    m.matrix.copy(matrix)
    m.castShadow = false
    interior.add(m)
  }
  function finishBooks() {
    const geo = T(new THREE.BoxGeometry(0.045, 0.28, 0.2))
    const mat = M.tint
    const im = new THREE.InstancedMesh(geo, mat, bookLocal.length)
    const tmp = new THREE.Matrix4()
    bookLocal.forEach(({ g, s, bx, hgt, c }, i) => {
      g.updateMatrix()
      tmp.compose(new THREE.Vector3(bx, 0.34 + s * 0.42 + (hgt - 1) * 0.14, 0.02), new THREE.Quaternion(), new THREE.Vector3(1, hgt, 1))
      tmp.premultiply(g.matrix)
      im.setMatrixAt(i, tmp)
      im.setColorAt(i, c)
    })
    interior.add(im)
  }

  // =====================================================================================================
  // per-frame, environment, state
  // =====================================================================================================
  const shellState = { k: 1 }
  function setShell(k) {
    shellState.k = k
    const e = k * k * (3 - 2 * k)
    shell.visible = k > 0.01
    roofG.visible = e > 0.04
    roofG.position.y = (1 - e) * 22
    roofG.rotation.x = (1 - e) * -0.06
    const sy = Math.max(0.001, e)
    upper.scale.y = sy
    upper.position.y = CUT * (1 - sy)
    // tall interior fixtures stay (cutaway look); the porch roof stays as a veranda cover
  }
  setShell(1)

  let doorK = 0
  let doorGoal = 0
  const state = { recording: false, screening: false, rendering: false, doorSwing: 0 }

  function animate(t, dt, cam) {
    palms.update(t)
    vane.rotation.y = Math.sin(t * 0.4) * 0.7
    if (interiorBuilt) {
      fans.forEach((f, i) => (f.rotation.y += dt * (3.0 + i * 0.4)))
    }
    doorK += (doorGoal - doorK) * (1 - Math.exp(-dt * 4))
    doorPivot.rotation.y = -doorK * 1.45
    // LOD: interior details only matter when the roof is open or the camera is near
    if (interiorBuilt) {
      building.getWorldPosition(WORLD)
      const near = cam ? cam.distanceTo(WORLD) < 34 : true
      interior.visible = shellState.k < 0.97 || near
    }
  }
  function setDoor(open) {
    doorGoal = open ? 1 : 0
  }
  function applyEnvironment(env, t) {
    const lamps = env.lamps
    P.lamp.emissiveIntensity = 0.25 + 3.2 * lamps
    signMapMat.emissiveIntensity = 0.12 + 0.55 * lamps
    lights[0].intensity = 0.4 + 7 * lamps
    lights[1].intensity = 0.3 + 5 * lamps
    doorLight.intensity = 5.5 * lamps
    P.stripLed.color.setScalar(0.25 + 0.75 * lamps).multiply(new THREE.Color('#f6cf62'))
    P.beam.opacity = state.screening ? 0.05 + 0.04 * lamps : 0
    void t
  }
  /** Screens + indicator lights from the studio store snapshot (called a few times per second). */
  function updateScreens(st, t) {
    state.recording = !!st.recording
    state.screening = !!st.screening
    state.rendering = !!st.rendering
    screens.cinema?.redraw(st, t)
    if (!interiorBuilt) return
    for (const k of ['director', 'timeline', 'waveformEdit', 'preview', 'render', 'design', 'channel', 'theatre', 'taskboard', 'waveformBooth']) screens[k]?.redraw(st, t)
    // indicators reflect real state only
    screens.onAir.material.emissiveIntensity = st.recording ? 3 : 0.1
    screens.recLed.material.color.set(st.recording ? 0xef4444 : 0x6b7280)
    screens.renderLed.material.color.set(st.rendering ? 0xfbbf24 : st.renderDone ? 0x4ade80 : 0x6b7280)
    screens.projLed.material.color.set(st.screening ? 0x4ade80 : 0x6b7280)
    screens.beam.material.opacity = st.screening ? 0.07 : 0
    if (cinemaMat.beam) cinemaMat.beam.material.opacity = st.screening ? 0.05 : 0
  }

  // honey-yellow point-light / lamps for the ones registered in `glow` that own a material: handled by P.lamp

  function debugCheck() {
    root.traverse((o) => {
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      for (const m of ms) for (const k of ['map', 'emissiveMap']) if (m[k] && !m[k].isTexture) console.warn('BAD MAP', k, o.name, o.geometry?.type, Object.keys(m[k]).slice(0, 5))
    })
  }
  window.__rbDebug = { check: debugCheck }

  function dispose() {
    own.forEach((d) => d.dispose && d.dispose())
    root.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
    })
  }

  return {
    root, building, campus, hits, setShell, setDoor, animate, applyEnvironment, updateScreens, ensureInterior, dispose,
    get interiorBuilt() { return interiorBuilt },
    get shellK() { return shellState.k },
    audioPoints: {
      get speakers() { return screens.speakers },
    },
  }
}
