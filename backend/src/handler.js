// Lambda única detrás de API Gateway (HTTP API).
//   POST /evaluate  -> evalúa el diseño en el servidor + mentor IA (Bedrock) + guarda puntaje
//   GET  /ranking   -> top 10 de una misión (DynamoDB)
//
// Los datos de misiones/servicios y el evaluador se copian desde ../src al desplegar,
// así frontend y backend usan exactamente las mismas reglas.
import { DynamoDBClient, PutItemCommand, QueryCommand } from '@aws-sdk/client-dynamodb'
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { AssumeRoleCommand, STSClient } from '@aws-sdk/client-sts'
import { MISSION_BY_ID } from './data/missions.js'
import { SERVICE_BY_ID } from './data/services.js'
import { evaluateLocal } from './lib/evaluate.js'

const TABLE = process.env.TABLE_NAME
const MODEL_ID = process.env.MODEL_ID
const BEDROCK_ROLE_ARN = process.env.BEDROCK_ROLE_ARN
const ddb = new DynamoDBClient({})
const sts = new STSClient({})

// Cliente de Bedrock. Si hay BEDROCK_ROLE_ARN, asume ese rol (de otra cuenta con
// Bedrock habilitado) y reutiliza las credenciales temporales hasta que estén por vencer.
let bedrock = BEDROCK_ROLE_ARN ? null : new BedrockRuntimeClient({})
let bedrockExpires = Infinity
async function getBedrock() {
  if (bedrock && Date.now() < bedrockExpires - 5 * 60_000) return bedrock
  const { Credentials: c } = await sts.send(
    new AssumeRoleCommand({ RoleArn: BEDROCK_ROLE_ARN, RoleSessionName: 'arquitecto-mentor', DurationSeconds: 3600 }),
  )
  bedrock = new BedrockRuntimeClient({
    credentials: { accessKeyId: c.AccessKeyId, secretAccessKey: c.SecretAccessKey, sessionToken: c.SessionToken },
  })
  bedrockExpires = new Date(c.Expiration).getTime()
  return bedrock
}

const MAX_NODES = 40

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export async function handler(event) {
  const method = event.requestContext?.http?.method
  const path = event.rawPath
  // Preflight CORS: API Gateway agrega los encabezados, solo hace falta responder 2xx.
  if (method === 'OPTIONS') return { statusCode: 204 }
  try {
    if (method === 'POST' && path === '/evaluate') return await evaluateRoute(event)
    if (method === 'GET' && path === '/ranking') return await rankingRoute(event)
    if (method === 'GET' && path === '/health') return json(200, { ok: true })
    return json(404, { error: 'Ruta no encontrada' })
  } catch (err) {
    if (err instanceof BadRequest) return json(400, { error: err.message })
    console.error('Error no controlado', err)
    return json(500, { error: 'Error interno' })
  }
}

class BadRequest extends Error {}

function parseBody(event) {
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString() : event.body
    return JSON.parse(raw || '{}')
  } catch {
    throw new BadRequest('JSON inválido')
  }
}

function cleanPlayer(name) {
  if (typeof name !== 'string') return null
  const clean = name.replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 20)
  return clean || null
}

// Valida y normaliza el diseño enviado por el cliente.
function parseDesign(body) {
  const mission = MISSION_BY_ID[body.missionId]
  if (!mission) throw new BadRequest('Misión desconocida')
  if (!Array.isArray(body.nodes) || !Array.isArray(body.edges)) throw new BadRequest('Faltan nodes/edges')
  if (body.nodes.length > MAX_NODES) throw new BadRequest(`Máximo ${MAX_NODES} servicios`)

  const nodes = body.nodes
    .filter((n) => n && typeof n.uid === 'string' && SERVICE_BY_ID[n.serviceId])
    .map((n) => ({ uid: n.uid.slice(0, 40), serviceId: n.serviceId }))
  const uids = new Set(nodes.map((n) => n.uid))
  const edges = body.edges
    .filter((e) => e && uids.has(e.from) && uids.has(e.to) && e.from !== e.to)
    .slice(0, MAX_NODES * 4)
    .map((e) => ({ from: e.from, to: e.to }))
  return { mission, nodes, edges }
}

async function evaluateRoute(event) {
  const body = parseBody(event)
  const { mission, nodes, edges } = parseDesign(body)

  // El puntaje se calcula en el servidor: el ranking no depende de lo que diga el navegador.
  const result = evaluateLocal(mission, nodes, edges)

  const started = Date.now()
  let mentor = null
  let fuente = 'reglas'
  try {
    mentor = await askMentor(mission, nodes, edges, result)
    fuente = 'ia'
  } catch (err) {
    console.warn('Bedrock no disponible, uso mentor por reglas:', err.name, err.message)
    mentor = ruleMentor(result)
  }
  console.log(JSON.stringify({ metric: 'evaluate', missionId: mission.id, score: result.score, fuente, ms: Date.now() - started }))

  const player = cleanPlayer(body.player)
  if (player) await saveScore(mission.id, player, result)

  return json(200, { ...result, fuente, mentor })
}

async function askMentor(mission, nodes, edges, result) {
  const byUid = Object.fromEntries(nodes.map((n) => [n.uid, SERVICE_BY_ID[n.serviceId].name]))
  const context = {
    mision: { titulo: mission.titulo, cliente: mission.cliente, historia: mission.historia, presupuestoUSDmes: mission.presupuesto },
    disenoDelJugador: {
      servicios: nodes.map((n) => byUid[n.uid]),
      conexiones: edges.map((e) => `${byUid[e.from]} -> ${byUid[e.to]}`),
    },
    evaluacion: {
      puntaje: result.score,
      costoEstimadoUSDmes: result.costo,
      requisitosFaltantes: result.requisitos.filter((r) => !r.ok).map((r) => r.texto),
      conexionesFaltantes: result.flujos.filter((f) => !f.ok).map((f) => f.texto),
      observaciones: result.consejos,
    },
  }

  const client = await getBedrock()
  const res = await client.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      system: [{
        text:
          'Eres un mentor de arquitectura en AWS, amable y claro, para principiantes que hablan español. ' +
          'Responde en español neutro, en máximo 4 frases, sin markdown ni listas. ' +
          'Primero reconoce algo concreto que el jugador hizo bien; luego explica el problema más importante ' +
          'de su diseño en lenguaje sencillo y relacionado con el negocio del cliente; termina con un consejo accionable. ' +
          'Usa solo los datos que se te dan; no inventes requisitos ni precios.',
      }],
      messages: [{ role: 'user', content: [{ text: JSON.stringify(context) }] }],
      inferenceConfig: { maxTokens: 300, temperature: 0.4 },
    }),
    { abortSignal: AbortSignal.timeout(8000) },
  )
  const text = res.output?.message?.content?.map((c) => c.text).join('').trim()
  if (!text) throw new Error('Respuesta vacía del modelo')
  return text
}

// Retroalimentación de respaldo cuando Bedrock no responde.
function ruleMentor(result) {
  const falta = [...result.requisitos, ...result.flujos].find((x) => !x.ok)
  if (result.aprobado) {
    const extra =
      result.consejos[0] ??
      (result.estrellas === 3
        ? 'Para ir más allá, revisa qué pilar Well-Architected quedó más bajo.'
        : 'Revisa los puntos extra para llevarte las 3 estrellas.')
    return `¡Buen trabajo! Tu diseño resuelve lo que pidió el cliente con un costo de ${result.costo} USD al mes. ${extra}`
  }
  const pista = falta?.pista ?? result.consejos[0] ?? 'Revisa la lista de requisitos del cliente.'
  return `Vas por buen camino, pero aún falta algo importante: ${falta ? falta.texto.toLowerCase() : 'ajustar el diseño'}. ${pista}`
}

async function saveScore(missionId, player, result) {
  try {
    await ddb.send(
      new PutItemCommand({
        TableName: TABLE,
        Item: {
          missionId: { S: missionId },
          player: { S: player },
          score: { N: String(result.score) },
          estrellas: { N: String(result.estrellas) },
          costo: { N: String(result.costo) },
          updatedAt: { S: new Date().toISOString() },
        },
        // Solo se guarda si es el mejor puntaje del jugador en esa misión.
        ConditionExpression: 'attribute_not_exists(player) OR score < :s',
        ExpressionAttributeValues: { ':s': { N: String(result.score) } },
      }),
    )
  } catch (err) {
    if (err.name !== 'ConditionalCheckFailedException') console.error('No se pudo guardar el puntaje', err)
  }
}

async function rankingRoute(event) {
  const missionId = event.queryStringParameters?.missionId
  if (!MISSION_BY_ID[missionId]) throw new BadRequest('Misión desconocida')
  const res = await ddb.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'missionId = :m',
      ExpressionAttributeValues: { ':m': { S: missionId } },
    }),
  )
  const top = (res.Items ?? [])
    .map((i) => ({ player: i.player.S, score: Number(i.score.N), estrellas: Number(i.estrellas.N), costo: Number(i.costo.N) }))
    .sort((a, b) => b.score - a.score || a.costo - b.costo)
    .slice(0, 10)
  return json(200, { missionId, top })
}
