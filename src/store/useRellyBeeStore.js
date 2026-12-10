import { create } from 'zustand'

const RAW_API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

export const useRellyBeeStore = create((set, get) => ({
  studio: 'RellyBee Creative Studio',
  mode: 'development_demo',
  channelConnected: false,
  agents: [],
  projects: [],
  stages: [],
  selectedAgentId: 'rex',
  dashboardOpen: false,
  loading: false,

  setDashboardOpen: (open) => set({ dashboardOpen: open }),
  selectAgent: (agentId, openDashboard = true) =>
    set({ selectedAgentId: agentId, dashboardOpen: openDashboard }),

  fetchRellyBeeState: async () => {
    set({ loading: true })
    try {
      const res = await fetch(`${RAW_API_URL}/api/rellybee/state`)
      if (!res.ok) return
      const data = await res.json()
      set({
        mode: data.mode || 'development_demo',
        channelConnected: Boolean(data.channel_connected),
        agents: data.agents || [],
        projects: data.projects || [],
        stages: data.stages || [],
      })
    } catch (err) {
      console.error('Failed to fetch RellyBee state:', err)
    } finally {
      set({ loading: false })
    }
  },

  handleWsEvent: (type, payload) => {
    if (type === 'rellybee_project_created') {
      set((s) => ({ projects: [payload, ...s.projects.filter((p) => p.id !== payload.id)].slice(0, 20) }))
    } else if (type === 'rellybee_project_updated') {
      set((s) => ({ projects: s.projects.map((p) => (p.id === payload.id ? payload : p)) }))
    } else if (type === 'rellybee_agent_state') {
      set((s) => ({
        agents: s.agents.some((a) => a.agent_id === payload.agent_id)
          ? s.agents.map((a) => (a.agent_id === payload.agent_id ? payload : a))
          : [...s.agents, payload],
      }))
    }
  },

  createProject: async (title, formatType = 'Shorts + Long', notes = '') => {
    const res = await fetch(`${RAW_API_URL}/api/rellybee/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, format_type: formatType, notes }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data.project) get().handleWsEvent('rellybee_project_created', data.project)
    }
    return res.ok
  },

  advanceProject: async (projectId) => {
    const res = await fetch(`${RAW_API_URL}/api/rellybee/projects/${projectId}/advance`, { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      if (data.project) get().handleWsEvent('rellybee_project_updated', data.project)
    }
    return res.ok
  },

  approveProject: async (projectId) => {
    const res = await fetch(`${RAW_API_URL}/api/rellybee/projects/${projectId}/approve`, { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      if (data.project) get().handleWsEvent('rellybee_project_updated', data.project)
    }
    return res.ok
  },

  toggleAgent: async (agentId) => {
    const res = await fetch(`${RAW_API_URL}/api/rellybee/agents/${agentId}/toggle`, { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      if (data.agent) get().handleWsEvent('rellybee_agent_state', data.agent)
    }
    return res.ok
  },
}))
