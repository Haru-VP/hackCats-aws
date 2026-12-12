import { evaluateLocal } from './evaluate.js'

const API_URL = import.meta.env.VITE_API_URL

// Evalúa el diseño. Siempre calcula el resultado local (instantáneo) y,
// si hay una API configurada, le pide al mentor con IA (Lambda + Bedrock)
// una retroalimentación personalizada. Si la API falla, el juego sigue.
export async function evaluate(mission, nodes, edges) {
  const local = evaluateLocal(mission, nodes, edges)
  if (!API_URL) return local

  try {
    const res = await fetch(`${API_URL}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        missionId: mission.id,
        services: nodes.map((n) => n.serviceId),
        connections: edges.map((e) => [
          nodes.find((n) => n.uid === e.from)?.serviceId,
          nodes.find((n) => n.uid === e.to)?.serviceId,
        ]),
        local: { score: local.score, costo: local.costo },
      }),
      signal: AbortSignal.timeout(20000),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const ai = await res.json()
    return { ...local, fuente: 'ia', mentor: ai.mentor }
  } catch (err) {
    console.warn('Mentor IA no disponible, uso evaluación local:', err)
    return local
  }
}
