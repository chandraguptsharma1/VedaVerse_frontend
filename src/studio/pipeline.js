/*
 * RellyBee production pipeline — a pure, UI-free module (importable from tests / a future backend client).
 *
 * Nothing in here performs work. Each stage names who owns it and what the studio's rules are for moving on.
 * Status changes are made by a PERSON (or, later, an authenticated backend worker) calling `advance`; the 3D studio
 * only mirrors those statuses. Publishing never happens automatically: it needs an explicit human authorization
 * AND a connected publisher integration, and no such integration ships with this build.
 */

export const STAGES = [
  { id: 'research', label: 'Movie research', owner: 'rb_ivy', action: 'type', group: 'research' },
  { id: 'ideas', label: 'Content idea generation', owner: 'rb_ivy', action: 'think', group: 'research' },
  { id: 'director_approval', label: 'Creative director approval', owner: 'rb_rex', action: 'review', gate: 'director', group: 'script' },
  { id: 'script', label: 'Scriptwriting', owner: 'rb_luna', action: 'type', group: 'script' },
  { id: 'voiceover', label: 'Voiceover', owner: 'rb_luna', action: 'record', group: 'script' },
  { id: 'assets', label: 'Visual asset creation', owner: 'rb_pixel', action: 'type', group: 'make' },
  { id: 'editing', label: 'Video editing', owner: 'rb_kai', action: 'type', group: 'make' },
  { id: 'rendering', label: 'Rendering', owner: 'rb_kai', action: 'type', group: 'make' },
  { id: 'review', label: 'Screening & quality review', owner: 'rb_rex', action: 'review', group: 'ship', support: ['rb_ivy', 'rb_kai'] },
  { id: 'rights', label: 'Copyright & publishing checks', owner: 'rb_ivy', action: 'type', gate: 'rights', group: 'ship' },
  { id: 'human_approval', label: 'Human approval', owner: 'rb_buzz', action: 'standby', gate: 'human', group: 'ship' },
  { id: 'publishing', label: 'Publishing', owner: 'rb_buzz', action: 'type', gate: 'publish', group: 'ship' },
  { id: 'analytics', label: 'Analytics', owner: 'rb_buzz', action: 'think', group: 'ship' },
]
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]))
export const stageIndex = (id) => STAGES.findIndex((s) => s.id === id)

/** What a person must provide to leave a gated stage. Returns an error string, or null when allowed. */
export function checkGate(project, evidence = {}) {
  const stage = STAGE_BY_ID[project.stageId]
  if (!stage) return 'Unknown stage'
  switch (stage.gate) {
    case 'director':
      return evidence.approvedBy ? null : 'The creative director approval must be given by a named person.'
    case 'rights':
      if (!evidence.rightsConfirmed) return 'Confirm that every asset used is owned, properly licensed, or otherwise legally permitted.'
      if (!String(evidence.rightsNote || '').trim()) return 'Add a short note on the source and licence of the material.'
      return null
    case 'human':
      return evidence.approvedBy ? null : 'A person must approve this video before it can be published.'
    case 'publish':
      if (!evidence.publishAuthorized) return 'Publishing needs explicit authorization.'
      if (!String(evidence.publishedUrl || '').trim()) return 'No publisher integration is connected: enter the URL of the video you published yourself.'
      return null
    default:
      return null
  }
}

export function newProject({ title, source = 'user', note = '', reference = null }) {
  const now = Date.now()
  return {
    id: `rb_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(title).trim().slice(0, 80) || 'Untitled project',
    note,
    reference, // optional movie metadata reference (title/year only — never media files)
    stageId: STAGES[0].id,
    status: 'active', // active | done
    demo: source === 'demo',
    createdAt: now,
    updatedAt: now,
    log: [{ at: now, text: source === 'demo' ? 'Demo project created' : 'Project created', by: source === 'demo' ? 'demo' : 'person' }],
    evidence: {},
  }
}

/** Move a project one stage forward. Pure: returns { project } or { error }. */
export function advance(project, evidence = {}, by = 'person') {
  if (project.status === 'done') return { error: 'Project already finished.' }
  const err = checkGate(project, evidence)
  if (err) return { error: err }
  const i = stageIndex(project.stageId)
  const now = Date.now()
  const stage = STAGES[i]
  const next = {
    ...project,
    updatedAt: now,
    evidence: { ...project.evidence, ...evidence },
    log: [...project.log, { at: now, text: `${stage.label} completed`, by }],
  }
  if (i >= STAGES.length - 1) {
    next.status = 'done'
    next.completedAt = now
  } else {
    next.stageId = STAGES[i + 1].id
  }
  return { project: next, completedStage: stage.id }
}

/** A "real milestone" worth celebrating: the final publishing step recorded by a person, or a project finished. */
export const isCelebration = (completedStage) => completedStage === 'publishing' || completedStage === 'analytics'

/** Which employees should be doing what, derived only from project statuses. */
export function deriveActivity(projects, { includeDemo = true } = {}) {
  const act = {} // agentId -> { action, projectId, title, stage, demo }
  for (const p of projects) {
    if (p.status !== 'active') continue
    if (p.demo && !includeDemo) continue
    const st = STAGE_BY_ID[p.stageId]
    if (!st) continue
    const entry = { action: st.action, projectId: p.id, title: p.title, stage: st.label, stageId: st.id, demo: !!p.demo }
    if (!act[st.owner]) act[st.owner] = entry
    for (const s of st.support || []) if (!act[s]) act[s] = { ...entry, support: true, action: 'review' }
  }
  return act
}
