import test from 'node:test'
import assert from 'node:assert/strict'
import { evaluateLocal } from '../src/lib/evaluate.js'
import { MISSION_BY_ID } from '../src/data/missions.js'

function evaluate(id, services, pairs = []) {
  const nodes = services.map((serviceId, uid) => ({ uid, serviceId }))
  return evaluateLocal(MISSION_BY_ID[id], nodes, pairs.map(([from, to]) => ({ from, to })))
}

test('El presupuesto es un límite y Amplify incluye la distribución', () => {
  assert.equal(evaluate('panaderia', ['amplify']).aprobado, true)
  assert.equal(evaluate('panaderia', ['amplify', 'ec2']).aprobado, false)
  assert.equal(evaluate('panaderia', ['s3', 'cloudfront']).aprobado, false)
  assert.equal(evaluate('panaderia', ['s3', 'cloudfront'], [[1, 0]]).score, 90)
})

test('Los extras de la tienda no sustituyen las conexiones del pedido', () => {
  const services = ['amplify', 'apigw', 'lambda', 'dynamodb', 'ses', 'cloudwatch', 'cognito']
  assert.equal(evaluate('tienda', services).aprobado, false)
  assert.equal(evaluate('tienda', services, [[0, 1], [1, 2], [2, 3], [2, 4]]).score, 100)
})

test('La clínica requiere un portal conectado y acceso a las mismas citas', () => {
  const services = ['s3', 'cognito', 'apigw', 'lambda', 'dynamodb', 'eventbridge', 'sns']
  const flows = [[1, 2], [2, 3], [3, 4], [5, 3], [3, 6]]
  assert.equal(evaluate('clinica', services, flows).aprobado, false)
  assert.equal(evaluate('clinica', services, [[0, 2], ...flows]).score, 90)
  const split = [[0, 2], [1, 2], [2, 3], [3, 4], [5, 7], [7, 6]]
  const twoFunctions = [...services, 'lambda']
  assert.equal(evaluate('clinica', twoFunctions, split).aprobado, false)
  assert.equal(evaluate('clinica', twoFunctions, [...split, [7, 4]]).aprobado, true)
})
