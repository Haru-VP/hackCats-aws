// Generación de misiones con Amazon Bedrock.
// La IA propone la misión y una solución de referencia; el código valida todo
// con el mismo evaluador del juego. Si la misión no es resoluble, se descarta.
import { randomBytes } from 'node:crypto'
import { converse } from './clients.js'
import { SERVICES, SERVICE_BY_ID, VALID_LINKS, isValidLink } from './data/services.js'
import { evaluateLocal } from './lib/evaluate.js'

// El tema lo elige el servidor (no el usuario): evita prompts maliciosos y contenido inapropiado.
const NEGOCIOS = [
  'veterinaria de barrio', 'food truck de arepas', 'gimnasio pequeño', 'colegio rural', 'ferretería familiar',
  'agencia de turismo local', 'ONG de reciclaje', 'librería independiente', 'cafetería de especialidad',
  'taller de bicicletas', 'emprendimiento de ropa artesanal', 'escuela de música', 'consultorio de psicología',
  'floristería', 'banda de rock independiente', 'huerta urbana que vende canastas', 'academia de idiomas',
  'servicio de mudanzas', 'radio comunitaria', 'equipo de fútbol aficionado', 'panadería de pueblo',
  'peluquería', 'tienda de videojuegos usados', 'refugio de animales', 'cooperativa de café',
  'festival cultural', 'biblioteca municipal', 'app de domicilios de un barrio', 'estudio de tatuajes', 'museo pequeño',
]

const NIVELES = {
  1: { requisitos: '2 o 3', flujos: '0 o 1', presupuesto: 'entre 3 y 10', idea: 'un problema simple: publicar contenido, guardar archivos o aguantar visitas' },
  2: { requisitos: '4 o 5', flujos: '2 o 3', presupuesto: 'entre 10 y 25', idea: 'una aplicación con API, lógica y base de datos' },
  3: { requisitos: '6 o 7', flujos: '4 o 5', presupuesto: 'entre 20 y 40', idea: 'un sistema con usuarios, tareas programadas, mensajería o seguridad' },
}

const CATALOGO = SERVICES.map((s) => `- ${s.id}: ${s.name}. ${s.desc} (~${s.cost} USD/mes)`).join('\n')
const CONEXIONES = [...new Set(VALID_LINKS.map((l) => [...l].sort().join(' - ')))].join(', ')

const SYSTEM = `Eres diseñador de niveles de un juego educativo en español para aprender arquitectura en AWS.
Creas encargos de negocios ficticios de Latinoamérica. Todo el contenido debe ser apto para todo público,
sin marcas reales ni personas famosas.
Solo puedes usar estos servicios (usa exactamente estos ids):
${CATALOGO}

Reglas de diseño:
- En "anyOf" van servicios ALTERNATIVOS: cada uno resuelve el requisito por sí solo
  (ej.: publicar una web -> ["amplify","s3"]; guardar datos -> ["dynamodb","rds"]).
  No mezcles servicios de capas distintas en el mismo anyOf (una interfaz web nunca se resuelve con una base de datos).
- Los "flujos" y las "conexiones" de la solución solo pueden usar estas conexiones directas válidas en AWS:
  ${CONEXIONES}.
  Por ejemplo, una base de datos no envía notificaciones por sí sola: la lógica (lambda) lee la base y llama a sns.

Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional, con esta forma:
{
  "titulo": "máximo 60 caracteres",
  "cliente": "nombre ficticio y negocio",
  "emoji": "un solo emoji",
  "historia": "2 o 3 frases: qué problema tiene el negocio, en lenguaje sencillo",
  "presupuesto": número en USD por mes,
  "requisitos": [{ "texto": "lo que pide el cliente, sin nombrar servicios", "anyOf": ["ids que lo resuelven"], "pista": "explicación breve de qué servicio sirve y por qué" }],
  "flujos": [{ "texto": "qué debe conectarse con qué, en lenguaje de negocio", "a": ["ids"], "b": ["ids"] }],
  "bonus": [{ "texto": "buena práctica opcional", "anyOf": ["ids"] }],
  "solucion": { "servicios": ["ids"], "conexiones": [["id", "id"]] }
}
La "solucion" debe cumplir TODOS los requisitos y flujos y costar menos que el presupuesto.`

// Servicios intercambiables entre sí. Un requisito solo acepta alternativas del mismo grupo
// que su primer servicio: así "API" no se da por cumplida poniendo solo Lambda.
const ALTERNATIVAS = [
  ['amplify', 's3', 'cloudfront'], // publicar una web
  ['dynamodb', 'rds'], // guardar datos
  ['lambda', 'ec2'], // ejecutar la lógica
  ['sns', 'ses'], // avisar a usuarios
]
function soloAlternativas(list) {
  if (!list.length) return list
  const grupo = ALTERNATIVAS.find((g) => g.includes(list[0]))
  return grupo ? list.filter((id) => grupo.includes(id)) : [list[0]]
}

// Limpia el texto de la IA: quita caracteres de control y < > (intencional).
// oxlint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u001f<>]/g
const clean = (s, max) =>
  typeof s === 'string' ? s.replace(UNSAFE_CHARS, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : ''
const ids = (arr) => [...new Set((Array.isArray(arr) ? arr : []).filter((id) => SERVICE_BY_ID[id]))]

function parseJson(text) {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('La IA no devolvió JSON')
  return JSON.parse(text.slice(start, end + 1))
}

// Normaliza la propuesta de la IA y comprueba que sea jugable y resoluble.
export function buildMission(raw, nivel) {
  const requisitos = (raw.requisitos ?? []).slice(0, 8)
    .map((r, i) => ({ id: `r${i}`, texto: clean(r?.texto, 90), anyOf: soloAlternativas(ids(r?.anyOf)), pista: clean(r?.pista, 180) }))
    .filter((r) => r.texto && r.anyOf.length)
    .map((r) => ({ ...r, pista: r.pista || `Piensa en: ${r.anyOf.map((id) => SERVICE_BY_ID[id].name).join(' o ')}.` }))
  if (requisitos.length < 2) throw new Error('Muy pocos requisitos válidos')

  // Solo se conservan los extremos que forman una conexión válida en AWS.
  let flujos = (raw.flujos ?? []).slice(0, 6)
    .map((f, i) => {
      const a = ids(f?.a)
      const b = ids(f?.b)
      return {
        id: `f${i}`,
        texto: clean(f?.texto, 90),
        a: a.filter((x) => b.some((y) => isValidLink(x, y))),
        b: b.filter((y) => a.some((x) => isValidLink(x, y))),
      }
    })
    .filter((f) => f.texto && f.a.length && f.b.length)
  const bonus = (raw.bonus ?? []).slice(0, 3)
    .map((b, i) => ({ id: `b${i}`, texto: clean(b?.texto, 90), anyOf: soloAlternativas(ids(b?.anyOf)) }))
    .filter((b) => b.texto && b.anyOf.length)

  const servicios = ids(raw.solucion?.servicios)
  const nodes = servicios.map((id) => ({ uid: id, serviceId: id }))
  const edges = (Array.isArray(raw.solucion?.conexiones) ? raw.solucion.conexiones : [])
    .filter((c) => Array.isArray(c) && servicios.includes(c[0]) && servicios.includes(c[1]) && isValidLink(c[0], c[1]))
    .map(([from, to]) => ({ from, to }))

  const mission = {
    id: `ia-${randomBytes(4).toString('hex')}`,
    nivel,
    generada: true,
    createdAt: new Date().toISOString(),
    emoji: clean(raw.emoji, 8) || '✨',
    titulo: clean(raw.titulo, 60),
    cliente: clean(raw.cliente, 70),
    historia: clean(raw.historia, 420),
    presupuesto: Math.min(100, Math.max(1, Math.round(Number(raw.presupuesto) || 0))),
    requisitos,
    flujos,
    bonus,
    solucion: { servicios, conexiones: edges.map((e) => [e.from, e.to]) },
  }
  if (!mission.titulo || !mission.cliente || !mission.historia) throw new Error('Faltan textos')

  // 1. La solución de referencia debe cumplir todos los requisitos.
  let check = evaluateLocal(mission, nodes, edges)
  if (check.requisitos.some((r) => !r.ok)) throw new Error('La solución de la IA no cumple sus propios requisitos')
  // 2. Los flujos que ni la propia solución cumple se descartan (la IA se equivocó).
  mission.flujos = flujos = flujos.filter((f) => check.flujos.find((x) => x.id === f.id)?.ok)
  // 3. El presupuesto debe permitir resolverla, con algo de margen.
  if (check.costo > 100) throw new Error('Solución demasiado cara')
  mission.presupuesto = Math.max(mission.presupuesto, Math.ceil(check.costo * 1.25))
  check = evaluateLocal(mission, nodes, edges)
  if (!check.aprobado) throw new Error(`La misión no es resoluble (nota de referencia ${check.score})`)
  return mission
}

export async function generateMission(nivel, attempts = 2) {
  const spec = NIVELES[nivel]
  let lastError
  const tokens = { input: 0, output: 0 } // incluye los intentos fallidos: también cuestan
  for (let i = 1; i <= attempts; i++) {
    const negocio = NEGOCIOS[Math.floor(Math.random() * NEGOCIOS.length)]
    try {
      const { text, usage } = await converse({
        system: SYSTEM,
        user:
          `Crea una misión de nivel ${nivel} para este negocio: ${negocio}. ` +
          `Debe ser ${spec.idea}. Usa ${spec.requisitos} requisitos, ${spec.flujos} flujos, hasta 2 bonus ` +
          `y un presupuesto ${spec.presupuesto} USD/mes.`,
        maxTokens: 1500,
        temperature: 0.7,
        timeoutMs: 12000,
      })
      tokens.input += usage.input
      tokens.output += usage.output
      return { mission: buildMission(parseJson(text), nivel), intentos: i, tokens }
    } catch (err) {
      lastError = err
      console.warn(`Intento ${i} de generar misión falló:`, err.message)
    }
  }
  lastError.tokens = tokens
  lastError.intentos = attempts
  throw lastError
}
