import { SERVICE_BY_ID } from '../data/services.js'

const key = id => 'hackcats-tablero-' + id

export function loadDraft(id) {
  try {
    const draft = JSON.parse(localStorage.getItem(key(id)))
    if (!Array.isArray(draft?.nodes) || !draft.nodes.length || !Array.isArray(draft.edges)) return null
    const ids = new Set()
    for (const node of draft.nodes) {
      if (!Object.hasOwn(SERVICE_BY_ID, node.serviceId) || typeof node.uid !== 'string' ||
          ids.has(node.uid) || !Number.isFinite(node.x) || !Number.isFinite(node.y)) return null
      ids.add(node.uid)
    }
    if (!draft.edges.every(e => ids.has(e.from) && ids.has(e.to) && e.from !== e.to)) return null
    for (const field of ['baseline', 'attempts', 'tests', 'hints', 'updated']) {
      if (!Number.isSafeInteger(draft[field]) || draft[field] < 0) draft[field] = 0
    }
    if (!['rush', 'budget'].includes(draft.event)) draft.event = null
    draft.finished = draft.finished === true
    return draft
  } catch {
    return null
  }
}

export function saveDraft(id, draft) {
  try {
    if (!draft.nodes.length) localStorage.removeItem(key(id))
    else localStorage.setItem(key(id), JSON.stringify({ ...draft, updated: Date.now() }))
    return true
  } catch {
    return false
  }
}
