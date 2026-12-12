// Acceso a misiones: las fijas (código) y las generadas por IA (DynamoDB).
import { GetItemCommand, PutItemCommand, ScanCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb'
import { ddb } from './clients.js'
import { MISSION_BY_ID } from './data/missions.js'

const MISSIONS_TABLE = process.env.MISSIONS_TABLE
const GEN_PER_HOUR = Number(process.env.GEN_PER_HOUR || 30)

export class BadRequest extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}

const cache = new Map()

export async function getMission(id) {
  if (typeof id !== 'string') throw new BadRequest('Misión desconocida')
  if (MISSION_BY_ID[id]) return MISSION_BY_ID[id]
  if (!/^ia-[a-z0-9]{8}$/.test(id)) throw new BadRequest('Misión desconocida')
  if (cache.has(id)) return cache.get(id)
  const res = await ddb.send(new GetItemCommand({ TableName: MISSIONS_TABLE, Key: { id: { S: id } } }))
  if (!res.Item) throw new BadRequest('Misión desconocida')
  const mission = JSON.parse(res.Item.data.S)
  cache.set(id, mission)
  return mission
}

export async function saveAiMission(mission) {
  await ddb.send(
    new PutItemCommand({
      TableName: MISSIONS_TABLE,
      Item: {
        id: { S: mission.id },
        kind: { S: 'mission' },
        nivel: { N: String(mission.nivel) },
        createdAt: { S: mission.createdAt },
        data: { S: JSON.stringify(mission) },
      },
    }),
  )
  cache.set(mission.id, mission)
}

// La solución de referencia solo se usa para validar: no se envía al navegador.
export function publicMission(mission) {
  const { solucion: _solucion, ...rest } = mission
  return rest
}

export async function listAiMissions(limit = 12) {
  const res = await ddb.send(
    new ScanCommand({
      TableName: MISSIONS_TABLE,
      FilterExpression: 'kind = :m',
      ExpressionAttributeValues: { ':m': { S: 'mission' } },
    }),
  )
  return (res.Items ?? [])
    .map((i) => publicMission(JSON.parse(i.data.S)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit)
}

// Límite global de generaciones por hora para controlar el costo de Bedrock.
export async function checkGenerationQuota() {
  const now = new Date()
  const bucket = now.toISOString().slice(0, 13) // AAAA-MM-DDTHH
  try {
    await ddb.send(
      new UpdateItemCommand({
        TableName: MISSIONS_TABLE,
        Key: { id: { S: `quota#${bucket}` } },
        UpdateExpression: 'ADD #c :one SET kind = :q, expiresAt = :exp',
        ConditionExpression: 'attribute_not_exists(#c) OR #c < :max',
        ExpressionAttributeNames: { '#c': 'count' },
        ExpressionAttributeValues: {
          ':one': { N: '1' },
          ':max': { N: String(GEN_PER_HOUR) },
          ':q': { S: 'quota' },
          ':exp': { N: String(Math.floor(now.getTime() / 1000) + 2 * 3600) },
        },
      }),
    )
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      throw new BadRequest('Se alcanzó el límite de misiones nuevas por esta hora. Intenta más tarde.', 429)
    }
    throw err
  }
}
