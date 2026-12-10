import React from 'react'
import { useOfficeStore } from '../store/useOfficeStore'

// Records created from hardcoded demo/fallback data carry "demo" in their URL.
const isDemo = (item) => /demo/i.test(item?.source_url || '') || item?.provider === 'simulation'

const BADGES = {
  real: { label: 'REAL KAAM', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  partial: { label: 'PARTIAL', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
  demo: { label: 'ABHI DEMO', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
}

// Honest profile of every employee: what they are good at, where their data
// comes from, and whether their output is real today.
const PROFILES = {
  gig_market_radar: {
    speciality: 'Remote dev jobs & contract gigs dhoondhna jo India se apply ho sakein',
    sources: 'RemoteOK API · HN "Who is hiring"',
    schedule: 'Har 10 min',
    level: 'real',
    note: 'Asli jobs, asli links. Aap link khol ke apply karo.',
  },
  pain_point_hunter: {
    speciality: 'Log jo software maang rahe hain, unse product ideas nikalna',
    sources: 'StackExchange softwarerecs + webapps · Ask HN',
    schedule: 'Har 15 min',
    level: 'real',
    note: 'Asli "mujhe X ka tool chahiye" sawaal. Atlas inme se kaam ke ideas chunta hai.',
  },
  marketplace_map: {
    speciality: 'Har idea ki demand aur competition naapna, phir marketplace + price chunna',
    sources: 'HN (12 mahine ki charcha) · Show HN launches · GitHub repos',
    schedule: 'Aria ke har naye idea pe',
    level: 'real',
    note: 'Numbers asli hain. Demand up + competition high nahi = "promising". Marketplace abhi bhi keyword se chunta hai.',
  },
  product_spec_agent: {
    speciality: 'Weekend MVP spec + Coding Lab se code, jo khud test hota hai',
    sources: 'Atlas ke approved ideas (Leo ke "weak" skip) · Gemini',
    schedule: 'High-ROI idea aane pe',
    level: 'partial',
    note: 'Code auto-check hota hai (JSON, Python, missing files) aur fail hone pe Gemini ek baar khud fix karta hai. Listing + payment abhi aapko karna hai.',
  },
  revenue_monitor: {
    speciality: 'Live products ka uptime + Razorpay/Lemon Squeezy sales track karna',
    sources: 'Payment webhooks · product health URLs',
    schedule: 'Har 5 min',
    level: 'partial',
    note: 'Setup ready hai — jab tak koi product bikta nahi, asli sale nahi aayegi.',
  },
  manager_agent: {
    speciality: 'Ideas ko 0–10 ROI score, scam filter, team sync & Telegram brief',
    sources: 'Gemini · poori team ka data',
    schedule: 'Har 30 min (Autopilot)',
    level: 'partial',
    note: 'Scoring asli hai, par input (Aria) abhi demo data hai.',
  },
}

function WorkItem({ title, meta, href }) {
  return (
    <div className="flex items-start justify-between gap-2 py-1 border-b border-slate-800/70 last:border-b-0">
      <div className="min-w-0">
        <div className="text-[11px] text-slate-200 truncate">{title}</div>
        {meta && <div className="text-[10px] text-slate-500 truncate">{meta}</div>}
      </div>
      {href && (
        <a href={href} target="_blank" rel="noreferrer" className="text-[10px] text-sky-400 hover:underline shrink-0">
          Open →
        </a>
      )}
    </div>
  )
}

function useAgentWork(agentId) {
  const s = useOfficeStore()
  const realOpps = s.opportunities.filter((o) => !isDemo(o))

  switch (agentId) {
    case 'gig_market_radar': {
      const real = s.quickLeads.filter((l) => !isDemo(l) && l.category !== 'market_alert')
      return {
        kpis: [
          ['Real leads', real.length],
          ['With pay listed', real.filter((l) => /\$|₹/.test(l.estimated_value || '')).length],
        ],
        items: real.slice(0, 3).map((l) => ({ title: l.title, meta: `${l.source} · ${l.estimated_value}`, href: l.source_url })),
      }
    }
    case 'pain_point_hunter': {
      const found = s.opportunities.filter((o) => /^(stackexchange|hn|reddit)/.test(o.source || ''))
      const real = found.filter((o) => !isDemo(o))
      return {
        kpis: [
          ['Real ideas found', real.length],
          ['Old demo ideas', found.filter(isDemo).length],
        ],
        items: real.slice(0, 3).map((o) => ({ title: o.title, meta: o.source, href: o.source_url })),
      }
    }
    case 'marketplace_map': {
      const researched = realOpps.filter((o) => o.market_research)
      const promising = researched.filter((o) => o.market_research.verdict === 'opportunity')
      return {
        kpis: [
          ['Ideas researched', researched.length],
          ['Promising', promising.length],
        ],
        items: (promising.length ? promising : researched).slice(0, 3).map((o) => {
          const r = o.market_research
          return {
            title: o.title,
            meta: `Demand ${r.demand || '?'} (HN ${r.hn_mentions_12m ?? '?'}) · Competition ${r.competition || '?'} (GitHub ${r.github_repos ?? '?'}) · ${o.marketplace}`,
            href: o.source_url,
          }
        }),
      }
    }
    case 'product_spec_agent': {
      const sellable = s.codingBuilds.filter((b) => b.sellable)
      return {
        kpis: [
          ['AI specs', s.productSpecs.filter((sp) => sp.generated_by === 'gemini').length],
          ['Sellable builds', `${sellable.length}/${s.codingBuilds.length}`],
        ],
        items: s.codingBuilds.slice(0, 3).map((b) => ({
          title: `${b.sellable ? '✅' : '⚠️'} ${b.product_name}`,
          meta: b.sellable
            ? `${b.marketplace} · ${b.files?.length || 0} files · sab checks pass`
            : b.generated_by === 'gemini'
              ? `Errors: ${(b.validation?.errors || []).slice(0, 2).join('; ')}`
              : 'Generic template — is problem ko solve nahi karta',
          href: b.spec_id ? `${s.apiBaseUrl}/api/coding/download/${b.spec_id}` : undefined,
        })),
      }
    }
    case 'revenue_monitor': {
      const realSales = s.revenueEvents.filter((e) => !isDemo(e))
      const total = realSales.reduce((sum, e) => sum + Number(e.amount_inr || 0), 0)
      return {
        kpis: [
          ['Real earning', `₹${Math.round(total)}`],
          ['Live products', s.liveProducts.length],
        ],
        items: realSales.slice(0, 3).map((e) => ({ title: `+₹${Math.round(e.amount_inr)} ${e.product_name}`, meta: e.provider })),
      }
    }
    case 'manager_agent':
      return {
        kpis: [
          ['Approved (real)', realOpps.filter((o) => o.status !== 'dismissed').length],
          ['Missions', s.missions.length],
        ],
        items: realOpps
          .slice()
          .sort((a, b) => (b.roi_score || 0) - (a.roi_score || 0))
          .slice(0, 3)
          .map((o) => ({ title: o.title, meta: `ROI ${Number(o.roi_score || 0).toFixed(1)}/10 · ${o.marketplace}` })),
      }
    default:
      return { kpis: [], items: [] }
  }
}

export default function AgentProfile({ agentId }) {
  const profile = PROFILES[agentId]
  const work = useAgentWork(agentId)
  if (!profile) return null
  const badge = BADGES[profile.level]

  return (
    <div className="space-y-2 pt-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Speciality</span>
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${badge.cls}`}>{badge.label}</span>
      </div>
      <p className="text-[11px] text-slate-100 leading-snug">{profile.speciality}</p>
      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
          <div className="text-slate-500">Data source</div>
          <div className="text-slate-200">{profile.sources}</div>
        </div>
        <div className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800">
          <div className="text-slate-500">Kab kaam karta hai</div>
          <div className="text-slate-200">{profile.schedule}</div>
        </div>
      </div>
      <p className="text-[10px] text-slate-400 italic">{profile.note}</p>

      <div className="grid grid-cols-2 gap-1.5">
        {work.kpis.map(([label, value]) => (
          <div key={label} className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-center">
            <div className="text-sm font-bold text-white">{value}</div>
            <div className="text-[10px] text-slate-400">{label}</div>
          </div>
        ))}
      </div>

      <div>
        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-0.5">Latest real kaam</div>
        {work.items.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic">Abhi tak koi real output nahi.</p>
        ) : (
          work.items.map((it, i) => <WorkItem key={i} {...it} />)
        )}
      </div>
    </div>
  )
}
