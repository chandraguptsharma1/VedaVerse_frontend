/* Canvas painters for in-world screens and boards. Data-driven screens only show real store data. */

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`
const clip = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '')

function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = String(text || '').split(/\s+/)
  let line = ''
  let lines = 0
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH)
      lines++
      line = w
      if (lines >= maxLines) return lines
    } else line = test
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineH)
    lines++
  }
  return lines
}

function panel(ctx, x, y, w, h, fill = 'rgba(255,255,255,0.06)') {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, 10)
  ctx.fill()
}

/** Founder cabin: company performance dashboard (live store data). */
export function drawDashboard(ctx, w, h, s = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#0f2233')
  g.addColorStop(1, '#0a1622')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#f3e3c3'
  ctx.font = 'bold 30px Georgia, serif'
  ctx.fillText('Vedaverse · Company Performance', 26, 46)
  ctx.fillStyle = s.connected ? '#34d399' : '#f59e0b'
  ctx.beginPath()
  ctx.arc(w - 40, 36, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.font = '15px system-ui'
  ctx.fillStyle = '#9fb3c8'
  ctx.textAlign = 'right'
  ctx.fillText(s.connected ? 'LIVE' : 'OFFLINE', w - 56, 41)
  ctx.textAlign = 'left'

  const stats = s.stats || {}
  const kpis = [
    ['Live MRR', inr(stats.mrr_inr), '#34d399'],
    ['Total revenue', inr(stats.total_revenue_inr), '#60a5fa'],
    ['Sales', String(stats.sales_count || 0), '#fbbf24'],
    ['Live products', String(s.liveProducts ?? 0), '#a78bfa'],
    ['Opportunities', String(s.opportunities ?? 0), '#38bdf8'],
    ['MVP specs', String(s.specs ?? 0), '#f472b6'],
  ]
  const cw = (w - 52 - 5 * 12) / 6
  kpis.forEach(([label, value, color], i) => {
    const x = 26 + i * (cw + 12)
    panel(ctx, x, 70, cw, 92)
    ctx.fillStyle = '#9fb3c8'
    ctx.font = '14px system-ui'
    ctx.fillText(label, x + 12, 94)
    ctx.fillStyle = color
    ctx.font = 'bold 28px system-ui'
    ctx.fillText(clip(value, 9), x + 12, 138)
  })

  // revenue events bar chart (most recent on the right)
  panel(ctx, 26, 178, w * 0.58, h - 200)
  ctx.fillStyle = '#c9d6e3'
  ctx.font = 'bold 16px system-ui'
  ctx.fillText('Recent revenue events', 40, 202)
  const ev = (s.revenueEvents || []).slice(0, 14).reverse()
  const chartX = 40
  const chartY = 216
  const chartW = w * 0.58 - 28
  const chartH = h - 260
  if (!ev.length) {
    ctx.fillStyle = '#6b8097'
    ctx.font = '16px system-ui'
    ctx.fillText('No sales recorded yet', chartX, chartY + chartH / 2)
  } else {
    const max = Math.max(...ev.map((e) => e.amount_inr || 0), 1)
    const bw = chartW / ev.length
    ev.forEach((e, i) => {
      const bh = ((e.amount_inr || 0) / max) * (chartH - 10)
      ctx.fillStyle = e.event_type === 'subscription' ? '#34d399' : '#60a5fa'
      ctx.fillRect(chartX + i * bw + 3, chartY + chartH - bh, bw - 6, bh)
    })
  }

  // agents panel
  const ax = 26 + w * 0.58 + 14
  const aw = w - ax - 26
  panel(ctx, ax, 178, aw, h - 200)
  ctx.fillStyle = '#c9d6e3'
  ctx.font = 'bold 16px system-ui'
  ctx.fillText(`Team · ${s.working ?? 0} working`, ax + 14, 202)
  ;(s.agents || []).slice(0, 6).forEach((a, i) => {
    const y = 228 + i * ((h - 250) / 6)
    ctx.fillStyle = a.color || '#888'
    ctx.beginPath()
    ctx.arc(ax + 22, y - 5, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e6edf5'
    ctx.font = '15px system-ui'
    ctx.fillText(a.name, ax + 36, y)
    ctx.fillStyle = '#8aa0b6'
    ctx.textAlign = 'right'
    ctx.fillText(a.paused ? 'paused' : (a.status || 'idle').replace('_', ' '), ax + aw - 14, y)
    ctx.textAlign = 'left'
  })
}

/** Meeting room screen: top opportunities by ROI (live store data). */
export function drawPresentation(ctx, w, h, s = {}) {
  ctx.fillStyle = '#10202c'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#f3e3c3'
  ctx.font = 'bold 30px Georgia, serif'
  ctx.fillText('Pipeline review', 24, 46)
  ctx.fillStyle = '#8aa0b6'
  ctx.font = '15px system-ui'
  ctx.fillText('Top opportunities by ROI score', 24, 72)
  const opps = [...(s.opportunities || [])].sort((a, b) => (b.roi_score || 0) - (a.roi_score || 0)).slice(0, 3)
  if (!opps.length) {
    ctx.fillStyle = '#6b8097'
    ctx.font = '18px system-ui'
    ctx.fillText('No opportunities reported yet', 24, h / 2 + 10)
    return
  }
  opps.forEach((o, i) => {
    const y = 96 + i * ((h - 110) / 3)
    panel(ctx, 20, y, w - 40, (h - 130) / 3)
    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 26px system-ui'
    ctx.fillText(`${(o.roi_score || 0).toFixed(1)}`, 34, y + 40)
    ctx.fillStyle = '#e6edf5'
    ctx.font = 'bold 17px system-ui'
    ctx.fillText(clip(o.title, 42), 96, y + 28)
    ctx.fillStyle = '#8aa0b6'
    ctx.font = '14px system-ui'
    ctx.fillText(`${o.marketplace || ''} · ${o.pricing_tier || ''} · ${o.status || ''}`, 96, y + 50)
  })
}

/** Meeting room whiteboard: latest generated MVP spec (live store data). */
export function drawWhiteboard(ctx, w, h, s = {}) {
  ctx.fillStyle = '#f8f8f3'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#c9c9c0'
  ctx.lineWidth = 8
  ctx.strokeRect(4, 4, w - 8, h - 8)
  ctx.fillStyle = '#1f4e8c'
  ctx.font = 'bold 30px "Comic Sans MS", "Segoe Print", cursive'
  ctx.fillText('Weekend MVP plan', 26, 50)
  const spec = (s.productSpecs || [])[0]
  ctx.font = '20px "Comic Sans MS", "Segoe Print", cursive'
  if (!spec) {
    ctx.fillStyle = '#555'
    ctx.fillText('No MVP spec generated yet —', 26, 100)
    ctx.fillText('pick an opportunity and hit "Generate".', 26, 130)
  } else {
    ctx.fillStyle = '#b3261e'
    ctx.fillText(clip(spec.product_name, 34), 26, 92)
    ctx.fillStyle = '#333'
    ;(spec.weekend_build_plan || []).slice(0, 4).forEach((step, i) => {
      ctx.fillText(`${i + 1}. ${clip(step, 44)}`, 30, 132 + i * 32)
    })
  }
  // doodles
  ctx.strokeStyle = '#2f8f5a'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(w - 150, h - 40)
  ctx.lineTo(w - 110, h - 90)
  ctx.lineTo(w - 70, h - 60)
  ctx.lineTo(w - 30, h - 120)
  ctx.stroke()
}

/** Gaming TV: a little animated racing game. */
export function drawTv(ctx, w, h, t = 0) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5)
  sky.addColorStop(0, '#ff9a6a')
  sky.addColorStop(1, '#ffd38a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h * 0.5)
  ctx.fillStyle = '#2f9e6a'
  ctx.fillRect(0, h * 0.5, w, h * 0.5)
  ctx.fillStyle = '#555'
  ctx.beginPath()
  ctx.moveTo(w * 0.45, h * 0.5)
  ctx.lineTo(w * 0.55, h * 0.5)
  ctx.lineTo(w * 0.95, h)
  ctx.lineTo(w * 0.05, h)
  ctx.fill()
  ctx.fillStyle = '#fff'
  for (let i = 0; i < 6; i++) {
    const k = ((i / 6 + t * 0.6) % 1) ** 2
    const y = h * 0.5 + k * h * 0.5
    ctx.fillRect(w / 2 - 2 - k * 6, y, 4 + k * 12, 4 + k * 16)
  }
  const cx = w / 2 + Math.sin(t * 1.3) * w * 0.18
  ctx.fillStyle = '#e63946'
  ctx.fillRect(cx - 34, h * 0.78, 68, 30)
  ctx.fillStyle = '#1d3557'
  ctx.fillRect(cx - 24, h * 0.74, 48, 16)
  ctx.fillStyle = '#fff'
  ctx.font = 'bold 18px system-ui'
  ctx.fillText(`LAP 2/3   ${Math.floor(60 + ((t * 7) % 40))}s`, 14, 26)
}

/** Arcade cabinet: animated space shooter. */
export function drawArcade(ctx, w, h, t = 0) {
  ctx.fillStyle = '#05050f'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillRect((i * 53) % w, (i * 97 + t * 60) % h, 2, 2)
  }
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 6; c++) {
      ctx.fillStyle = ['#ff4d6d', '#ffd166', '#06d6a0'][r]
      ctx.fillRect(30 + c * 36 + Math.sin(t * 2) * 14, 30 + r * 26, 22, 14)
    }
  const px = w / 2 + Math.sin(t * 1.7) * w * 0.3
  ctx.fillStyle = '#4cc9f0'
  ctx.beginPath()
  ctx.moveTo(px, h - 40)
  ctx.lineTo(px - 16, h - 16)
  ctx.lineTo(px + 16, h - 16)
  ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.fillRect(px - 1, h - 40 - ((t * 300) % (h - 60)), 2, 10)
  ctx.font = 'bold 14px monospace'
  ctx.fillText(`SCORE ${String(Math.floor(t * 37) % 100000).padStart(5, '0')}`, 10, h - 4)
}

export function drawCafeMenu(ctx, w, h) {
  ctx.fillStyle = '#26302b'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#8a5a34'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, w - 14, h - 14)
  ctx.fillStyle = '#f1e6cf'
  ctx.font = 'bold 34px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText('Island Café', w / 2, 52)
  ctx.font = '22px "Segoe Print", cursive'
  ;['Filter coffee', 'Masala chai', 'Coconut water', 'Banana chips'].forEach((item, i) => ctx.fillText(item, w / 2, 96 + i * 32))
  ctx.textAlign = 'left'
}

export function drawPainting(ctx, w, h, kind = 0) {
  if (kind === 0) {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#ff9a6a')
    g.addColorStop(0.55, '#ffd38a')
    g.addColorStop(0.56, '#1fa3b5')
    g.addColorStop(1, '#0b6f8c')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff3c4'
    ctx.beginPath()
    ctx.arc(w * 0.6, h * 0.52, h * 0.16, Math.PI, 0)
    ctx.fill()
    ctx.strokeStyle = '#2b1d14'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(w * 0.2, h)
    ctx.quadraticCurveTo(w * 0.24, h * 0.6, w * 0.3, h * 0.3)
    ctx.stroke()
    ctx.fillStyle = '#2b1d14'
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.ellipse(w * 0.3, h * 0.3, w * 0.16, 8, i * 0.55, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (kind === 1) {
    ctx.fillStyle = '#efe6d2'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#2f6f4a'
    ctx.lineWidth = 4
    for (let i = 0; i < 14; i++) {
      ctx.beginPath()
      ctx.moveTo(w / 2, h * 0.9)
      ctx.quadraticCurveTo(w / 2 + (i - 7) * 14, h * 0.5, w / 2 + (i - 7) * 26, h * 0.1 + Math.abs(i - 7) * 10)
      ctx.stroke()
    }
  } else {
    ctx.fillStyle = '#1d3557'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#f1faee'
    ctx.font = 'bold 40px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('Ideas', w / 2, h * 0.42)
    ctx.fillText('live here.', w / 2, h * 0.62)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#e63946'
    ctx.fillRect(w * 0.3, h * 0.72, w * 0.4, 6)
  }
}

export function drawRug(ctx, w, h, [base, stripe, edge] = ['#b5654a', '#e8c9a0', '#7a3a26']) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = edge
  ctx.lineWidth = 14
  ctx.strokeRect(10, 10, w - 20, h - 20)
  ctx.fillStyle = stripe
  for (let i = 1; i < 6; i++) ctx.fillRect(30, (h * i) / 6 - 4, w - 60, 8)
  ctx.strokeStyle = stripe
  ctx.lineWidth = 3
  for (let i = 0; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(w / 2, h / 2)
    ctx.lineTo(w / 2 + Math.cos(i * 0.63) * w * 0.3, h / 2 + Math.sin(i * 0.63) * h * 0.3)
    ctx.stroke()
  }
}

export function drawNameplate(ctx, w, h, name = '', role = '', color = '#888') {
  ctx.fillStyle = '#d9b27c'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 12, h)
  ctx.fillStyle = '#2b1a0e'
  ctx.font = 'bold 44px Georgia, serif'
  ctx.fillText(name, 26, 52)
  ctx.font = '22px system-ui'
  ctx.fillStyle = '#5a3a20'
  ctx.fillText(role, 28, 86)
}

/** Agent monitor: real status + the agent's latest log line; animated code while working. */
export function drawMonitor(ctx, w, h, d = {}) {
  const { name = '', color = '#38bdf8', status = 'idle', paused = false, log = '', t = 0, amount = 0 } = d
  const working = !paused && (status === 'scanning' || status === 'writing_spec' || status === 'delivering_report')
  if (paused || status === 'lounge') {
    ctx.fillStyle = '#0b0f17'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#4b5563'
    ctx.font = 'bold 22px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(`${name} · off duty`, w / 2, h / 2)
    ctx.textAlign = 'left'
    return
  }
  if (status === 'celebrating_sale') {
    ctx.fillStyle = '#064e3b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#6ee7b7'
    ctx.font = 'bold 46px system-ui'
    ctx.textAlign = 'center'
    ctx.fillText(amount ? `+${inr(amount)}` : 'New sale!', w / 2, h / 2 + 8)
    ctx.font = '18px system-ui'
    ctx.fillText('Revenue webhook received', w / 2, h / 2 + 40)
    ctx.textAlign = 'left'
    return
  }
  ctx.fillStyle = working ? '#0f1b2b' : '#132231'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, w, 26)
  ctx.fillStyle = '#0b1220'
  ctx.font = 'bold 16px system-ui'
  ctx.fillText(`${name} — ${paused ? 'paused' : status.replace('_', ' ')}`, 10, 18)
  if (working) {
    const palette = ['#93c5fd', '#fca5a5', '#fcd34d', '#86efac', '#c4b5fd']
    const off = Math.floor(t * 6)
    for (let i = 0; i < 6; i++) {
      const k = (i + off) % 17
      ctx.fillStyle = palette[k % palette.length]
      ctx.fillRect(14 + (k % 4) * 14, 40 + i * 13, 40 + ((k * 37) % 140), 6)
    }
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(14, h - 22, w - 28, 8)
    ctx.fillStyle = color
    ctx.fillRect(14, h - 22, (w - 28) * ((t * 0.15) % 1), 8)
  } else {
    ctx.fillStyle = '#5b7083'
    ctx.font = 'bold 20px Georgia, serif'
    ctx.fillText('Vedaverse', 14, 62)
    ctx.font = '14px system-ui'
    ctx.fillText('Standing by for the next cycle', 14, 84)
  }
  ctx.fillStyle = '#cbd5e1'
  ctx.font = '13px system-ui'
  wrap(ctx, log ? `› ${log}` : '› no activity logged yet', 14, working ? 132 : 110, w - 28, 16, 2)
}


/** Media Studio Wing: live 6-agent trailer & video production pipeline screen. */
export function drawMediaScreen(ctx, w, h, s = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#1a1026')
  g.addColorStop(1, '#0c0814')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = '#fbbf24'
  ctx.font = 'bold 24px Georgia, serif'
  ctx.fillText('VedaVerse · Media & Trailer Studio', 22, 38)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '13px system-ui'
  ctx.fillText('Scout  →  Topics  →  Script  →  Software  →  QA  →  Schedule', 22, 60)

  const jobs = s.mediaJobs || []
  if (!jobs.length) {
    panel(ctx, 22, 82, w - 44, h - 104, 'rgba(255,255,255,0.05)')
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 18px system-ui'
    ctx.fillText('Studio Ready — Awaiting Popular Trailer Cycle', 40, 145)
    ctx.fillStyle = '#94a3b8'
    ctx.font = '14px system-ui'
    ctx.fillText('Open Media Tab → Run Cycle to scout trending trailers & releases.', 40, 175)
    return
  }

  jobs.slice(0, 3).forEach((job, i) => {
    const y = 80 + i * 74
    panel(ctx, 22, y, w - 44, 64, 'rgba(255,255,255,0.06)')
    const stage = String(job.stage || 'scouted').toUpperCase().replace('_', ' ')
    ctx.fillStyle = job.stage === 'scheduled' ? '#34d399' : '#f59e0b'
    ctx.font = 'bold 12px system-ui'
    ctx.fillText(stage, 36, y + 22)
    ctx.fillStyle = '#38bdf8'
    ctx.textAlign = 'right'
    ctx.fillText(`Pop ${Number(job.popularity_score || 8.5).toFixed(1)}/10 · ${job.assigned_agent || ''}`, w - 36, y + 22)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#f8fafc'
    ctx.font = 'bold 15px system-ui'
    ctx.fillText(clip(job.title, 44), 36, y + 46)
  })
}


export function drawRellyBeeEditScreen(ctx, w, h, s = {}, t = 0) {
  ctx.fillStyle = '#141210'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#facc15'
  ctx.font = 'bold 16px system-ui'
  ctx.fillText('RellyBee CutLab · Timeline', 14, 24)
  const tracks = ['#eab308', '#38bdf8', '#f97316', '#34d399']
  tracks.forEach((col, r) => {
    const y = 38 + r * 24
    ctx.fillStyle = '#1f1d1a'
    ctx.fillRect(14, y, w - 28, 18)
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = col
      ctx.fillRect(20 + k * 58 + (r % 2) * 14, y + 2, 42, 14)
    }
  })
  const px = 20 + ((t * 28) % (w - 40))
  ctx.strokeStyle = '#fef3c7'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(px, 34)
  ctx.lineTo(px, h - 14)
  ctx.stroke()
}

export function drawRellyBeeBoothWave(ctx, w, h, t = 0, recording = false) {
  ctx.fillStyle = '#111827'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = recording ? '#ef4444' : '#eab308'
  ctx.beginPath()
  ctx.arc(20, 20, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 14px system-ui'
  ctx.fillText(recording ? 'REC · VOICEOVER BOOTH' : 'BOOTH STANDBY', 34, 25)
  const bars = 26
  const bw = (w - 28) / bars
  for (let i = 0; i < bars; i++) {
    const amp = recording ? 0.3 + 0.65 * Math.abs(Math.sin(t * 7 + i * 0.6)) : 0.14 + 0.08 * Math.sin(t * 2 + i)
    const bh = amp * (h - 54)
    ctx.fillStyle = recording ? '#facc15' : '#64748b'
    ctx.fillRect(14 + i * bw, h - 16 - bh, bw - 3, bh)
  }
}

export function drawRellyBeeDesignScreen(ctx, w, h) {
  ctx.fillStyle = '#1c1917'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 15px system-ui'
  ctx.fillText('Pixel · Thumbnail & Palette', 14, 24)
  const swatches = ['#eab308', '#1c1917', '#fef3c7', '#0d9488', '#f97316']
  swatches.forEach((c, i) => {
    ctx.fillStyle = c
    ctx.fillRect(14 + i * 44, 36, 36, 22)
  })
  panel(ctx, 14, 68, w - 28, h - 80, '#292524')
  ctx.fillStyle = '#facc15'
  ctx.font = 'bold 18px Georgia, serif'
  ctx.fillText('ORIGINAL FEATURE', 26, 102)
  ctx.fillStyle = '#fef3c7'
  ctx.font = '13px system-ui'
  ctx.fillText('Thumbnails · Color Grading · Key Art', 26, 128)
}

export function drawRellyBeeCinemaScreen(ctx, w, h, s = {}, t = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#1c1917')
  g.addColorStop(1, '#090d16')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#eab308'
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = '#facc15'
  ctx.font = 'bold 22px Georgia, serif'
  ctx.fillText('RellyBee Screening Room', 24, 42)
  const proj = (s.rellybeeProjects || [])[0]
  ctx.fillStyle = '#fef3c7'
  ctx.font = 'bold 16px system-ui'
  ctx.fillText(proj ? clip(proj.title, 38) : 'Awaiting Next Original Film Breakdown', 24, 84)
  ctx.fillStyle = '#94a3b8'
  ctx.font = '13px system-ui'
  ctx.fillText(proj ? `Stage: ${String(proj.stage || '').toUpperCase().replace(/_/g, ' ')}` : 'Development / Demo Preview Mode', 24, 112)
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.5)
  ctx.fillStyle = `rgba(234, 179, 8, ${0.25 + pulse * 0.35})`
  ctx.beginPath()
  ctx.arc(w / 2, h - 48, 22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fef3c7'
  ctx.beginPath()
  ctx.moveTo(w / 2 - 6, h - 58)
  ctx.lineTo(w / 2 + 10, h - 48)
  ctx.lineTo(w / 2 - 6, h - 38)
  ctx.closePath()
  ctx.fill()
}
