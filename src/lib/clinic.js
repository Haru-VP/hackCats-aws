// La reserva y el aviso pueden usar funciones distintas si leen la misma base.
export function testAppointment(mission, nodes, edges) {
  const services = new Map(nodes.map(n => [n.uid, n.serviceId]))
  const pairs = edges.flatMap(e => [[e.from, e.to], [e.to, e.from]])
  const links = Object.fromEntries(mission.flujos.map(f => [
    f.id, pairs.filter(([a, b]) => f.a.includes(services.get(a)) && f.b.includes(services.get(b))),
  ]))
  let route = []
  function remember(...steps) {
    if (steps.length > route.length) route = steps
  }
  for (const web of links['web-api']) {
    remember(web)
    const login = links['login-api'].find(p => p[1] === web[1])
    if (!login) continue
    remember(web, login)
    for (const api of links['api-logica']) {
      if (api[0] !== web[1]) continue
      remember(web, login, api)
      for (const data of links['logica-datos']) {
        if (data[0] !== api[1]) continue
        remember(web, login, api, data)
        for (const schedule of links['agenda-logica']) {
          const sender = schedule[1]
          if (!links['logica-datos'].some(p => p[0] === sender && p[1] === data[1])) continue
          remember(web, login, api, data, schedule)
          const notice = links['logica-aviso'].find(p => p[0] === sender)
          if (notice) return {
            route: [web, login, api, data, schedule, [data[1], sender], notice],
            delivered: true, message: 'La cita se guarda y el recordatorio sale el día anterior.',
          }
        }
      }
    }
  }
  const flow = mission.flujos[route.length]
  const stop = route.at(-1)?.[1] ?? nodes.find(n => flow.a.includes(n.serviceId))?.uid
  const split = Object.values(links).every(list => list.length)
  return { route, stop, delivered: false, message: split
    ? 'Usa la misma API para el portal y el acceso. La función programada debe leer las citas guardadas y enviar el aviso.'
    : 'Se interrumpió el recorrido. Revisa este paso: ' + flow.texto.toLowerCase() + '.' }
}
