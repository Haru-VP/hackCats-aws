// Misiones del juego.
// requisitos: el diseño debe incluir al menos uno de los servicios de anyOf.
// flujos: debe existir una conexión (en cualquier sentido) entre algún servicio de `a` y alguno de `b`.
// bonus: buenas prácticas opcionales que suben la nota.
export const MISSIONS = [
  {
    id: 'panaderia',
    nivel: 1,
    dificultad: 'Fácil · Tutorial',
    emoji: '🥐',
    titulo: 'La panadería se cae en diciembre',
    cliente: 'Doña Rosa, Panadería La Espiga',
    historia:
      'Doña Rosa tiene una web sencilla con su menú y fotos de los panes. Cada diciembre, cuando todos buscan roscones, la página se vuelve lentísima o se cae. Tiene poco presupuesto y no quiere administrar servidores.',
    presupuesto: 5,
    requisitos: [
      { id: 'hosting', texto: 'Publicar el sitio web', anyOf: ['amplify', 's3'], pista: 'Un sitio estático no necesita un servidor encendido: Amplify Hosting o S3 lo publican.' },
      { id: 'cdn', texto: 'Aguantar picos de visitas', anyOf: ['amplify', 'cloudfront'], pista: 'Una CDN copia tu sitio en servidores cercanos a los visitantes y absorbe los picos.' },
      { id: 'fotos', texto: 'Guardar las fotos de los productos', anyOf: ['s3', 'amplify'], pista: 'Las imágenes se guardan en almacenamiento de objetos como S3.' },
    ],
    flujos: [],
    bonus: [
      { id: 'dominio', texto: 'Dominio propio (panaderialaespiga.com)', anyOf: ['route53'] },
    ],
  },
  {
    id: 'tienda',
    nivel: 2,
    dificultad: 'Intermedio',
    emoji: '👟',
    titulo: 'Pedidos en línea para Paso Firme',
    cliente: 'Andrés, tienda de tenis Paso Firme',
    historia:
      'Andrés recibe pedidos por WhatsApp y los anota en un cuaderno. Quiere una web donde los clientes hagan pedidos, que se guarden solos y que el cliente reciba un correo de confirmación. Las ventas suben mucho en quincena.',
    presupuesto: 15,
    pistas: [
      'Piensa en una compra real. ¿Dónde empieza el pedido y dónde queda registrado mañana?',
      'Publicar la web y procesar la compra son tareas distintas. Una API puede comunicar ambas partes.',
      'El mismo código que procesa la venta debe poder guardar los datos y solicitar el envío del correo.',
    ],
    requisitos: [
      { id: 'web', texto: 'Web donde el cliente hace su pedido', anyOf: ['amplify', 's3'], pista: 'Empieza por el frontend: Amplify Hosting publica la web.' },
      { id: 'api', texto: 'Una API que reciba los pedidos', anyOf: ['apigw'], pista: 'API Gateway es la puerta de entrada HTTP a tu backend.' },
      { id: 'logica', texto: 'Lógica que procese cada pedido', anyOf: ['lambda', 'ec2'], pista: 'Lambda ejecuta tu código solo cuando llega un pedido: ideal para picos de quincena.' },
      { id: 'datos', texto: 'Guardar los pedidos', anyOf: ['dynamodb', 'rds'], pista: 'DynamoDB guarda los pedidos sin administrar servidores.' },
      { id: 'correo', texto: 'Correo de confirmación al cliente', anyOf: ['ses'], pista: 'SES envía correos transaccionales.' },
    ],
    flujos: [
      { id: 'web-api', texto: 'La tienda envía el pedido a la API', a: ['amplify', 's3'], b: ['apigw'] },
      { id: 'api-logica', texto: 'La API entrega el pedido a la lógica', a: ['apigw'], b: ['lambda', 'ec2'] },
      { id: 'logica-datos', texto: 'La lógica guarda el pedido', a: ['lambda', 'ec2'], b: ['dynamodb', 'rds'] },
      { id: 'logica-correo', texto: 'La lógica envía el correo', a: ['lambda', 'ec2'], b: ['ses'] },
    ],
    bonus: [
      { id: 'monitoreo', texto: 'Monitorear errores en los pedidos', anyOf: ['cloudwatch'] },
      { id: 'cuentas', texto: 'Cuentas de cliente para ver su historial', anyOf: ['cognito'] },
    ],
  },
  {
    id: 'clinica',
    nivel: 3,
    dificultad: 'Avanzado',
    emoji: '🦷',
    titulo: 'Citas y recordatorios para Clínica Sonrisas',
    cliente: 'Dra. Camila, Clínica Dental Sonrisas',
    historia:
      'La clínica pierde dinero porque muchos pacientes olvidan sus citas. Quieren que cada paciente inicie sesión para agendar, que el sistema le envíe un recordatorio el día anterior y que los datos de salud estén protegidos.',
    presupuesto: 25,
    pistas: [
      'Separa lo que ocurre al agendar de lo que debe pasar cada mañana.',
      'El recordatorio debe iniciarse aunque ningún paciente abra el portal ese día.',
    ],
    requisitos: [
      { id: 'web', texto: 'Portal web para pacientes', anyOf: ['amplify', 's3'], pista: 'El portal es un frontend: Amplify Hosting.' },
      { id: 'login', texto: 'Inicio de sesión seguro', anyOf: ['cognito'], pista: 'Cognito gestiona registro, login y contraseñas por ti.' },
      { id: 'api', texto: 'API para agendar citas', anyOf: ['apigw'], pista: 'API Gateway + Lambda forman un backend serverless.' },
      { id: 'logica', texto: 'Lógica de agendamiento', anyOf: ['lambda', 'ec2'], pista: 'Lambda procesa cada solicitud de cita.' },
      { id: 'datos', texto: 'Guardar pacientes y citas', anyOf: ['dynamodb', 'rds'], pista: 'Las citas necesitan una base de datos.' },
      { id: 'agenda', texto: 'Revisar las citas de mañana cada día', anyOf: ['eventbridge'], pista: 'EventBridge puede ejecutar una Lambda todos los días a una hora fija.' },
      { id: 'aviso', texto: 'Enviar el recordatorio', anyOf: ['sns', 'ses'], pista: 'SNS envía SMS; SES envía correos.' },
    ],
    flujos: [
      { id: 'web-api', texto: 'El portal envía las solicitudes de cita a la API', a: ['amplify', 's3'], b: ['apigw'] },
      { id: 'login-api', texto: 'La API solo acepta pacientes autenticados', a: ['cognito'], b: ['apigw'] },
      { id: 'api-logica', texto: 'La API llama a la lógica', a: ['apigw'], b: ['lambda', 'ec2'] },
      { id: 'logica-datos', texto: 'La lógica guarda las citas', a: ['lambda', 'ec2'], b: ['dynamodb', 'rds'] },
      { id: 'agenda-logica', texto: 'El programador diario despierta la lógica', a: ['eventbridge'], b: ['lambda', 'ec2'] },
      { id: 'logica-aviso', texto: 'La lógica envía el recordatorio', a: ['lambda', 'ec2'], b: ['sns', 'ses'] },
    ],
    bonus: [
      { id: 'monitoreo', texto: 'Alarmas si fallan los recordatorios', anyOf: ['cloudwatch'] },
      { id: 'firewall', texto: 'Proteger el portal de ataques', anyOf: ['waf'] },
      { id: 'cola', texto: 'Cola para no perder recordatorios en picos', anyOf: ['sqs'] },
    ],
  },
]

export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m]))
