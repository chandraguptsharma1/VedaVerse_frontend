import { BRAND, drawBee } from './studioTextures'

/*
 * Live screen drawings inside RellyBee. They render ONLY what the studio store holds:
 * with no projects every screen shows an honest idle / "no data" state. Anything driven by the demo
 * switch is stamped DEMO so it can never be mistaken for real work.
 *
 * `st` shape (see studioScreenState in useStudioStore):
 *   { demo, backend, projects:[{title,stage,status}], counts:{stage:n}, recording, rendering:{title,progress}|null,
 *     screening:string|null, editing:string|null, published:n, analytics:null|{...} }
 */

const font = (px, w = 400) => `${w} ${px}px "Segoe UI", "Trebuchet MS", sans-serif`

function chrome(ctx, w, h, title, st, accent = BRAND.honey) {
  ctx.fillStyle = '#16171b'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#202228'
  ctx.fillRect(0, 0, w, 34)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 6, 34)
  ctx.fillStyle = BRAND.cream
  ctx.font = font(18, 600)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.fillText(title, 16, 18)
  if (st?.demo) {
    ctx.fillStyle = '#c2410c'
    ctx.fillRect(w - 78, 7, 70, 20)
    ctx.fillStyle = '#fff'
    ctx.font = font(13, 700)
    ctx.textAlign = 'center'
    ctx.fillText('DEMO DATA', w - 43, 18)
  }
  ctx.textAlign = 'left'
}

function idle(ctx, w, h, lines) {
  ctx.fillStyle = '#7d8088'
  ctx.font = font(18)
  ctx.textAlign = 'center'
  lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 - 10 + i * 26))
  ctx.textAlign = 'left'
}

export function drawTimeline(ctx, w, h, st, t = 0) {
  chrome(ctx, w, h, 'TIMELINE', st, '#3d72d6')
  const clip = st?.editing
  if (!clip) return idle(ctx, w, h, ['No edit in progress', 'Timeline is empty'])
  const tracks = [['V2', '#3d72d6'], ['V1', '#e9a826'], ['A1', '#3f9e86'], ['A2', '#8f6cc4']]
  tracks.forEach(([n, c], i) => {
    const y = 52 + i * 44
    ctx.fillStyle = '#1e2026'
    ctx.fillRect(40, y, w - 52, 36)
    ctx.fillStyle = '#8a8d96'
    ctx.font = font(14, 600)
    ctx.fillText(n, 10, y + 20)
    let x = 46 + ((i * 37) % 40)
    for (let k = 0; k < 5; k++) {
      const len = 50 + ((i * 53 + k * 71) % 90)
      ctx.fillStyle = c
      ctx.globalAlpha = 0.8
      ctx.fillRect(x, y + 4, len, 28)
      x += len + 6
      if (x > w - 40) break
    }
    ctx.globalAlpha = 1
  })
  const px = 40 + ((t * 18) % (w - 70))
  ctx.fillStyle = '#ff5a4d'
  ctx.fillRect(px, 42, 2, h - 52)
  ctx.fillStyle = BRAND.cream
  ctx.font = font(13)
  ctx.fillText(String(clip).slice(0, 38), 14, h - 12)
}

export function drawWaveform(ctx, w, h, st, t = 0) {
  chrome(ctx, w, h, st?.recording ? 'AUDIO · RECORDING' : 'AUDIO · STANDBY', st, st?.recording ? '#e5484d' : '#6b7280')
  const mid = (h + 34) / 2
  ctx.strokeStyle = '#2a2d35'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, mid)
  ctx.lineTo(w, mid)
  ctx.stroke()
  ctx.strokeStyle = st?.recording ? '#4ade80' : '#4b5563'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let x = 0; x < w; x += 3) {
    // a live voice trace only while a recording task is genuinely active; otherwise a flat standby line
    const amp = st?.recording ? (0.35 + 0.65 * Math.abs(Math.sin(x * 0.045 + t * 3.1) * Math.sin(x * 0.013 - t * 1.7))) * (h * 0.3) : 1.5
    const y = mid + Math.sin(x * 0.7 + t * 9) * amp * (st?.recording ? 1 : 0.4)
    x ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
  }
  ctx.stroke()
  ctx.fillStyle = '#8a8d96'
  ctx.font = font(13)
  ctx.fillText(st?.recording ? 'Take in progress' : 'No recording task', 12, h - 12)
}

export function drawRender(ctx, w, h, st) {
  chrome(ctx, w, h, 'RENDER QUEUE', st, '#e9a826')
  const r = st?.rendering
  if (!r) return idle(ctx, w, h, ['No render jobs', st?.backend === 'unavailable' ? 'No rendering backend connected' : ''])
  ctx.fillStyle = BRAND.cream
  ctx.font = font(18, 600)
  ctx.fillText(String(r.title).slice(0, 28), 16, 74)
  ctx.fillStyle = '#2a2d35'
  ctx.fillRect(16, 96, w - 32, 22)
  ctx.fillStyle = BRAND.honey
  ctx.fillRect(16, 96, (w - 32) * Math.min(1, r.progress ?? 0), 22)
  ctx.fillStyle = '#8a8d96'
  ctx.font = font(14)
  ctx.fillText(r.progress == null ? 'Status: marked as rendering' : `${Math.round(r.progress * 100)}%`, 16, 142)
}

export function drawDirector(ctx, w, h, st) {
  chrome(ctx, w, h, 'CREATIVE DIRECTOR · PROJECTS', st)
  const list = (st?.projects || []).slice(0, 6)
  if (!list.length) return idle(ctx, w, h, ['No active content projects', 'Create one from the RellyBee dashboard'])
  list.forEach((p, i) => {
    const y = 50 + i * 34
    ctx.fillStyle = i % 2 ? '#1b1d22' : '#202228'
    ctx.fillRect(10, y, w - 20, 30)
    ctx.fillStyle = BRAND.cream
    ctx.font = font(16, 600)
    ctx.fillText(String(p.title).slice(0, 26), 20, y + 16)
    ctx.fillStyle = BRAND.honeyLight
    ctx.font = font(13)
    ctx.textAlign = 'right'
    ctx.fillText(`${p.stage}${p.status === 'awaiting_approval' ? ' · needs approval' : ''}`, w - 18, y + 16)
    ctx.textAlign = 'left'
  })
}

export function drawChannel(ctx, w, h, st) {
  chrome(ctx, w, h, 'CHANNEL DESK', st, '#33343a')
  const rows = [
    ['Publishing queue', st?.counts?.publishing ?? 0],
    ['Awaiting human approval', st?.counts?.human_approval ?? 0],
    ['Published (recorded)', st?.published ?? 0],
  ]
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = '#9a9da6'
    ctx.font = font(16)
    ctx.fillText(k, 16, 70 + i * 34)
    ctx.fillStyle = BRAND.honey
    ctx.font = font(22, 700)
    ctx.textAlign = 'right'
    ctx.fillText(String(v), w - 16, 70 + i * 34)
    ctx.textAlign = 'left'
  })
  ctx.fillStyle = '#6b7280'
  ctx.font = font(14)
  ctx.fillText(st?.analytics ? 'Analytics connected' : 'Analytics: not connected', 16, h - 14)
}

export function drawDesign(ctx, w, h, st) {
  chrome(ctx, w, h, 'DESIGN · THUMBNAILS', st, '#e2587a')
  const n = st?.counts?.assets ?? 0
  const cols = ['#1c2b4a', '#173e3b', '#4a2147', '#25262b']
  for (let i = 0; i < 4; i++) {
    const x = 14 + (i % 2) * ((w - 42) / 2 + 14)
    const y = 50 + Math.floor(i / 2) * ((h - 80) / 2 + 8)
    ctx.fillStyle = cols[i]
    ctx.fillRect(x, y, (w - 42) / 2, (h - 80) / 2)
    ctx.fillStyle = BRAND.honey
    ctx.globalAlpha = 0.8
    ctx.beginPath()
    ctx.arc(x + 40, y + 36, 18, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.fillStyle = '#8a8d96'
  ctx.font = font(13)
  ctx.fillText(n ? `${n} project(s) in visual asset stage` : 'Sample layouts only · no asset jobs', 14, h - 10)
}

export function drawTheatre(ctx, w, h, st, t = 0) {
  ctx.fillStyle = '#f2eddf'
  ctx.fillRect(0, 0, w, h)
  if (st?.screening) {
    const g = ctx.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#1c2b4a')
    g.addColorStop(1, '#0b0c10')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = BRAND.honey
    ctx.textAlign = 'center'
    ctx.font = '700 44px Georgia, serif'
    ctx.fillText('REVIEW SCREENING', w / 2, h / 2 - 30)
    ctx.fillStyle = BRAND.cream
    ctx.font = '28px Georgia, serif'
    ctx.fillText(String(st.screening).slice(0, 34), w / 2, h / 2 + 18)
    if (st.demo) {
      ctx.fillStyle = '#fb923c'
      ctx.font = font(22, 700)
      ctx.fillText('DEMO DATA', w / 2, h - 36)
    }
    const k = (Math.sin(t * 7) + 1) * 0.02
    ctx.fillStyle = `rgba(255,255,255,${0.04 + k})`
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'left'
    return
  }
  ctx.fillStyle = '#8a8d96'
  ctx.textAlign = 'center'
  drawBee(ctx, w / 2, h / 2 - 20, 1.7)
  ctx.font = '600 30px Georgia, serif'
  ctx.fillStyle = BRAND.charcoal
  ctx.fillText('RellyBee Screening Room', w / 2, h / 2 + 52)
  ctx.font = font(18)
  ctx.fillStyle = '#7d8088'
  ctx.fillText('Nothing is screening', w / 2, h / 2 + 84)
  ctx.textAlign = 'left'
}

export function drawTaskBoard(ctx, w, h, st) {
  ctx.fillStyle = '#d9c8a0'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = BRAND.charcoal
  ctx.font = font(22, 700)
  ctx.fillText('PRODUCTION BOARD', 14, 28)
  if (st?.demo) {
    ctx.fillStyle = '#c2410c'
    ctx.font = font(15, 700)
    ctx.fillText('DEMO DATA', w - 110, 26)
  }
  const cols = [['Research', ['research', 'ideas']], ['Writing', ['director_approval', 'script', 'voiceover']], ['Making', ['assets', 'editing', 'rendering']], ['Ship', ['review', 'rights', 'human_approval', 'publishing', 'analytics']]]
  const cw = (w - 20) / 4
  cols.forEach(([name, stages], i) => {
    const x = 10 + i * cw
    ctx.fillStyle = 'rgba(37,38,43,0.12)'
    ctx.fillRect(x, 40, cw - 6, h - 50)
    ctx.fillStyle = BRAND.charcoal
    ctx.font = font(15, 700)
    ctx.fillText(name, x + 6, 58)
    let y = 70
    for (const p of st?.projects || []) {
      if (!stages.includes(p.stageId) || y > h - 40) continue
      ctx.fillStyle = BRAND.honeyLight
      ctx.fillRect(x + 5, y, cw - 16, 30)
      ctx.fillStyle = BRAND.charcoal
      ctx.font = font(12, 600)
      ctx.fillText(String(p.title).slice(0, 14), x + 9, y + 19)
      y += 36
    }
  })
  if (!(st?.projects || []).length) {
    ctx.fillStyle = '#5b5e66'
    ctx.font = font(16)
    ctx.textAlign = 'center'
    ctx.fillText('No projects yet', w / 2, h / 2 + 10)
    ctx.textAlign = 'left'
  }
}
