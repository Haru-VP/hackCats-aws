// Catálogo de servicios disponibles en el tablero.
// costo: estimación educativa en USD/mes para un negocio pequeño (orden de magnitud, no precio oficial).
export const CATEGORIES = {
  frontend: { label: 'Frontend y red', color: '#8b5cf6' },
  compute: { label: 'Cómputo', color: '#f59e0b' },
  data: { label: 'Datos', color: '#3b82f6' },
  integration: { label: 'Integración', color: '#ec4899' },
  security: { label: 'Seguridad', color: '#ef4444' },
  ops: { label: 'Operación e IA', color: '#10b981' },
}

export const SERVICES = [
  { id: 'amplify', name: 'Amplify Hosting', abbr: 'AMP', category: 'frontend', cost: 1, desc: 'Publica tu web (React, Vue, HTML) con CDN y HTTPS incluidos.' },
  { id: 's3', name: 'S3', abbr: 'S3', category: 'data', cost: 1, desc: 'Guarda archivos: imágenes, documentos, sitios estáticos.' },
  { id: 'cloudfront', name: 'CloudFront', abbr: 'CF', category: 'frontend', cost: 1, desc: 'CDN: entrega contenido desde servidores cercanos al usuario.' },
  { id: 'route53', name: 'Route 53', abbr: 'R53', category: 'frontend', cost: 1, desc: 'DNS: conecta tu dominio (minegocio.com) con tus servicios.' },
  { id: 'apigw', name: 'API Gateway', abbr: 'API', category: 'frontend', cost: 1, desc: 'Puerta de entrada HTTP para tu backend.' },
  { id: 'elb', name: 'Load Balancer', abbr: 'ELB', category: 'frontend', cost: 18, desc: 'Reparte el tráfico entre varios servidores.' },
  { id: 'lambda', name: 'Lambda', abbr: 'λ', category: 'compute', cost: 0.5, desc: 'Ejecuta código sin servidores. Pagas solo cuando se usa.' },
  { id: 'ec2', name: 'EC2', abbr: 'EC2', category: 'compute', cost: 15, desc: 'Servidor virtual encendido 24/7. Control total, más mantenimiento.' },
  { id: 'dynamodb', name: 'DynamoDB', abbr: 'DDB', category: 'data', cost: 1, desc: 'Base de datos NoSQL serverless, muy rápida y escalable.' },
  { id: 'rds', name: 'RDS', abbr: 'RDS', category: 'data', cost: 25, desc: 'Base de datos relacional administrada (MySQL, PostgreSQL).' },
  { id: 'sqs', name: 'SQS', abbr: 'SQS', category: 'integration', cost: 0.5, desc: 'Cola de mensajes: absorbe picos y desacopla procesos.' },
  { id: 'sns', name: 'SNS', abbr: 'SNS', category: 'integration', cost: 0.5, desc: 'Envía notificaciones (SMS, push) a muchos destinos.' },
  { id: 'ses', name: 'SES', abbr: 'SES', category: 'integration', cost: 1, desc: 'Envía correos electrónicos transaccionales.' },
  { id: 'eventbridge', name: 'EventBridge', abbr: 'EVB', category: 'integration', cost: 0.5, desc: 'Programa tareas y reacciona a eventos (ej. todos los días a las 8 am).' },
  { id: 'cognito', name: 'Cognito', abbr: 'COG', category: 'security', cost: 0, desc: 'Registro e inicio de sesión de usuarios.' },
  { id: 'waf', name: 'WAF', abbr: 'WAF', category: 'security', cost: 6, desc: 'Firewall web: bloquea bots y ataques comunes.' },
  { id: 'cloudwatch', name: 'CloudWatch', abbr: 'CW', category: 'ops', cost: 2, desc: 'Logs, métricas y alarmas de todo tu sistema.' },
  { id: 'bedrock', name: 'Bedrock', abbr: 'AI', category: 'ops', cost: 5, desc: 'Modelos de IA generativa listos para usar vía API.' },
]

export const SERVICE_BY_ID = Object.fromEntries(SERVICES.map((s) => [s.id, s]))

// Conexiones directas que tienen sentido en una arquitectura AWS real (sin dirección).
// Las usa el generador de misiones con IA para no enseñar conexiones incorrectas.
export const VALID_LINKS = [
  // Entrada y frontend
  ['route53', 'amplify'], ['route53', 'cloudfront'], ['route53', 'elb'], ['route53', 'apigw'],
  ['cloudfront', 's3'], ['cloudfront', 'apigw'], ['cloudfront', 'elb'], ['cloudfront', 'waf'],
  ['amplify', 's3'], ['amplify', 'apigw'], ['amplify', 'cognito'], ['amplify', 'waf'],
  ['apigw', 'waf'], ['apigw', 'cognito'], ['apigw', 'lambda'], ['apigw', 'sqs'], ['apigw', 'ec2'],
  ['elb', 'ec2'], ['elb', 'waf'], ['elb', 'lambda'],
  // Cómputo hacia datos, integración e IA
  ...['lambda', 'ec2'].flatMap((c) =>
    ['dynamodb', 'rds', 's3', 'sqs', 'sns', 'ses', 'bedrock', 'cloudwatch'].map((t) => [c, t]),
  ),
  ['cognito', 'lambda'], ['eventbridge', 'lambda'], ['eventbridge', 'sqs'], ['eventbridge', 'sns'],
  ['sqs', 'lambda'], ['sns', 'sqs'], ['sns', 'lambda'], ['s3', 'lambda'], ['dynamodb', 'lambda'],
]

const LINK_SET = new Set(VALID_LINKS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]))
export const isValidLink = (a, b) => LINK_SET.has(`${a}|${b}`)
