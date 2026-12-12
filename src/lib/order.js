// Simulación local. Un mismo procesador debe poder guardar el pedido y confirmar el envío.
export function testOrder(mission, nodes, edges) {
  const byId = new Map(nodes.map(node => [node.uid, node]))
  const adjacent = new Map(nodes.map(node => [node.uid, new Set()]))
  for (const { from, to } of edges) {
    adjacent.get(from)?.add(to)
    adjacent.get(to)?.add(from)
  }
  function matches(node, role) {
    return mission.requisitos.find(r => r.id === role).anyOf.includes(node?.serviceId)
  }
  function next(sources, role) {
    return sources.flatMap(node => [...adjacent.get(node.uid)].map(id => byId.get(id)))
      .filter(node => matches(node, role))
  }
  const sites = nodes.filter(node => matches(node, 'web'))
  const gateways = next(sites, 'api')
  const processors = next(gateways, 'logica')
  const writers = processors.filter(node => next([node], 'datos').length)
  const mailers = writers.filter(node => next([node], 'correo').length)
  const processor = mailers[0] ?? writers[0] ?? processors[0]
  const gateway = processor
    ? gateways.find(g => adjacent.get(processor.uid).has(g.uid))
    : gateways[0]
  const site = gateway ? sites.find(s => adjacent.get(gateway.uid).has(s.uid)) : sites[0]
  const route = []
  if (gateway) route.push([site.uid, gateway.uid])
  if (processor) route.push([gateway.uid, processor.uid])
  if (writers.length) route.push([processor.uid, next([processor], 'datos')[0].uid])
  if (mailers.length) route.push([processor.uid, next([processor], 'correo')[0].uid])
  const steps = [
    [sites, 'Tienda abierta', 'La tienda todavía no tiene una web desde la que comprar.'],
    [gateways, 'Pedido recibido', 'El formulario no consigue entregar el pedido a la API.'],
    [processors, 'Pedido procesado', 'El pedido llegó a la API, pero nadie procesa los datos.'],
    [writers, 'Pedido guardado', 'La tienda procesa el pedido, pero no queda registrado en la base de datos.'],
    [mailers, 'Correo enviado', 'El pedido se guardó. Al mismo procesador le falta enviar la confirmación.'],
  ]
  const failure = steps.find((step) => !step[0].length)
  return {
    route,
    stop: failure ? (processor ?? gateway ?? site)?.uid : null,
    delivered: !failure,
    message: failure ? failure[2] : '¡Pedido recibido! Andrés ve la venta y el cliente recibe su correo.',
    stages: steps.map(([group, label]) => ({ label, ok: group.length > 0 })),
  }
}
