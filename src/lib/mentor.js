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

// Pide a la IA (Bedrock) una misión nueva del nivel indicado (1, 2 o 3).
// Lanza un Error con un mensaje para mostrar al jugador si no se pudo.
export async function generateMission(nivel) {
  if (!API_URL) throw new Error('La generación con IA necesita conexión con el servidor.')
  let res
  try {
    res = await fetch(`${API_URL}/missions/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nivel }),
      signal: AbortSignal.timeout(35000),
    })
  } catch {
    throw new Error('No hubo respuesta del servidor. Intenta de nuevo.')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? 'No se pudo crear la misión. Intenta de nuevo.')
  return data.mission
}

// Últimas misiones creadas por la IA. Devuelve [] si no hay API o falla.
export async function listAiMissions() {
  if (!API_URL) return []
  try {
    const res = await fetch(`${API_URL}/missions`, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()).missions
  } catch (err) {
    console.warn('No se pudieron cargar las misiones IA:', err)
    return []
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
