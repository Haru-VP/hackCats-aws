import { evaluateLocal } from './evaluate.js'

const API_URL = import.meta.env.VITE_API_URL

// Evalúa el diseño. Si hay API (API Gateway + Lambda), el servidor calcula el
// puntaje oficial, pide retroalimentación al mentor (Bedrock) y guarda el puntaje
// en el ranking (DynamoDB). Si la API no responde, el juego sigue con la evaluación local.
export async function evaluate(mission, nodes, edges, player) {
  if (!API_URL) return evaluateLocal(mission, nodes, edges)

  try {
    const res = await fetch(`${API_URL}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        missionId: mission.id,
        player: player || undefined,
        nodes: nodes.map(({ uid, serviceId }) => ({ uid, serviceId })),
        edges,
      }),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('API no disponible, uso evaluación local:', err)
    return { ...evaluateLocal(mission, nodes, edges), fuente: 'local' }
  }
}

// Top 10 de una misión. Devuelve [] si no hay API o falla.
export async function getRanking(missionId) {
  if (!API_URL) return []
  try {
    const res = await fetch(`${API_URL}/ranking?missionId=${encodeURIComponent(missionId)}`, {
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()).top
  } catch (err) {
    console.warn('No se pudo cargar el ranking:', err)
    return []
  }
}
