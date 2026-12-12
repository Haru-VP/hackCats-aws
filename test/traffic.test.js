import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../src/lib/traffic.js'
import { MISSION_BY_ID } from '../src/data/missions.js'
import { loadDraft, saveDraft } from '../src/lib/drafts.js'

function run(id, services, pairs, event) {
  const nodes = services.map((serviceId, uid) => ({ uid, serviceId }))
  return simulate(MISSION_BY_ID[id], nodes, pairs.map(([from, to]) => ({ from, to })), event)
}

test('La panadería distingue la entrega, el dominio y el presupuesto reducido', () => {
  const services = ['s3', 'cloudfront', 'route53']
  const check = (pairs, event) => run('panaderia', services, pairs, event)
  assert.equal(check([]).stop, 0)
  assert.deepEqual(check([[1, 0]]).route, [[0, 1]])
  assert.equal(check([[1, 0]], 'rush').delivered, false)
  assert.equal(check([[1, 0], [1, 2]], 'rush').delivered, true)
  assert.equal(check([[1, 0]], 'budget').delivered, false)
  assert.equal(run('panaderia', ['amplify'], [], 'budget').delivered, true)
})

test('Black Friday exige monitorear el procesador del pedido', () => {
  const services = ['amplify', 'apigw', 'lambda', 'dynamodb', 'ses', 'cloudwatch', 'lambda']
  const pairs = [[0, 1], [1, 2], [2, 3]]
  assert.equal(run('tienda', services, pairs).stop, 2)
  pairs.push([2, 4], [5, 6])
  assert.equal(run('tienda', services, pairs, 'rush').delivered, false)
  assert.equal(run('tienda', services, [...pairs, [2, 5]], 'rush').delivered, true)
})

test('La cola debe llegar a la función que envía los avisos y lee las citas', () => {
  const services = ['s3', 'cognito', 'apigw', 'lambda', 'dynamodb', 'eventbridge', 'sns', 'lambda', 'sqs']
  const pairs = [[0, 2], [1, 2], [2, 3], [3, 4], [5, 7], [7, 6], [3, 8]]
  assert.equal(run('clinica', services, pairs).delivered, false)
  pairs.push([7, 4])
  assert.equal(run('clinica', services, pairs, 'rush').stop, 7)
  pairs.push([7, 8])
  const trace = run('clinica', services, pairs, 'rush')
  assert.equal(trace.delivered, true)
  assert.deepEqual(trace.route.slice(-3), [[8, 7], [4, 7], [7, 6]])
})

test('El guardado separa las misiones y descarta conexiones dañadas', () => {
  const values = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  } })
  try {
    const nodes = [{ uid: 'a', serviceId: 's3', x: 20, y: 40 }]
    saveDraft('panaderia', { nodes, edges: [], event: 'rush' })
    assert.equal(loadDraft('panaderia').event, 'rush')
    assert.equal(loadDraft('tienda'), null)
    saveDraft('tienda', { nodes, edges: [{ from: 'a', to: 'b' }] })
    assert.equal(loadDraft('tienda'), null)
    saveDraft('panaderia', { nodes: [] })
    assert.equal(loadDraft('panaderia'), null)
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})
