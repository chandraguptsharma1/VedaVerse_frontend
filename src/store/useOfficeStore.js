import { useRellyBeeStore } from './useRellyBeeStore'
import { create } from 'zustand'

const RAW_API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

function getWsUrl() {
  try {
    const url = new URL(RAW_API_URL)
    const wsProtocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${url.host}/ws/office`
  } catch {
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    return `${wsProtocol}//${window.location.host}/ws/office`
  }
}

export const OFFICE_ZONES = {
  meetingTable: [0, 0, 0.2],
  coffeeLounge: [0, 0, 5.6],
}

export const AGENT_LAYOUT = {
  pain_point_hunter: {
    deskPos: [-5.5, 0, -3.5],
    chairOffset: [0, 0, 0.95],
    color: '#38bdf8',
    label: 'Aria · Pain Hunter',
    zone: 'Research Desk',
  },
  marketplace_map: {
    deskPos: [0, 0, -4.3],
    chairOffset: [0, 0, 0.95],
    color: '#a78bfa',
    label: 'Leo · Marketplace',
    zone: 'Strategy Desk',
  },
  product_spec_agent: {
    deskPos: [5.5, 0, -3.5],
    chairOffset: [0, 0, 0.95],
    color: '#f59e0b',
    label: 'Nova · MVP Spec',
    zone: 'Blueprint Desk',
  },
  gig_market_radar: {
    deskPos: [-5.5, 0, 3.0],
    chairOffset: [0, 0, -0.95],
    color: '#fb7185',
    label: 'Zane · Gig Radar',
    zone: 'Quick-Cash Desk',
  },
  revenue_monitor: {
    deskPos: [5.5, 0, 3.0],
    chairOffset: [0, 0, -0.95],
    color: '#34d399',
    label: 'Maya · Revenue Ops',
    zone: 'Revenue Terminal',
  },
  manager_agent: {
    deskPos: [0, 0, 0.2],
    chairOffset: [0, 0, -1.1],
    color: '#60a5fa',
    label: 'Atlas · ROI Manager',
    zone: 'Meeting Table',
  },
}

function initialQuality() {
  try {
    const saved = localStorage.getItem('vedaverse.quality')
    if (saved === 'low' || saved === 'medium' || saved === 'high') return saved
  } catch {}
  const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  const small = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600
  return coarse || small ? 'low' : 'medium'
}

let wsInstance = null
let reconnectTimer = null
let pingTimer = null
let toastTimer = null

export const useOfficeStore = create((set, get) => ({
  apiBaseUrl: RAW_API_URL,
  wsConnected: false,
  loading: true,
  agents: [],
  opportunities: [],
  productSpecs: [],
  quickLeads: [],
  liveProducts: [],
  revenueEvents: [],
  agentLogs: [],
  teamMessages: [],
  missions: [],
  mediaJobs: [],
  codingBuilds: [],
  latestMovies: [],
  movieProjects: [],
  stats: {
    mrr_inr: 0,
    total_revenue_inr: 0,
    sales_count: 0,
  },

  // Landing view: 'island' (landing) -> 'entering' (camera walks in) -> 'office'
  view: 'island',
  activeOffice: 'vedaverse',
  islandCamNonce: 0,
  setView: (view) => set({ view, drawerOpen: false }),
  setActiveOffice: (activeOffice) => set({ activeOffice }),
  enterOffice: (office) => set((state) => ({ activeOffice: office, view: 'office', drawerOpen: false, cameraPreset: { name: office === 'rellybee' ? 'rellybee' : 'overview', nonce: state.cameraPreset.nonce + 1 } })),
  resetIslandCamera: () => set((state) => ({ islandCamNonce: state.islandCamNonce + 1 })),
  // Island time of day: null = live Indian time (IST); a number = preview hour (IST)
  timePreview: null,
  setTimePreview: (hours) => set({ timePreview: hours }),

  // Render quality: 'low' | 'medium' | 'high' (persisted)
  quality: initialQuality(),
  setQuality: (quality) => {
    try {
      localStorage.setItem('vedaverse.quality', quality)
    } catch {}
    set({ quality })
  },

  // UI & 3D Camera State
  drawerOpen: false,
  activeTab: 'agents',
  selectedAgentId: 'pain_point_hunter',
  cameraPreset: { name: 'overview', nonce: 0 },
  saleToast: null,
  busySpecIds: {},

  setDrawerOpen: (open) => set({ drawerOpen: open }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  selectAgent: (agentId, openDrawer = true) =>
    set({
      selectedAgentId: agentId,
      activeTab: 'agents',
      drawerOpen: openDrawer,
    }),
  setCameraPreset: (name) =>
    set((state) => ({
      cameraPreset: { name, nonce: state.cameraPreset.nonce + 1 },
    })),

  dismissSaleToast: () => set({ saleToast: null }),

  fetchInitialState: async () => {
    try {
      const res = await fetch(`${RAW_API_URL}/api/state`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = await res.json()
      set({
        agents: data.agents || [],
        opportunities: data.opportunities || [],
        productSpecs: data.product_specs || [],
        quickLeads: data.quick_leads || [],
        liveProducts: data.live_products || [],
        revenueEvents: data.revenue_events || [],
        agentLogs: data.agent_logs || [],
        teamMessages: data.team_messages || [],
        missions: data.missions || [],
        mediaJobs: data.media_jobs || [],
        codingBuilds: data.coding_builds || [],
        stats: data.stats || { mrr_inr: 0, total_revenue_inr: 0, sales_count: 0 },
        loading: false,
      })
    } catch (err) {
      console.error('Failed to fetch initial office state:', err)
      set({ loading: false })
    }
  },

  connectWebSocket: () => {
    if (wsInstance && (wsInstance.readyState === WebSocket.OPEN || wsInstance.readyState === WebSocket.CONNECTING)) {
      return
    }
    const wsUrl = getWsUrl()
    const secret = sessionStorage.getItem('office.admin') || ''
    const encoded = btoa(unescape(encodeURIComponent(secret))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
    const ws = new WebSocket(wsUrl, [`office.${encoded}`])
    wsInstance = ws

    ws.onopen = () => {
      set({ wsConnected: true })
      if (pingTimer) clearInterval(pingTimer)
      pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping')
        }
      }, 25000)
    }

    ws.onclose = () => {
      set({ wsConnected: false })
      if (pingTimer) clearInterval(pingTimer)
      if (reconnectTimer) clearTimeout(reconnectTimer)
      reconnectTimer = setTimeout(() => {
        get().connectWebSocket()
      }, 3000)
    }

    ws.onerror = () => {
      ws.close()
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        const { type, payload } = msg

        if (type === 'agent_state') {
          set((state) => {
            const exists = state.agents.some((a) => a.agent_id === payload.agent_id)
            const agents = exists
              ? state.agents.map((a) => (a.agent_id === payload.agent_id ? { ...a, ...payload } : a))
              : [...state.agents, payload]
            return { agents }
          })
        } else if (type === 'agent_log') {
          set((state) => ({
            agentLogs: [payload, ...state.agentLogs].slice(0, 40),
          }))
        } else if (type === 'team_message') {
          set((state) => ({
            teamMessages: [payload, ...state.teamMessages.filter((m) => m.id !== payload.id)].slice(0, 40),
          }))
        } else if (type === 'mission_created') {
          set((state) => ({
            missions: [payload, ...state.missions.filter((m) => m.id !== payload.id)].slice(0, 15),
          }))
        } else if (type === 'mission_updated') {
          set((state) => ({
            missions: state.missions.map((m) => (m.id === payload.id ? payload : m)),
          }))
        } else if (type === 'media_job_created') {
          set((state) => ({
            mediaJobs: [payload, ...state.mediaJobs.filter((j) => j.id !== payload.id)].slice(0, 20),
          }))
        } else if (type && type.startsWith('rellybee_')) {
          useRellyBeeStore.getState().handleWsEvent(type, payload)
        } else if (type === 'coding_build_ready') {
          set((state) => ({
            codingBuilds: [payload, ...state.codingBuilds.filter((b) => b.spec_id !== payload.spec_id)].slice(0, 20),
          }))
        } else if (type === 'media_job_updated') {
          set((state) => ({
            mediaJobs: state.mediaJobs.map((j) => (j.id === payload.id ? payload : j)),
          }))
        } else if (type === 'opportunity_created') {
          set((state) => ({
            opportunities: [payload, ...state.opportunities.filter((o) => o.id !== payload.id)].slice(0, 25),
          }))
        } else if (type === 'opportunity_updated') {
          set((state) => ({
            opportunities: state.opportunities.map((o) => (o.id === payload.id ? payload : o)),
          }))
        } else if (type === 'spec_created') {
          set((state) => ({
            productSpecs: [payload, ...state.productSpecs.filter((s) => s.id !== payload.id)],
            opportunities: state.opportunities.map((o) =>
              o.id === payload.opportunity_id ? { ...o, status: 'spec_ready' } : o
            ),
          }))
        } else if (type === 'quick_lead_created') {
          set((state) => ({
            quickLeads: [payload, ...state.quickLeads.filter((q) => q.id !== payload.id)].slice(0, 25),
          }))
        } else if (type === 'product_created') {
          set((state) => ({
            liveProducts: [payload, ...state.liveProducts],
          }))
        } else if (type === 'product_updated') {
          set((state) => ({
            liveProducts: state.liveProducts.map((p) => (p.id === payload.id ? payload : p)),
          }))
        } else if (type === 'revenue_event') {
          const ev = payload.event
          const stats = payload.stats
          if (toastTimer) clearTimeout(toastTimer)
          toastTimer = setTimeout(() => set({ saleToast: null }), 5000)
          set((state) => ({
            revenueEvents: [ev, ...state.revenueEvents].slice(0, 25),
            stats: stats || state.stats,
            saleToast: {
              amount_inr: ev.amount_inr,
              product_name: ev.product_name,
              event_type: ev.event_type,
            },
          }))
        }
      } catch (err) {
        console.error('WebSocket message parse error:', err)
      }
    }
  },

  triggerAgent: async (agentId) => {
    await fetch(`${RAW_API_URL}/api/agents/${agentId}/trigger`, { method: 'POST' })
  },

  toggleAgent: async (agentId) => {
    await fetch(`${RAW_API_URL}/api/agents/${agentId}/toggle`, { method: 'POST' })
  },

  generateSpec: async (opportunityId) => {
    set((state) => ({ busySpecIds: { ...state.busySpecIds, [opportunityId]: true } }))
    try {
      const res = await fetch(`${RAW_API_URL}/api/opportunities/${opportunityId}/generate-spec`, {
        method: 'POST',
      })
      if (res.ok) {
        const data = await res.json()
        if (data.spec) {
          set((state) => ({
            productSpecs: [data.spec, ...state.productSpecs.filter((s) => s.id !== data.spec.id)],
            activeTab: 'specs',
            drawerOpen: true,
          }))
        }
      }
    } finally {
      set((state) => {
        const next = { ...state.busySpecIds }
        delete next[opportunityId]
        return { busySpecIds: next }
      })
    }
  },

  updateOpportunityStatus: async (opportunityId, status) => {
    await fetch(`${RAW_API_URL}/api/opportunities/${opportunityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
  },

  addLiveProduct: async (payload) => {
    const res = await fetch(`${RAW_API_URL}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    return res.ok
  },

  submitRequirementToCodingLab: async (requirement, marketplace = 'auto') => {
    const res = await fetch(`${RAW_API_URL}/api/coding/from-requirement`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requirement, marketplace }),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (data.spec) {
      set((state) => ({
        productSpecs: [data.spec, ...state.productSpecs.filter((x) => x.id !== data.spec.id)],
      }))
    }
    if (data.build) {
      set((state) => ({
        codingBuilds: [data.build, ...state.codingBuilds.filter((b) => b.spec_id !== data.build.spec_id)],
      }))
    }
    return data
  },

  buildAndDownloadZip: async (specId) => {
    const res = await fetch(`${RAW_API_URL}/api/coding/build/${specId}`, { method: 'POST' })
    if (!res.ok) return false
    window.open(`${RAW_API_URL}/api/coding/download/${specId}`, '_blank')
    return true
  },

  simulateSale: async () => {
    await fetch(`${RAW_API_URL}/api/webhooks/simulate-sale`, { method: 'POST' })
  },

  submitMission: async (goal) => {
    const res = await fetch(`${RAW_API_URL}/api/missions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goal, run_sync: true }),
    })
    return res.ok
  },

  triggerTeamSync: async (topic = null) => {
    const res = await fetch(`${RAW_API_URL}/api/agents/collaborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic, auto_generate_spec: true }),
    })
    return res.ok
  },

  runMediaPipeline: async () => {
    const res = await fetch(`${RAW_API_URL}/api/media/pipeline/run`, { method: 'POST' })
    return res.ok
  },

  advanceMediaJob: async (jobId) => {
    const res = await fetch(`${RAW_API_URL}/api/media/jobs/${jobId}/advance`, { method: 'POST' })
    return res.ok
  },

  fetchLatestMovies: async (sortBy = 'popularity.desc', query = '') => {
    const params = new URLSearchParams({ sort_by: sortBy })
    if (query.trim()) params.set('query', query.trim())
    const res = await fetch(`${RAW_API_URL}/api/media/movies/latest?${params.toString()}`)
    if (!res.ok) return []
    const data = await res.json()
    const results = data.results || []
    set({ latestMovies: results })
    return results
  },

  createShortsFromMovie: async (movie) => {
    const res = await fetch(`${RAW_API_URL}/api/media/movies/create-shorts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(movie),
    })
    if (!res.ok) return null
    const data = await res.json()
    if (data.job) {
      set((state) => ({
        mediaJobs: [data.job, ...state.mediaJobs.filter((j) => j.id !== data.job.id)].slice(0, 20),
      }))
    }
    return data.job || null
  },

  fetchMovieProjects: async () => {
    const res = await fetch(`${RAW_API_URL}/api/media/movies/projects?limit=8`)
    if (!res.ok) return { projects: [], queue: [] }
    const data = await res.json()
    set({ movieProjects: data.projects || [] })
    return data
  },

  askAgent: async (agentId, message) => {
    const res = await fetch(`${RAW_API_URL}/api/agents/${agentId}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
    if (!res.ok) return null
    return await res.json()
  },
}))

// Dev-only handle for debugging/automated checks (stripped from production builds).
if (import.meta.env.DEV && typeof window !== 'undefined') window.__officeStore = useOfficeStore
