import * as THREE from 'three'

/** Procedural canvas textures so the island needs no downloaded image assets. */

let seed = 1337
const rnd = () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true, wrap = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = 4
  return t
}

const rgb = (r, g, b, k = 1) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`

/** Vertical weathered planks: 1 texture unit = 4 planks. */
export function woodPlanks([r, g, b] = [146, 94, 56]) {
  return canvasTexture(256, 256, (ctx) => {
    for (let p = 0; p < 4; p++) {
      const k = 0.82 + rnd() * 0.3
      ctx.fillStyle = rgb(r, g, b, k)
      ctx.fillRect(p * 64, 0, 64, 256)
      for (let i = 0; i < 16; i++) {
        ctx.strokeStyle = `rgba(45,22,10,${0.06 + rnd() * 0.12})`
        ctx.lineWidth = 1 + rnd() * 1.5
        const x = p * 64 + 4 + rnd() * 56
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.bezierCurveTo(x + rnd() * 8 - 4, 85, x + rnd() * 8 - 4, 170, x + rnd() * 4 - 2, 256)
        ctx.stroke()
      }
      ctx.fillStyle = 'rgba(30,14,6,0.6)'
      ctx.fillRect(p * 64, 0, 3, 256)
      ctx.fillRect(p * 64, rnd() * 256, 64, 2)
    }
  })
}

/** Terracotta clay roof tiles (rows run along the texture's u axis after rotation). */
export function roofTiles() {
  const t = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#6e2c14'
    ctx.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 5; row++) {
      const y0 = row * 52
      const off = row % 2 ? 21 : 0
      for (let x = -42 + off; x < 256; x += 42) {
        const k = 0.85 + rnd() * 0.3
        const g = ctx.createLinearGradient(0, y0, 0, y0 + 52)
        g.addColorStop(0, rgb(214, 112, 64, k))
        g.addColorStop(0.7, rgb(176, 78, 40, k))
        g.addColorStop(1, rgb(110, 44, 20, k))
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(x + 2, y0)
        ctx.lineTo(x + 40, y0)
        ctx.lineTo(x + 40, y0 + 40)
        ctx.quadraticCurveTo(x + 21, y0 + 56, x + 2, y0 + 40)
        ctx.closePath()
        ctx.fill()
      }
    }
  })
  t.center.set(0.5, 0.5)
  t.rotation = Math.PI / 2
  return t
}

/** Irregular grey stones with mortar for the house foundation. */
export function stoneWall() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#4f4b45'
    ctx.fillRect(0, 0, 256, 256)
    let y = 0
    while (y < 256) {
      const h = 26 + rnd() * 14
      let x = -rnd() * 30
      while (x < 256) {
        const w = 36 + rnd() * 40
        const v = 120 + rnd() * 60
        ctx.fillStyle = rgb(v, v * 0.97, v * 0.92)
        ctx.beginPath()
        ctx.roundRect(x + 2, y + 2, w - 4, h - 4, 8)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.12)'
        ctx.fillRect(x + 6, y + 4, w - 14, 3)
        x += w
      }
      y += h
    }
  })
}

/** Fine sand speckle. */
export function sandTexture() {
  return canvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#efd8a8'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 5000; i++) {
        const v = rnd()
        ctx.fillStyle = v > 0.5 ? `rgba(255,248,228,${0.25 + rnd() * 0.3})` : `rgba(170,130,80,${0.12 + rnd() * 0.2})`
        ctx.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 1.5, 1 + rnd() * 1.5)
      }
    },
    { repeat: [36, 6] },
  )
}

/** Palm frond with individual leaflets on a transparent background (u = along frond). */
export function frondTexture() {
  return canvasTexture(
    512,
    128,
    (ctx) => {
      ctx.clearRect(0, 0, 512, 128)
      ctx.lineCap = 'round'
      for (let x = 10; x < 505; x += 5) {
        const t = x / 512
        const len = 60 * Math.sin(Math.PI * Math.min(1, t * 1.08)) * (1 - 0.25 * t)
        for (const s of [-1, 1]) {
          const g = 110 + rnd() * 60
          ctx.strokeStyle = rgb(50 + rnd() * 30, g, 30 + rnd() * 20)
          ctx.lineWidth = 3.2
          ctx.beginPath()
          ctx.moveTo(x, 64)
          ctx.quadraticCurveTo(x + len * 0.25, 64 + s * len * 0.6, x + len * 0.55, 64 + s * len)
          ctx.stroke()
        }
      }
      ctx.strokeStyle = '#6b7a2e'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(0, 64)
      ctx.lineTo(505, 64)
      ctx.stroke()
    },
    { wrap: false },
  )
}

/** Dried straw for the beach umbrella. */
export function thatchTexture() {
  return canvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#a9824a'
      ctx.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 900; i++) {
        const x = rnd() * 256
        const v = 140 + rnd() * 80
        ctx.strokeStyle = rgb(v, v * 0.78, v * 0.45)
        ctx.lineWidth = 1 + rnd() * 1.5
        ctx.beginPath()
        ctx.moveTo(x, rnd() * 40)
        ctx.lineTo(x + rnd() * 6 - 3, 256)
        ctx.stroke()
      }
    },
    { repeat: [4, 1] },
  )
}

/** Striped hammock fabric. */
export function hammockTexture() {
  return canvasTexture(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#f1e6cf'
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#c9714a'
      for (let y = 8; y < 128; y += 32) ctx.fillRect(0, y, 128, 6)
      ctx.fillStyle = '#3d8b8b'
      for (let y = 20; y < 128; y += 32) ctx.fillRect(0, y, 128, 3)
    },
    { repeat: [1, 1] },
  )
}

/** Big "Vedaverse" board with a palm + waves logo. */
export function vedaverseSign() {
  return canvasTexture(
    1024,
    300,
    (ctx) => {
      ctx.fillStyle = '#ead6ae'
      ctx.fillRect(0, 0, 1024, 300)
      for (let i = 0; i < 70; i++) {
        ctx.strokeStyle = `rgba(120,80,40,${0.05 + rnd() * 0.1})`
        ctx.lineWidth = 1 + rnd() * 2
        const y = rnd() * 300
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(300, y + rnd() * 10 - 5, 700, y + rnd() * 10 - 5, 1024, y)
        ctx.stroke()
      }
      ctx.strokeStyle = '#5a3a20'
      ctx.lineWidth = 14
      ctx.strokeRect(10, 10, 1004, 280)

      // Logo: palm tree over waves
      ctx.save()
      ctx.translate(512, 70)
      ctx.strokeStyle = '#1f3b4d'
      ctx.fillStyle = '#1f3b4d'
      ctx.lineWidth = 7
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(4, 42)
      ctx.quadraticCurveTo(10, 10, 0, -22)
      ctx.stroke()
      for (const [dx, dy] of [[-44, -10], [-30, -36], [6, -44], [40, -30], [46, -6]]) {
        ctx.beginPath()
        ctx.moveTo(0, -22)
        ctx.quadraticCurveTo(dx * 0.5, dy - 14, dx, dy)
        ctx.quadraticCurveTo(dx * 0.55, dy - 4, 0, -22)
        ctx.fill()
      }
      ctx.strokeStyle = '#1b8aa0'
      ctx.lineWidth = 6
      for (const [y, w] of [[48, 80], [60, 62]]) {
        ctx.beginPath()
        ctx.moveTo(-w, y)
        for (let x = -w; x <= w; x += 20) ctx.quadraticCurveTo(x + 5, y - 7, x + 10, y)
        ctx.stroke()
      }
      ctx.restore()

      ctx.fillStyle = '#1d2733'
      ctx.font = 'bold 120px Georgia, "Times New Roman", serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('Vedaverse', 512, 205)
    },
    { wrap: false },
  )
}

/** Small direction board text for the signpost. */
export function boardTexture(text) {
  return canvasTexture(
    512,
    110,
    (ctx) => {
      ctx.fillStyle = '#c99b62'
      ctx.fillRect(0, 0, 512, 110)
      for (let i = 0; i < 18; i++) {
        ctx.strokeStyle = `rgba(90,55,25,${0.08 + rnd() * 0.12})`
        ctx.lineWidth = 1.5
        const y = rnd() * 110
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(512, y + rnd() * 6 - 3)
        ctx.stroke()
      }
      ctx.fillStyle = '#3a2312'
      ctx.font = 'bold 50px Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, 256, 58)
    },
    { wrap: false },
  )
}


/** RellyBee Creative Studio wooden signboard with honeybee emblem. */
export function rellybeeSign() {
  return canvasTexture(512, 160, (ctx, w, h) => {
    ctx.fillStyle = '#1c1917'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#eab308'
    ctx.lineWidth = 6
    ctx.strokeRect(8, 8, w - 16, h - 16)

    // Honeybee emblem on left
    ctx.save()
    ctx.translate(64, h / 2)
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)'
    ctx.beginPath()
    ctx.ellipse(-8, -16, 12, 7, -0.4, 0, Math.PI * 2)
    ctx.ellipse(8, -16, 12, 7, 0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#eab308'
    ctx.beginPath()
    ctx.ellipse(0, 2, 20, 14, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1c1917'
    ctx.fillRect(-7, -11, 5, 26)
    ctx.fillRect(4, -11, 5, 26)
    ctx.restore()

    ctx.fillStyle = '#fef3c7'
    ctx.font = 'bold 52px Georgia, serif'
    ctx.fillText('RellyBee', 112, 78)
    ctx.fillStyle = '#facc15'
    ctx.font = '600 22px system-ui, sans-serif'
    ctx.fillText('CREATIVE STUDIO', 116, 118)
  }, { wrap: false })
}

/** Original fictional movie poster artwork (no copyrighted film imagery). */
export function fictionalPoster(title, subtitle, bg1 = '#1e1b4b', bg2 = '#f59e0b') {
  return canvasTexture(192, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, bg1)
    g.addColorStop(1, '#090d16')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = bg2
    ctx.beginPath()
    ctx.arc(w / 2, h * 0.42, 46, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#0f172a'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.65)
    ctx.lineTo(w * 0.45, h * 0.48)
    ctx.lineTo(w, h * 0.68)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fef3c7'
    ctx.font = 'bold 20px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText(title, w / 2, h - 46)
    ctx.fillStyle = '#facc15'
    ctx.font = '12px system-ui'
    ctx.fillText(subtitle, w / 2, h - 22)
  }, { wrap: false })
}
