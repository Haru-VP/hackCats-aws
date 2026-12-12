import { SERVICE_BY_ID } from '../data/services.js'
import { testOrder } from './order.js'

const ALWAYS_ON = new Set(['ec2', 'rds', 'elb'])

// Los recorridos pueden compartir una base de datos entre varias funciones.
// Verifica que los enlaces válidos pertenezcan a una misma red de servicios.
function connectedFlows(flows, links) {
  const remaining = new Set(links)
  while (remaining.size) {
    const first = remaining.values().next().value
    const reached = new Set([first.from])
    const covered = new Set()
    for (const uid of reached) {
      for (const link of remaining) {
        if (link.from !== uid && link.to !== uid) continue
        reached.add(link.from)
        reached.add(link.to)
        covered.add(link.flow)
        remaining.delete(link)
      }
    }
    if (covered.size === flows.length) return true
  }
  return false
}

// Evaluador local por reglas. Es instantáneo y sirve de respaldo
// cuando el mentor con IA (Bedrock) no está disponible.
export function evaluateLocal(mission, nodes, edges) {
  const present = new Set(nodes.map((n) => n.serviceId))
  const has = (ids) => ids.some((id) => present.has(id))

  const byUid = Object.fromEntries(nodes.map((n) => [n.uid, n.serviceId]))
  function matches(edge, a, b) {
    const x = byUid[edge.from]
    const y = byUid[edge.to]
    return (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x))
  }

  const requisitos = mission.requisitos.map((r) => ({ ...r, ok: has(r.anyOf) }))
  const links = mission.flujos.flatMap(f => edges.filter(e => matches(e, f.a, f.b))
    .map(e => ({ ...e, flow: f.id })))
  const flujos = mission.flujos.map(f => ({ ...f, ok: links.some(link => link.flow === f.id) }))
  const bonus = mission.bonus.map((b) => ({ ...b, ok: has(b.anyOf) }))

  const cost = nodes.reduce((sum, n) => sum + (SERVICE_BY_ID[n.serviceId]?.cost ?? 0), 0)
  const costRatio = cost <= mission.presupuesto ? 1 : Math.max(0, 1 - (cost - mission.presupuesto) / mission.presupuesto)

  const ratio = (list) => (list.length ? list.filter((x) => x.ok).length / list.length : 1)
  const reqWeight = mission.flujos.length ? 50 : 75
  const flowWeight = mission.flujos.length ? 25 : 0
  const points = Math.round(
    reqWeight * ratio(requisitos) + flowWeight * ratio(flujos) + 15 * costRatio + 10 * ratio(bonus),
  )

  const serverlessShare = nodes.length
    ? nodes.filter((n) => !ALWAYS_ON.has(n.serviceId)).length / nodes.length
    : 0

  const pilares = [
    { id: 'operacion', nombre: 'Excelencia operativa', valor: present.has('cloudwatch') ? 100 : 40 },
    { id: 'seguridad', nombre: 'Seguridad', valor: 60 + (present.has('cognito') ? 20 : 0) + (present.has('waf') ? 20 : 0) },
    { id: 'fiabilidad', nombre: 'Fiabilidad', valor: Math.min(100, Math.round(50 + 40 * serverlessShare + (present.has('sqs') ? 10 : 0))) },
    { id: 'rendimiento', nombre: 'Eficiencia de rendimiento', valor: Math.round(40 + (has(['amplify', 'cloudfront']) ? 30 : 0) + 30 * serverlessShare) },
    { id: 'costos', nombre: 'Optimización de costos', valor: Math.round(100 * costRatio) },
    { id: 'sostenibilidad', nombre: 'Sostenibilidad', valor: Math.round(100 * serverlessShare) },
  ]

  // Servicios que no ayudan a ningún requisito, flujo ni bonus.
  const useful = new Set(
    [...mission.requisitos, ...mission.bonus].flatMap((r) => r.anyOf).concat(mission.flujos.flatMap((f) => [...f.a, ...f.b])),
  )
  const sobrantes = [...present].filter((id) => !useful.has(id)).map((id) => SERVICE_BY_ID[id].name)

  const consejos = []
  const order = mission.id === 'tienda' ? testOrder(mission, nodes, edges) : null
  const missingOrigin = mission.id === 'panaderia' && !present.has('amplify') && !edges.some(e => matches(e, ['s3'], ['cloudfront']))
  if (missingOrigin) consejos.push('Usa un alojamiento con distribución integrada o conecta el origen de las fotos a la CDN.')
  if (order && !order.delivered) consejos.push(order.message)
  const split = mission.id === 'clinica' && flujos.every(f => f.ok) && !connectedFlows(flujos, links)
  const incomplete = missingOrigin || (order && !order.delivered) || split || flujos.some(flow => !flow.ok)
  const blockers = []
  if (cost > mission.presupuesto) blockers.push('Superas el presupuesto mensual.')
  if (requisitos.some(r => !r.ok)) blockers.push('Faltan requisitos del cliente.')
  if (split) blockers.push('Las citas y los recordatorios están en redes separadas. Conecta ambas partes a los mismos datos.')
  else if (incomplete) blockers.push('Completa las conexiones esenciales.')
  const score = blockers.length ? Math.min(points, 69) : points
  if (present.has('ec2') && present.has('lambda')) consejos.push('Tienes EC2 y Lambda: probablemente uno sobra.')
  else if (present.has('ec2')) consejos.push('EC2 está encendido 24/7 aunque no haya visitas. Para tráfico con picos, Lambda suele ser más barato.')
  if (present.has('rds')) consejos.push('RDS es potente pero cuesta desde el primer minuto. Para datos simples, DynamoDB es serverless y casi gratis a esta escala.')
  if (sobrantes.length) consejos.push(`Estos servicios no aportan a la misión y suben el costo: ${sobrantes.join(', ')}.`)
  if (cost > mission.presupuesto) consejos.push(`Te pasaste del presupuesto del cliente (${cost.toFixed(1)} USD de ${mission.presupuesto} USD al mes).`)

  const estrellas = score >= 90 ? 3 : score >= 70 ? 2 : score >= 50 ? 1 : 0

  return {
    fuente: 'local',
    score,
    estrellas,
    aprobado: score >= 70,
    blockers,
    costo: Math.round(cost * 10) / 10,
    presupuesto: mission.presupuesto,
    requisitos,
    flujos,
    bonus,
    pilares,
    consejos,
  }
}
