import { SERVICE_BY_ID } from '../data/services.js'

// Una ruta sugerida. También se admiten las alternativas de cada misión.
export function getGuide(mission, nodes, edges, selected) {
  const find = ids => nodes.find(node => ids.includes(node.serviceId))
  const name = node => SERVICE_BY_ID[node.serviceId].name
  const steps = []
  function add(ids, why) {
    steps.push({ done: Boolean(find(ids)), service: SERVICE_BY_ID[ids[0]], why })
  }
  function link(a, b, why) {
    const from = find(a)
    const to = find(b)
    const matches = (uid, ids) => nodes.some(n => n.uid === uid && ids.includes(n.serviceId))
    const done = edges.some(e =>
      (matches(e.from, a) && matches(e.to, b)) || (matches(e.from, b) && matches(e.to, a)))
    steps.push({ done, from, to, why })
  }

  if (mission.id === 'panaderia') {
    add(['s3', 'amplify'], 'Guarda el menú y las fotos de los roscones en S3.')
    add(['cloudfront', 'amplify'], 'CloudFront distribuye copias para atender muchas visitas a la vez.')
    if (!find(['amplify'])) link(['s3'], ['cloudfront'], 'CloudFront necesita saber dónde buscar las fotos originales.')
  } else {
    const introduced = new Set()
    const flows = [...mission.flujos]
    if (mission.id === 'tienda') {
      flows.unshift({ a: ['amplify', 's3'], b: ['apigw'], texto: 'La web envía el pedido a la API.' })
    }
    for (const requirement of mission.requisitos) {
      add(requirement.anyOf, requirement.texto)
      requirement.anyOf.forEach(id => introduced.add(id))
      for (const flow of flows) {
        if (!flow.a.some(id => introduced.has(id)) || !flow.b.some(id => introduced.has(id))) continue
        if (![...flow.a, ...flow.b].some(id => requirement.anyOf.includes(id))) continue
        link(flow.a, flow.b, flow.texto)
      }
    }
  }

  const pending = steps.find(step => !step.done)
  const progress = { count: steps.filter(s => s.done).length, total: steps.length }
  if (!pending) return {
    ...progress, ready: true, title: '¡Diseño listo para evaluar!',
    why: 'Revisa el costo mensual y pulsa Evaluar diseño para ver tus resultados.',
  }
  const { service, from, to, why } = pending
  if (service) return { ...progress, service, title: `Añade ${service.name}`, why }
  const pair = [from.uid, to.uid]
  const target = selected === from.uid ? to : from
  let title = `Pulsa ${name(from)} y luego ${name(to)}`
  if (pair.includes(selected)) title = `Ahora pulsa ${name(target)} para conectar`
  else if (selected) title = 'Pulsa la pieza seleccionada para soltarla'
  return { ...progress, pair, target: selected && !pair.includes(selected) ? selected : target.uid, title, why }
}
