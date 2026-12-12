// Despliega el backend con CloudFormation usando solo el AWS CLI.
// Uso:  node backend/deploy.mjs           (perfil AWS "hackathon" por defecto)
//       AWS_PROFILE=otro node backend/deploy.mjs
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const build = join(here, '.build')
const profile = process.env.AWS_PROFILE || 'hackathon'
const region = process.env.AWS_REGION || 'us-east-2'
const stack = 'arquitecto-en-apuros'

const aws = (...args) =>
  execFileSync('aws', [...args, '--profile', profile, '--region', region], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()

// 1. Armar el paquete de la Lambda con el mismo código de reglas que usa el frontend.
console.log('1/4 Armando el paquete de la Lambda…')
rmSync(build, { recursive: true, force: true })
mkdirSync(build, { recursive: true })
cpSync(join(here, 'src'), build, { recursive: true })
cpSync(join(root, 'src', 'data'), join(build, 'data'), { recursive: true })
// evaluate.js importa otros módulos de src/lib (order.js, clinic.js), así que se copia la carpeta completa.
cpSync(join(root, 'src', 'lib'), join(build, 'lib'), { recursive: true })

// 2. Bucket S3 privado para los artefactos del despliegue.
const account = aws('sts', 'get-caller-identity', '--query', 'Account', '--output', 'text')
const bucket = `arquitecto-artifacts-${account}-${region}`
console.log(`2/4 Bucket de artefactos: ${bucket}`)
try {
  aws('s3api', 'head-bucket', '--bucket', bucket)
} catch {
  aws('s3api', 'create-bucket', '--bucket', bucket, '--create-bucket-configuration', `LocationConstraint=${region}`)
}

// 3. Empaquetar y desplegar.
console.log('3/4 Subiendo código y desplegando (CloudFormation)…')
const packaged = join(here, '.build-packaged.yaml')
aws('cloudformation', 'package', '--template-file', join(here, 'template.yaml'), '--s3-bucket', bucket, '--output-template-file', packaged)
// BEDROCK_ROLE_ARN (opcional): rol de otra cuenta con Bedrock. Si no se pasa, se conserva el valor anterior.
const overrides = process.env.BEDROCK_ROLE_ARN !== undefined ? ['--parameter-overrides', `BedrockRoleArn=${process.env.BEDROCK_ROLE_ARN}`] : []
execFileSync('aws', ['cloudformation', 'deploy', '--template-file', packaged, '--stack-name', stack,
  '--capabilities', 'CAPABILITY_IAM', '--no-fail-on-empty-changeset', ...overrides, '--profile', profile, '--region', region], { stdio: 'inherit' })

// 4. Guardar la URL de la API para el frontend.
const apiUrl = aws('cloudformation', 'describe-stacks', '--stack-name', stack, '--query', "Stacks[0].Outputs[?OutputKey=='ApiUrl'].OutputValue", '--output', 'text')
writeFileSync(join(root, '.env.local'), `VITE_API_URL=${apiUrl}\n`)
console.log(`4/4 Listo. API: ${apiUrl}  (guardada en .env.local)`)
