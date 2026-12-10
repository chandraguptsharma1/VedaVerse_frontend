import * as THREE from 'three'
import { canvasScreen, createPalms, lantern, m4 } from './kit'
import { RB, RB_DOOR, RB_ZONES } from './rellybeeLayout'
import { FY, B } from './officeLayout'
import { fictionalPoster, rellybeeSign } from './textures'
import {
  drawRellyBeeBoothWave,
  drawRellyBeeCinemaScreen,
  drawRellyBeeDesignScreen,
  drawRellyBeeEditScreen,
} from './officeScreens'

/*
 * Builds RellyBee Creative Studio (vintage tropical wooden film-production cottage),
 * its 6-zone interior, the connecting wooden pedestrian pathway, tropical garden,
 * outdoor benches, directional signpost, and outdoor cinema.
 */
export function buildRellyBee({
  root,
  M,
  T,
  batch,
  own,
  box,
  rbox,
  add,
  glowMeshes,
  zoneLights,
  fans,
  screens,
  officeGroundY,
  onSelectOffice,
}) {
  const W = RB.x1 - RB.x0
  const D = RB.z1 - RB.z0
  const cx = (RB.x0 + RB.x1) / 2
  const cz = (RB.z0 + RB.z1) / 2
  const H = RB.wallH
  const CUT = RB.cut
  const SILL = 0.85
  const HEAD = 2.4

  // Studio palette materials (honey-yellow, charcoal, cream, natural wood)
  const matHoney = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65, flatShading: true })
  const matCharcoal = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7, flatShading: true })
  const matCream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, flatShading: true })
  const matCurtain = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9, flatShading: true })
  const matVine = new THREE.MeshStandardMaterial({ color: 0x2f6f2a, roughness: 0.85, flatShading: true })
  const matBloom = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7, flatShading: true })
  own.push(matHoney, matCharcoal, matCream, matCurtain, matVine, matBloom)

  const rbGroup = new THREE.Group()
  rbGroup.name = 'rellybee-studio'
  root.add(rbGroup)

  const slab = (x0, z0, x1, z1, y0, y1, mat = M.wall, t = 0.22, parent = rbGroup) => {
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0)
    const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0)
    return box(alongX ? len : t, y1 - y0, alongX ? t : len, mat, (x0 + x1) / 2, FY + (y0 + y1) / 2, (z0 + z1) / 2, 1, parent)
  }

  // ======================= FOUNDATION, FLOOR & WOODEN VERANDA =======================
  box(W + 0.5, 0.5, D + 0.5, M.stone, cx, FY - 0.31, cz, 1.2, rbGroup)
  box(W, 0.08, D, M.floor, cx, FY - 0.04, cz, 1.4, rbGroup)

  // Wooden front veranda (z = 1.5 .. 3.1) + steps
  box(W + 0.4, 0.12, 1.7, M.deck, cx, FY - 0.06, RB.z1 + 0.85, 1, rbGroup)
  for (let i = 0; i < 2; i++) {
    box(2.2, FY - i * 0.09, 0.42, M.deck, (RB_DOOR[0] + RB_DOOR[1]) / 2, (FY - i * 0.09) / 2 - 0.02, RB.z1 + 1.9 + i * 0.42, 1, rbGroup)
  }
  // Veranda posts + hanging warm lamps
  for (const vx of [RB.x0 + 0.3, RB_DOOR[0] - 0.2, RB_DOOR[1] + 0.2, RB.x1 - 0.3]) {
    box(0.14, H - 0.2, 0.14, matCharcoal, vx, FY + (H - 0.2) / 2, RB.z1 + 1.55, 1, rbGroup)
  }
  // Veranda hanging lamps
  for (const lx of [RB.x0 + 1.5, RB.x1 - 1.5]) {
    add(T(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6)), matCharcoal, lx, FY + 2.45, RB.z1 + 1.4, rbGroup, false)
    const lamp = add(T(new THREE.SphereGeometry(0.14, 8, 6)), M.glow, lx, FY + 2.2, RB.z1 + 1.4, rbGroup, false)
    glowMeshes.push(lamp)
  }

  // ======================= LOWER / CUTAWAY WALLS =======================
  // Back wall (full height with windows)
  slab(RB.x0, RB.z0, RB.x1, RB.z0, 0, SILL)
  slab(RB.x0, RB.z0, RB.x1, RB.z0, HEAD, H)
  slab(RB.x0, RB.z0, -23.6, RB.z0, SILL, HEAD)
  slab(-21.8, RB.z0, -20.2, RB.z0, SILL, HEAD)
  slab(-18.4, RB.z0, RB.x1, RB.z0, SILL, HEAD)
  for (const wx of [-22.7, -19.3]) {
    const g = box(1.8, HEAD - SILL, 0.04, M.glass, wx, FY + (SILL + HEAD) / 2, RB.z0, 1, rbGroup)
    g.castShadow = false
    glowMeshes.push(g)
  }
  box(W + 0.25, 0.06, 0.28, M.cutCap, cx, FY + H + 0.03, RB.z0, 1, rbGroup)

  // Left, right & front cutaway base walls (door gap at RB_DOOR)
  slab(RB.x0, RB.z0, RB.x0, RB.z1, 0, CUT)
  slab(RB.x1, RB.z0, RB.x1, RB.z1, 0, CUT)
  slab(RB.x0, RB.z1, RB_DOOR[0], RB.z1, 0, CUT)
  slab(RB_DOOR[1], RB.z1, RB.x1, RB.z1, 0, CUT)

  for (const [x0, z0, x1, z1] of [
    [RB.x0, RB.z0, RB.x0, RB.z1],
    [RB.x1, RB.z0, RB.x1, RB.z1],
    [RB.x0, RB.z1, RB_DOOR[0], RB.z1],
    [RB_DOOR[1], RB.z1, RB.x1, RB.z1],
  ]) {
    const alongX = Math.abs(x1 - x0) > 0.1
    const len = alongX ? x1 - x0 : z1 - z0
    box(alongX ? len : 0.26, 0.05, alongX ? 0.26 : len, M.cutCap, (x0 + x1) / 2, FY + CUT + 0.025, (z0 + z1) / 2, 1, rbGroup)
  }

  // Flowering vines on veranda corners
  for (const vx of [RB.x0 + 0.35, RB.x1 - 0.35]) {
    for (let k = 0; k < 4; k++) {
      add(T(new THREE.IcosahedronGeometry(0.18, 0)), matVine, vx, FY + 0.6 + k * 0.52, RB.z1 + 1.56, rbGroup, false)
      if (k % 2 === 1) add(T(new THREE.SphereGeometry(0.07, 6, 5)), matBloom, vx + 0.08, FY + 0.65 + k * 0.52, RB.z1 + 1.68, rbGroup, false)
    }
  }

  // ======================= EXTERIOR PROPS (Camera, Clapperboard, Signboard) =======================
  // Vintage movie camera on tripod on veranda
  {
    const camX = RB.x0 + 1.15
    const camZ = RB.z1 + 0.95
    add(T(new THREE.CylinderGeometry(0.04, 0.18, 1.05, 6)), matCharcoal, camX, FY + 0.52, camZ, rbGroup)
    box(0.42, 0.28, 0.28, matCharcoal, camX, FY + 1.16, camZ, 1, rbGroup)
    const lens = add(T(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10)), matHoney, camX, FY + 1.16, camZ + 0.2, rbGroup)
    lens.rotation.x = Math.PI / 2
    for (const rz of [-0.08, 0.1]) {
      const reel = add(T(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12)), matCharcoal, camX, FY + 1.4, camZ + rz, rbGroup)
      reel.rotation.z = Math.PI / 2
    }
  }

  // Movie clapperboard leaning by entrance
  {
    const clpX = RB_DOOR[1] + 0.65
    const clpZ = RB.z1 + 0.75
    const clp = box(0.46, 0.36, 0.04, matCharcoal, clpX, FY + 0.2, clpZ, 1, rbGroup)
    clp.rotation.y = -0.35
    box(0.46, 0.07, 0.045, matCream, clpX, FY + 0.4, clpZ, 1, rbGroup).rotation.y = -0.35
  }

  // Prominent RellyBee Creative Studio Signboard (clickable entrance!)
  const rbSignTex = rellybeeSign()
  own.push(rbSignTex)
  const rbSignMat = new THREE.MeshStandardMaterial({
    map: rbSignTex,
    roughness: 0.45,
    emissive: 0xfacc15,
    emissiveMap: rbSignTex,
    emissiveIntensity: 0.35,
  })
  own.push(rbSignMat)
  screens.rbSignMat = rbSignMat

  const signGroup = new THREE.Group()
  signGroup.position.set(cx, FY + 2.75, RB.z1 + 1.56)
  signGroup.onClick = () => onSelectOffice?.('rellybee')
  rbGroup.add(signGroup)
  box(3.1, 0.96, 0.1, matCharcoal, 0, 0, 0, 1, signGroup)
  const sPlane = add(T(new THREE.PlaneGeometry(2.96, 0.86)), rbSignMat, 0, 0, 0.055, signGroup, false)
  sPlane.userData.office = 'rellybee'

  // ======================= SHARED EXTERIOR ROOF & UPPER WALLS (lifts on enter) =======================
  const rbShell = new THREE.Group()
  const rbRoof = new THREE.Group()
  const rbUpper = new THREE.Group()
  rbShell.add(rbRoof, rbUpper)
  rbGroup.add(rbShell)

  // Upper cutaway wall sections (from CUT to H)
  const ub = (w, h, d, mat, x, y, z) => box(w, h, d, mat, x, y, z, 1, rbUpper)
  ub(0.22, H - CUT, D, M.wall, RB.x0, FY + (CUT + H) / 2, cz)
  ub(0.22, H - CUT, D, M.wall, RB.x1, FY + (CUT + H) / 2, cz)
  ub(RB_DOOR[0] - RB.x0, H - CUT, 0.22, M.wall, (RB.x0 + RB_DOOR[0]) / 2, FY + (CUT + H) / 2, RB.z1)
  ub(RB.x1 - RB_DOOR[1], H - CUT, 0.22, M.wall, (RB_DOOR[1] + RB.x1) / 2, FY + (CUT + H) / 2, RB.z1)
  ub(RB_DOOR[1] - RB_DOOR[0], H - 2.45, 0.22, M.wall, (RB_DOOR[0] + RB_DOOR[1]) / 2, FY + (2.45 + H) / 2, RB.z1)

  // Terracotta / warm golden-brown tiled gable roof matching 9x9 footprint + veranda overhang
  const EAVE = 0.65
  const PITCH = 0.46
  const halfD = D / 2 + EAVE
  const RISE = (D / 2) * Math.tan(PITCH)
  const RIDGE = FY + H + RISE
  const slabD = halfD / Math.cos(PITCH)
  for (const sgn of [-1, 1]) {
    const r = box(W + 2 * EAVE, 0.18, slabD, M.roof, cx, RIDGE - (halfD / 2) * Math.tan(PITCH) + 0.08, cz + (sgn * halfD) / 2, 0.9, rbRoof)
    r.rotation.x = sgn * PITCH
    const fascia = box(W + 2 * EAVE, 0.22, 0.09, matHoney, cx, RIDGE - halfD * Math.tan(PITCH) + 0.04, cz + sgn * (halfD + 0.02), 1, rbRoof)
    fascia.rotation.x = sgn * PITCH
  }
  const rCap = add(T(new THREE.CylinderGeometry(0.16, 0.16, W + 2 * EAVE + 0.1, 10)), M.terracotta, cx, RIDGE + 0.18, cz, rbRoof)
  rCap.rotation.z = Math.PI / 2
  // Porch roof overhang over veranda
  const porchRoof = box(W + 0.8, 0.12, 1.9, M.roof, cx, FY + H - 0.15, RB.z1 + 0.9, 0.9, rbRoof)
  porchRoof.rotation.x = 0.18

  // ======================= 6-ZONE INTERIOR =======================
  // A & B: Creative Director / Research & Scriptwriting Desks (back row)
  const buildDesk = (dx, dz, dual = false) => {
    box(1.5, 0.07, 0.78, M.honey, dx, FY + 0.74, dz, 1, rbGroup)
    for (const lx of [dx - 0.65, dx + 0.65]) {
      for (const lz of [dz - 0.3, dz + 0.3]) box(0.06, 0.72, 0.06, matCharcoal, lx, FY + 0.36, lz, 1, rbGroup)
    }
    if (dual) {
      for (const mx of [dx - 0.34, dx + 0.34]) {
        box(0.58, 0.36, 0.04, matCharcoal, mx, FY + 1.0, dz - 0.2, 1, rbGroup)
        const gl = box(0.52, 0.3, 0.02, M.glow, mx, FY + 1.0, dz - 0.17, 1, rbGroup)
        glowMeshes.push(gl)
      }
    } else {
      box(0.52, 0.32, 0.04, matCharcoal, dx, FY + 0.98, dz - 0.18, 1, rbGroup)
      const gl = box(0.46, 0.26, 0.02, M.glow, dx, FY + 0.98, dz - 0.15, 1, rbGroup)
      glowMeshes.push(gl)
    }
    // Chair
    box(0.48, 0.06, 0.46, matCharcoal, dx, FY + 0.44, dz + 0.74, 1, rbGroup)
    box(0.48, 0.42, 0.06, matHoney, dx, FY + 0.68, dz + 0.96, 1, rbGroup)
  }
  buildDesk(-23.8, -6.0, true) // Rex
  buildDesk(-22.0, -6.0, false) // Ivy
  buildDesk(-18.4, -6.0, false) // Luna (Scriptwriter)

  // Luna's desk lamp + notebooks
  add(T(new THREE.ConeGeometry(0.12, 0.16, 10)), matHoney, -17.85, FY + 1.05, -6.15, rbGroup)
  box(0.24, 0.04, 0.3, matCream, -18.85, FY + 0.79, -5.85, 1, rbGroup)

  // Original fictional movie posters on back wall
  for (const [px, title, sub, c1, c2] of [
    [-24.4, 'SOLARIS BAY', 'ORIGINAL SHORT', '#1e1b4b', '#eab308'],
    [-21.0, 'MONSOON RUN', 'FEATURE DOC', '#134e4a', '#f59e0b'],
    [-17.4, 'NEON HIVE', 'ANIMATED FILM', '#3b0764', '#facc15'],
  ]) {
    const pt = fictionalPoster(title, sub, c1, c2)
    own.push(pt)
    const pm = new THREE.MeshStandardMaterial({ map: pt, roughness: 0.7 })
    own.push(pm)
    box(0.76, 1.0, 0.04, matCharcoal, px, FY + 1.75, RB.z0 + 0.14, 1, rbGroup)
    add(T(new THREE.PlaneGeometry(0.68, 0.9)), pm, px, FY + 1.75, RB.z0 + 0.17, rbGroup, false)
  }

  // Bookshelf in Research corner
  box(1.1, 1.8, 0.4, matCharcoal, -24.9, FY + 0.9, -4.6, 1, rbGroup)
  for (let sy = 0.45; sy <= 1.5; sy += 0.45) box(1.0, 0.04, 0.34, matHoney, -24.9, FY + sy, -4.6, 1, rbGroup)

  // C. Video Editing Station (Kai, x = -23.9, z = -1.4)
  box(0.85, 0.07, 2.1, matCharcoal, -24.2, FY + 0.74, -1.4, 1, rbGroup)
  const editTex = canvasScreen(320, 180, (ctx, w, h) => drawRellyBeeEditScreen(ctx, w, h, {}, 0))
  own.push(editTex.texture)
  screens.rbEdit = editTex
  for (const ez of [-2.0, -1.4, -0.8]) {
    box(0.04, 0.42, 0.56, matCharcoal, -24.45, FY + 1.02, ez, 1, rbGroup)
    const ep = add(T(new THREE.PlaneGeometry(0.5, 0.36)), new THREE.MeshBasicMaterial({ map: editTex.texture, toneMapped: false }), -24.42, FY + 1.02, ez, rbGroup, false)
    ep.rotation.y = Math.PI / 2
    own.push(ep.material)
  }
  box(0.48, 0.06, 0.46, matCharcoal, -23.15, FY + 0.44, -1.4, 1, rbGroup)

  // D. Voiceover Recording Booth (x: -21.2..-18.8, z: -3.4..-0.6)
  slab(-21.2, -3.4, -18.8, -3.4, 0, 2.3, matCharcoal, 0.12)
  slab(-21.2, -3.4, -21.2, -0.6, 0, 2.3, matCharcoal, 0.12)
  slab(-18.8, -3.4, -18.8, -0.6, 0, 2.3, matCharcoal, 0.12)
  // Glass front window on booth
  const boothGlass = box(1.4, 1.3, 0.04, M.glass, -20.0, FY + 1.35, -0.6, 1, rbGroup)
  boothGlass.castShadow = false
  glowMeshes.push(boothGlass)
  // Mic stand + pop filter + animated waveform inside booth
  add(T(new THREE.CylinderGeometry(0.025, 0.09, 1.25, 6)), matCharcoal, -20.0, FY + 0.62, -2.45, rbGroup)
  add(T(new THREE.SphereGeometry(0.055, 8, 6)), matHoney, -20.0, FY + 1.3, -2.45, rbGroup)
  const waveTex = canvasScreen(256, 128, (ctx, w, h) => drawRellyBeeBoothWave(ctx, w, h, 0, true))
  own.push(waveTex.texture)
  screens.rbBooth = waveTex
  add(T(new THREE.PlaneGeometry(1.1, 0.52)), new THREE.MeshBasicMaterial({ map: waveTex.texture, toneMapped: false }), -20.0, FY + 1.65, -3.28, rbGroup, false)

  // E. Visual Design Station (Pixel, x = -17.3, z = -0.9)
  box(0.85, 0.07, 1.8, M.honey, -17.3, FY + 0.74, -0.9, 1, rbGroup)
  const desTex = canvasScreen(320, 180, (ctx, w, h) => drawRellyBeeDesignScreen(ctx, w, h))
  own.push(desTex.texture)
  screens.rbDesign = desTex
  box(0.04, 0.44, 0.72, matCharcoal, -17.0, FY + 1.04, -0.9, 1, rbGroup)
  const dp = add(T(new THREE.PlaneGeometry(0.66, 0.38)), new THREE.MeshBasicMaterial({ map: desTex.texture, toneMapped: false }), -17.03, FY + 1.04, -0.9, rbGroup, false)
  dp.rotation.y = -Math.PI / 2
  own.push(dp.material)
  box(0.36, 0.02, 0.48, matCharcoal, -17.55, FY + 0.79, -0.9, 1, rbGroup) // drawing tablet
  box(0.48, 0.06, 0.46, matCharcoal, -18.35, FY + 0.44, -0.9, 1, rbGroup)

  // F. Mini Screening Theatre (front-center x = -20.0, z = -0.5..1.2)
  const cinTex = canvasScreen(480, 260, (ctx, w, h) => drawRellyBeeCinemaScreen(ctx, w, h, {}, 0))
  own.push(cinTex.texture)
  screens.rbCinema = cinTex
  box(1.9, 1.05, 0.06, matCharcoal, -20.0, FY + 1.55, -0.55, 1, rbGroup)
  add(T(new THREE.PlaneGeometry(1.78, 0.94)), new THREE.MeshBasicMaterial({ map: cinTex.texture, toneMapped: false }), -20.0, FY + 1.55, -0.51, rbGroup, false)
  // Curtains flanking the mini screen
  box(0.18, 1.2, 0.1, matCurtain, -20.98, FY + 1.55, -0.5, 1, rbGroup)
  box(0.18, 1.2, 0.1, matCurtain, -19.02, FY + 1.55, -0.5, 1, rbGroup)
  // Cinema seats
  for (const sx of [-20.4, -19.6]) {
    box(0.52, 0.12, 0.5, matCurtain, sx, FY + 0.38, 0.25, 1, rbGroup)
    box(0.52, 0.46, 0.1, matCurtain, sx, FY + 0.62, 0.48, 1, rbGroup)
  }

  // Ceiling fan inside RellyBee (animated via `fans`)
  const rbFan = new THREE.Group()
  rbFan.position.set(cx, FY + 2.9, cz)
  rbGroup.add(rbFan)
  add(T(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6)), matCharcoal, 0, 0.1, 0, rbFan, false)
  for (let b = 0; b < 4; b++) {
    const blade = box(0.95, 0.02, 0.16, matHoney, Math.cos((b * Math.PI) / 2) * 0.5, 0, Math.sin((b * Math.PI) / 2) * 0.5, 1, rbFan)
    blade.rotation.y = (b * Math.PI) / 2
  }
  fans.push(rbFan)

  // Warm interior studio light
  const rbLight = new THREE.PointLight(0xffd6a5, 4, 15, 1.6)
  rbLight.position.set(cx, FY + 2.6, cz)
  rbGroup.add(rbLight)
  zoneLights.push(rbLight)

  // ======================= PATHWAY, GARDEN, BENCHES & OUTDOOR CINEMA =======================
  // Wooden pedestrian pathway connecting RellyBee veranda (-21, 3.2) to VedaVerse front deck (-13.3, 6.8)
  for (let i = 0; i <= 11; i++) {
    const t = i / 11
    const px = THREE.MathUtils.lerp(-20.4, -13.2, t)
    const pz = THREE.MathUtils.lerp(3.2, 6.6, Math.sin(t * Math.PI * 0.5))
    const gy = officeGroundY(px, pz)
    const plank = box(0.95, 0.08, 0.55, M.deck, px, gy + 0.04, pz, 1, root)
    plank.rotation.y = -0.38
  }

  // Garden benches between offices + lanterns
  for (const [bx, bz, ry] of [
    [-14.8, -2.2, -Math.PI / 2],
    [-15.2, 2.4, 0.3],
  ]) {
    const gy = officeGroundY(bx, bz)
    const bg = new THREE.Group()
    bg.position.set(bx, gy, bz)
    bg.rotation.y = ry
    root.add(bg)
    box(1.5, 0.08, 0.5, M.honey, 0, 0.42, 0, 1, bg)
    box(1.5, 0.38, 0.08, M.honey, 0, 0.72, -0.22, 1, bg)
    for (const lx of [-0.6, 0.6]) box(0.08, 0.4, 0.44, matCharcoal, lx, 0.2, 0, 1, bg)
    lantern(root, bx + 0.9, gy + 0.9, bz, 0.65)
  }

  // Small Outdoor Cinema (x = -21.0, z = 9.2)
  {
    const ocx = -21.0
    const ocz = 9.8
    const gy = officeGroundY(ocx, ocz)
    // Screen frame
    box(3.8, 2.2, 0.14, matCharcoal, ocx, gy + 1.5, ocz, 1, root)
    for (const px of [ocx - 1.75, ocx + 1.75]) box(0.16, 2.6, 0.16, M.darkWood, px, gy + 1.3, ocz, 1, root)
    add(T(new THREE.PlaneGeometry(3.5, 1.9)), new THREE.MeshBasicMaterial({ map: cinTex.texture, toneMapped: false }), ocx, gy + 1.5, ocz - 0.08, root, false).rotation.y = Math.PI
    // Outdoor wooden benches facing screen
    for (const bz of [7.6, 6.6]) {
      const bgy = officeGroundY(ocx, bz)
      box(2.4, 0.09, 0.55, M.deck, ocx, bgy + 0.4, bz, 1, root)
      for (const lx of [ocx - 1.0, ocx + 1.0]) box(0.1, 0.38, 0.45, matCharcoal, lx, bgy + 0.19, bz, 1, root)
    }
    lantern(root, ocx - 2.1, gy + 0.9, ocz - 0.6, 0.7)
    lantern(root, ocx + 2.1, gy + 0.9, ocz - 0.6, 0.7)
  }

  // Extra coconut palms around RellyBee & Outdoor Cinema
  const rbPalms = createPalms(
    root,
    batch,
    [
      [-27.5, -5.0, 8.8, 0.6, 1.8],
      [-26.8, 4.5, 8.2, 1.9, 1.7],
      [-15.0, -7.8, 9.0, -0.8, 1.6],
      [-25.0, 11.0, 8.5, 2.4, 1.9],
    ],
    officeGroundY,
  )

  function setRellyBeeShell(k) {
    const e = k * k * (3 - 2 * k)
    rbShell.visible = k > 0.01
    rbRoof.position.y = (1 - e) * 14
    rbRoof.rotation.x = (1 - e) * -0.07
    const sy = Math.max(0.001, e)
    rbUpper.scale.y = sy
    rbUpper.position.y = (FY + CUT) * (1 - sy)
  }

  function updateRellyBeeScreens(state, t) {
    if (screens.rbEdit) screens.rbEdit.redraw(state, t)
    const recording = (state?.rellybeeProjects || []).some((p) => p.stage === 'voiceover')
    if (screens.rbBooth) screens.rbBooth.redraw(t, recording)
    if (screens.rbCinema) screens.rbCinema.redraw(state, t)
  }

  return {
    rbGroup,
    rbPalms,
    setRellyBeeShell,
    updateRellyBeeScreens,
  }
}
