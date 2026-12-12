// Publica el frontend en AWS Amplify Hosting (despliegue manual, sin conectar GitHub).
// Uso:  node scripts/deploy-frontend.mjs      (perfil AWS "hackathon" por defecto)
// Requiere haber desplegado el backend antes (crea .env.local con VITE_API_URL).
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const root = join(import.meta.dirname, '..')
const profile = process.env.AWS_PROFILE || 'hackathon'
const region = process.env.AWS_REGION || 'us-east-2'
const appName = 'arquitecto-en-apuros'
const branch = 'main'

const aws = (...args) =>
  JSON.parse(execFileSync('aws', [...args, '--profile', profile, '--region', region, '--output', 'json'], { encoding: 'utf8' }) || 'null')

if (!existsSync(join(root, '.env.local'))) console.warn('⚠ No hay .env.local: el juego se publicará sin API (solo evaluación local).')

console.log('1/4 Compilando…')
execFileSync('npm run build', { cwd: root, stdio: 'inherit', shell: true })

console.log('2/4 Empaquetando dist/ en zip…')
const dist = join(root, 'dist')
const zip = join(root, 'dist.zip')
rmSync(zip, { force: true })
// bsdtar (incluido en Windows y macOS) genera zip con rutas "/" como exige Amplify.
execFileSync('tar', ['-a', '-cf', zip, ...readdirSync(dist)], { cwd: dist })

console.log('3/4 Preparando la app de Amplify…')
let app = aws('amplify', 'list-apps').apps.find((a) => a.name === appName)
if (!app) app = aws('amplify', 'create-app', '--name', appName, '--platform', 'WEB').app
const branches = aws('amplify', 'list-branches', '--app-id', app.appId).branches
if (!branches.some((b) => b.branchName === branch)) aws('amplify', 'create-branch', '--app-id', app.appId, '--branch-name', branch)

console.log('4/4 Subiendo y publicando…')
const { jobId, zipUploadUrl } = aws('amplify', 'create-deployment', '--app-id', app.appId, '--branch-name', branch)
const up = await fetch(zipUploadUrl, { method: 'PUT', body: readFileSync(zip), headers: { 'Content-Type': 'application/zip' } })
if (!up.ok) throw new Error(`Falló la subida del zip: HTTP ${up.status}`)
aws('amplify', 'start-deployment', '--app-id', app.appId, '--branch-name', branch, '--job-id', jobId)

for (;;) {
  const status = aws('amplify', 'get-job', '--app-id', app.appId, '--branch-name', branch, '--job-id', jobId).job.summary.status
  if (status === 'SUCCEED') break
  if (['FAILED', 'CANCELLED'].includes(status)) throw new Error(`El despliegue terminó en ${status}`)
  await sleep(3000)
}
rmSync(zip, { force: true })
console.log(`✅ Publicado: https://${branch}.${app.defaultDomain}`)
