import { testAppointment } from './clinic.js'
import { testOrder } from './order.js'
import { evaluateLocal } from './evaluate.js'

export const challenges = {
  panaderia: {
    title: '1.000 visitas en diciembre',
    goal: 'La publicidad ya incluye un dominio propio. Enlázalo con la distribución de la web.',
    service: 'route53', targets: ['cloudfront', 'amplify'], limit: 2,
  },
  tienda: {
    title: 'Black Friday',
    goal: 'Andrés necesita detectar errores en hora pico. Conecta el procesamiento de pedidos con un servicio de monitoreo.',
    service: 'cloudwatch', targets: ['lambda', 'ec2'], limit: 5,
  },
  clinica: {
    title: '200 recordatorios en una mañana',
    goal: 'Una ráfaga de avisos satura el proceso. Conecta una cola de mensajes a la función que envía los avisos.',
    service: 'sqs', targets: ['lambda', 'ec2'], limit: 6,
  },
}

function traceBakery(nodes, edges, byId) {
  const hosting = nodes.find(n => n.serviceId === 'amplify')
  if (hosting) return { route: [], origin: hosting.uid, delivered: true, message: 'Amplify sirve el menú con su propia distribución.' }
  const link = edges.find(e => [byId[e.from], byId[e.to]].sort().join() === 'cloudfront,s3')
  if (link) {
    const pair = [link.from, link.to]
    if (byId[link.from] !== 's3') pair.reverse()
    return { route: [pair], delivered: true, message: 'Las fotos viajan desde S3 hasta CloudFront. El menú está disponible.' }
  }
  const origin = nodes.find(n => n.serviceId === 's3')
  return { route: [], delivered: false, stop: origin?.uid ?? nodes[0]?.uid,
    message: origin ? 'Las fotos están guardadas, pero falta conectarlas a la distribución.' : 'Falta el alojamiento del menú y sus fotos.' }
}

export function simulate(mission, nodes, edges, event) {
  const byId = Object.fromEntries(nodes.map(n => [n.uid, n.serviceId]))
  let trace
  if (mission.id === 'tienda') trace = testOrder(mission, nodes, edges)
  else if (mission.id === 'clinica') trace = testAppointment(mission, nodes, edges)
  else trace = traceBakery(nodes, edges, byId)
  if (!trace.delivered || !event) return trace

  const challenge = challenges[mission.id]
  if (event === 'budget') {
    const { costo } = evaluateLocal(mission, nodes, edges)
    const success = costo <= challenge.limit
    return { ...trace, delivered: success, message: success ? '¡El sistema funciona con el nuevo presupuesto!' : 'El recorrido funciona. Reduce el costo para superar el reto.' }
  }

  const active = new Set(mission.id === 'clinica' ? [trace.route.at(-1)[0]] : [...trace.route.flat(), trace.origin])
  const target = uid => active.has(uid) && challenge.targets.includes(byId[uid])
  const extra = edges.flatMap(e => [[e.from, e.to], [e.to, e.from]])
    .find(([from, to]) => target(from) && byId[to] === challenge.service)
  if (!extra) return { ...trace, delivered: false, stop: [...active].find(target), message: challenge.goal }
  const route = [...trace.route]
  if (mission.id === 'clinica') route.splice(5, 0, [extra[1], extra[0]])
  else if (mission.id === 'panaderia') route.unshift([extra[1], extra[0]])
  else route.push(extra)
  const delivered = evaluateLocal(mission, nodes, edges).costo <= mission.presupuesto
  return { ...trace, route, delivered, message: delivered
    ? '¡Reto superado! El nuevo servicio está conectado.'
    : 'El nuevo servicio está conectado. Reduce el costo para cumplir el presupuesto del cliente.' }
}
