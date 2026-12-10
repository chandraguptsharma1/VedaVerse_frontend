import * as THREE from 'three'
import { canvasScreen } from '../kit'

/*
 * Canvas art for RellyBee. Everything here is ORIGINAL artwork drawn procedurally — fictional film titles,
 * abstract posters and storyboard sketches. No third-party film imagery is embedded anywhere.
 */

export const BRAND = {
  honey: '#e9a826',
  honeyLight: '#f6cf62',
  charcoal: '#25262b',
  cream: '#f4ead2',
  wood: '#8a5a33',
}

const hex = (ctx, cx, cy, r, rot = Math.PI / 6) => {
  ctx.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = rot + (i * Math.PI) / 3
    const x = cx + Math.cos(a) * r
    const y = cy + Math.sin(a) * r
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  }
  ctx.closePath()
}

function wood(ctx, w, h, base = '#a9743f') {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 26; i++) {
    ctx.strokeStyle = `rgba(60,32,12,${0.07 + (i % 5) * 0.025})`
    ctx.lineWidth = 1.5
    const y = (i / 26) * h + ((i * 37) % 7)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2)
    ctx.stroke()
  }
}

/** Little honeybee mark (body, stripes, wings). */
export function drawBee(ctx, x, y, s, rot = -0.35) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.scale(s, s)
  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.beginPath()
  ctx.ellipse(-6, -15, 9, 14, -0.5, 0, Math.PI * 2)
  ctx.ellipse(8, -15, 9, 14, 0.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = BRAND.charcoal
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = BRAND.honey
  ctx.beginPath()
  ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(0, 0, 14, 19, 0, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = BRAND.charcoal
  ctx.fillRect(-16, -6, 32, 6)
  ctx.fillRect(-16, 7, 32, 6)
  ctx.restore()
  ctx.fillStyle = BRAND.charcoal
  ctx.beginPath()
  ctx.arc(0, -19, 7, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = BRAND.charcoal
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(-3, -25)
  ctx.quadraticCurveTo(-8, -33, -12, -31)
  ctx.moveTo(3, -25)
  ctx.quadraticCurveTo(8, -33, 12, -31)
  ctx.stroke()
  ctx.restore()
}

/** The studio signboard: exactly "RellyBee" with "Creative Studio" underneath. */
export function signTexture() {
  const s = canvasScreen(1024, 360, (ctx, w, h) => {
    wood(ctx, w, h, '#7a4a28')
    // honey inset panel
    ctx.fillStyle = BRAND.charcoal
    ctx.fillRect(22, 22, w - 44, h - 44)
    ctx.strokeStyle = BRAND.honey
    ctx.lineWidth = 8
    ctx.strokeRect(34, 34, w - 68, h - 68)
    // honeycomb corner motif
    ctx.fillStyle = 'rgba(233,168,38,0.22)'
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      hex(ctx, w - 86 - c * 40 + (r % 2) * 20, 70 + r * 35, 19)
      ctx.fill()
    }
    drawBee(ctx, 118, 150, 2.1)
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = BRAND.honey
    ctx.font = '700 150px "Trebuchet MS", "Segoe UI", sans-serif'
    ctx.fillText('RellyBee', 205, 150)
    ctx.fillStyle = BRAND.cream
    ctx.font = '500 52px "Trebuchet MS", "Segoe UI", sans-serif'
    ctx.fillText('C R E A T I V E   S T U D I O', 212, 262)
  })
  s.texture.anisotropy = 8
  return s
}

/** Directional sign boards (path signpost). */
export function arrowBoard(text, sub) {
  const s = canvasScreen(512, 128, (ctx, w, h) => {
    wood(ctx, w, h, '#b98a52')
    ctx.fillStyle = '#2d1a0c'
    ctx.font = '700 52px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, w / 2, sub ? 50 : 66)
    if (sub) {
      ctx.font = '400 28px Georgia, serif'
      ctx.fillStyle = '#5a3a1c'
      ctx.fillText(sub, w / 2, 98)
    }
  })
  return s.texture
}

/** Small desk/wall nameplate. */
export function nameplate(name, role, color) {
  const s = canvasScreen(256, 80, (ctx, w, h) => {
    ctx.fillStyle = BRAND.charcoal
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 10, h)
    ctx.fillStyle = BRAND.cream
    ctx.font = '700 34px "Trebuchet MS", sans-serif'
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.fillText(name, 24, 38)
    ctx.fillStyle = BRAND.honeyLight
    ctx.font = '400 20px "Trebuchet MS", sans-serif'
    ctx.fillText(role, 24, 64)
  })
  return s.texture
}

// ---------------------------------------------------------------- original fictional posters
const POSTERS = [
  { title: 'THE LAST\nLANTERN', tag: 'a story told in light', bg: ['#1c2b4a', '#e9a826'], kind: 'lantern' },
  { title: 'MONSOON\nCITY', tag: 'every drop has a name', bg: ['#173e3b', '#9ad0c2'], kind: 'rain' },
  { title: 'ORBIT OF\nBEES', tag: 'a hive among the stars', bg: ['#25262b', '#f6cf62'], kind: 'hex' },
  { title: 'PAPER\nMOONS', tag: 'fold the night in two', bg: ['#4a2147', '#f4ead2'], kind: 'moon' },
]
export const POSTER_COUNT = POSTERS.length

export function posterTexture(i) {
  const P = POSTERS[i % POSTERS.length]
  const s = canvasScreen(300, 440, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, P.bg[0])
    g.addColorStop(1, '#0b0c10')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.save()
    ctx.fillStyle = P.bg[1]
    ctx.strokeStyle = P.bg[1]
    if (P.kind === 'lantern') {
      const rg = ctx.createRadialGradient(w / 2, 190, 6, w / 2, 190, 140)
      rg.addColorStop(0, 'rgba(255,225,140,0.9)')
      rg.addColorStop(1, 'rgba(255,225,140,0)')
      ctx.fillStyle = rg
      ctx.fillRect(0, 40, w, 300)
      ctx.fillStyle = P.bg[1]
      ctx.fillRect(w / 2 - 22, 150, 44, 70)
      ctx.fillRect(w / 2 - 30, 144, 60, 8)
      ctx.fillRect(w / 2 - 30, 218, 60, 8)
      ctx.fillStyle = '#0b0c10'
      ctx.beginPath()
      ctx.moveTo(0, 440)
      ctx.lineTo(0, 330)
      ctx.quadraticCurveTo(110, 290, w, 340)
      ctx.lineTo(w, 440)
      ctx.fill()
    } else if (P.kind === 'rain') {
      ctx.lineWidth = 2
      for (let i = 0; i < 60; i++) {
        const x = (i * 53) % w
        const y = (i * 97) % 300
        ctx.globalAlpha = 0.25 + (i % 4) * 0.15
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - 8, y + 34)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = '#0b0c10'
      for (let i = 0; i < 7; i++) ctx.fillRect(10 + i * 42, 300 - (i % 3) * 36 - 20, 34, 200)
    } else if (P.kind === 'hex') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
        ctx.globalAlpha = 0.25 + ((r + c) % 3) * 0.25
        hex(ctx, 70 + c * 60 + (r % 2) * 30, 80 + r * 52, 27)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      drawBee(ctx, w / 2 + 40, 280, 2.4, 0.5)
    } else {
      ctx.beginPath()
      ctx.arc(w / 2, 190, 78, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = P.bg[0]
      ctx.beginPath()
      ctx.arc(w / 2 + 34, 170, 70, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = P.bg[1]
      for (let i = 0; i < 26; i++) ctx.fillRect((i * 71) % w, (i * 43) % 120 + 20, 2, 2)
    }
    ctx.restore()
    ctx.fillStyle = '#f4ead2'
    ctx.textAlign = 'center'
    ctx.font = '700 46px Georgia, serif'
    P.title.split('\n').forEach((line, k) => ctx.fillText(line, w / 2, 352 + k * 46))
    ctx.font = 'italic 17px Georgia, serif'
    ctx.fillStyle = P.bg[1]
    ctx.fillText(P.tag, w / 2, 430)
  })
  return s.texture
}

/** Storyboard panel sketch (abstract frames). */
export function storyboardTexture() {
  const s = canvasScreen(1024, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f4ead2'
    ctx.fillRect(0, 0, w, h)
    const cols = 4
    const rows = 2
    const pw = (w - 50) / cols
    const ph = (h - 40) / rows
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = 14 + c * (pw + 7)
      const y = 14 + r * (ph + 12)
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(x, y, pw, ph - 26)
      ctx.strokeStyle = '#25262b'
      ctx.lineWidth = 3
      ctx.strokeRect(x, y, pw, ph - 26)
      ctx.strokeStyle = '#555'
      ctx.lineWidth = 2
      const k = r * cols + c
      ctx.beginPath()
      ctx.moveTo(x + 12, y + ph - 70)
      ctx.lineTo(x + pw * 0.4, y + 40 + (k % 3) * 14)
      ctx.lineTo(x + pw * 0.7, y + ph - 90)
      ctx.lineTo(x + pw - 12, y + 60 + (k % 2) * 20)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + pw * (0.25 + (k % 4) * 0.15), y + 34, 12 + (k % 3) * 3, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#25262b'
      ctx.font = '16px "Segoe UI", sans-serif'
      ctx.fillText(`SC ${String(k + 1).padStart(2, '0')}`, x + 4, y + ph - 6)
    }
  })
  return s.texture
}

/** Honeycomb rug. */
export function rugTexture() {
  const s = canvasScreen(512, 400, (ctx, w, h) => {
    ctx.fillStyle = '#2b2c32'
    ctx.fillRect(0, 0, w, h)
    const r = 30
    for (let row = -1; row < 9; row++) for (let col = -1; col < 10; col++) {
      const x = col * r * 1.75 + (row % 2) * r * 0.875
      const y = row * r * 1.5
      hex(ctx, x, y, r - 3, Math.PI / 6)
      ctx.fillStyle = (row + col) % 3 === 0 ? BRAND.honey : (row + col) % 3 === 1 ? '#d58f1c' : '#3a3b42'
      ctx.fill()
    }
    ctx.strokeStyle = BRAND.cream
    ctx.lineWidth = 12
    ctx.strokeRect(6, 6, w - 12, h - 12)
    ctx.strokeStyle = BRAND.charcoal
    ctx.lineWidth = 6
    ctx.strokeRect(18, 18, w - 36, h - 36)
  })
  return s.texture
}

export function colourPaletteTexture() {
  const s = canvasScreen(256, 96, (ctx, w, h) => {
    ctx.fillStyle = BRAND.cream
    ctx.fillRect(0, 0, w, h)
    const cols = [BRAND.honey, BRAND.honeyLight, BRAND.charcoal, '#e2587a', '#3f9e86', '#3d72d6', '#8f6cc4', '#d9c8a0']
    cols.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.fillRect(10 + i * 30, 12, 26, 52)
    })
    ctx.fillStyle = BRAND.charcoal
    ctx.font = '12px sans-serif'
    ctx.fillText('RELLYBEE PALETTE', 10, 84)
  })
  return s.texture
}

export function thumbnailTexture(i) {
  const pal = [['#1c2b4a', '#e9a826'], ['#173e3b', '#9ad0c2'], ['#4a2147', '#f4ead2'], ['#25262b', '#f6cf62']][i % 4]
  const s = canvasScreen(320, 180, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, pal[0])
    g.addColorStop(1, '#0b0c10')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = pal[1]
    ctx.beginPath()
    ctx.arc(80 + i * 30, 90, 40, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '700 34px Georgia, serif'
    ctx.fillStyle = '#f4ead2'
    ctx.fillText(['WHY?', 'THE END', 'EP. 01', 'TOP 5'][i % 4], 150, 110)
    ctx.strokeStyle = pal[1]
    ctx.lineWidth = 6
    ctx.strokeRect(3, 3, w - 6, h - 6)
  })
  return s.texture
}

export { hex as drawHex, wood as drawWood }
export const _THREE = THREE
