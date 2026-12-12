// Clientes de AWS compartidos por todos los módulos de la Lambda.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime'
import { AssumeRoleCommand, STSClient } from '@aws-sdk/client-sts'

export const ddb = new DynamoDBClient({})
const sts = new STSClient({})

const MODEL_ID = process.env.MODEL_ID
const BEDROCK_ROLE_ARN = process.env.BEDROCK_ROLE_ARN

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

// Llama al modelo con un prompt de sistema y un mensaje.
// Devuelve el texto y el uso real de tokens (para medir el costo).
export async function converse({ system, user, maxTokens = 300, temperature = 0.2, timeoutMs = 8000 }) {
  const client = await getBedrock()
  const res = await client.send(
    new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: system }],
      messages: [{ role: 'user', content: [{ text: user }] }],
      inferenceConfig: { maxTokens, temperature },
    }),
    { abortSignal: AbortSignal.timeout(timeoutMs) },
  )
  const text = res.output?.message?.content?.map((c) => c.text).join('').trim()
  if (!text) throw new Error('Respuesta vacía del modelo')
  return {
    text,
    usage: { input: res.usage?.inputTokens ?? 0, output: res.usage?.outputTokens ?? 0, bedrockMs: res.metrics?.latencyMs ?? 0 },
  }
}
