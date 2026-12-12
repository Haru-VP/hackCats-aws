# 🏗️ Arquitecto en Apuros

Juego web, en español y gratuito, para aprender a diseñar soluciones en AWS. Cada nivel es el encargo de un negocio con un problema real (una panadería que se cae en diciembre, una tienda que anota pedidos en un cuaderno, una clínica que pierde citas). El jugador arma la arquitectura conectando servicios de AWS y un **mentor con IA (Amazon Bedrock)** evalúa el diseño: nota, costo mensual estimado, pilares Well-Architected y consejos.

Proyecto para el **Hackathon AWS desde Cero** (Código Facilito + AWS).
**Entrega: 14 de diciembre de 2026, 23:59 (UTC-6).**

---

## 👥 Equipo y responsabilidades

| Integrante | Rol | Se encarga de |
|---|---|---|
| _[nombre]_ | **AWS / backend** | Lambda, Bedrock (mentor IA), API Gateway, DynamoDB (progreso y ranking), S3, CloudWatch, despliegue en Amplify, diagrama de arquitectura |
| _[nombre]_ | **Diseño y frontend 3D** | Pasar el tablero y las pantallas a 3D, experiencia visual y de juego |
| Ambos | | Misiones nuevas, README final, video de 5 minutos |


---

## 📍 Estado actual (12 de diciembre)

Hay una **versión 2D funcional** que sirve como base y como respaldo si el 3D no alcanza para la entrega.

**Ya funciona:**
- Menú con 3 misiones de dificultad creciente (panadería, tienda de tenis, clínica dental).
- Tablero 2D: arrastrar servicios desde la paleta (o hacer clic), mover nodos, conectar (clic en un nodo y luego en otro), borrar conexiones (clic en la flecha) y nodos (tecla Supr).
- Costo mensual estimado en vivo frente al presupuesto del cliente.
- Evaluación local por reglas: nota de 0 a 100, estrellas, requisitos y conexiones cumplidos (con pistas), 6 pilares Well-Architected y consejos.
- Progreso guardado en `localStorage`.
- **Backend en AWS desplegado:** API Gateway + Lambda evalúan el diseño en el servidor, el mentor responde y los puntajes se guardan en un ranking en DynamoDB. Logs y alarma en CloudWatch.
- **Demo en línea (Amplify Hosting):** https://main.dufi3waung5se.amplifyapp.com
- Si la API falla, el juego sigue funcionando con la evaluación local.

**Pendiente:**
- [x] AWS: API Gateway + Lambda + DynamoDB (ranking) + CloudWatch
- [x] AWS: despliegue en Amplify Hosting
- [x] AWS: mentor IA con Amazon Bedrock (Nova Lite), con respaldo por reglas
- [x] Generación de misiones nuevas con IA (validadas como resolubles)
- [x] Diagramas de arquitectura
- [ ] Frontend: versión 3D
- [ ] README final para el jurado y video

---

## 🚀 Cómo correrlo

Requisitos: Node 20 o superior.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # compila a dist/
npm run lint
```

Para que el juego local use la API real, crea un archivo `.env.local` en la raíz con:
```
VITE_API_URL=https://0l5k8yu2m2.execute-api.us-east-2.amazonaws.com
```
(Sin ese archivo, el juego funciona igual, solo con evaluación local.)

### Desplegar (solo quien tiene acceso a la cuenta AWS)
Requiere AWS CLI con un perfil `hackathon` (credenciales MFA temporales).
```bash
node backend/deploy.mjs            # backend: CloudFormation (API, Lambda, DynamoDB, CloudWatch)
node scripts/deploy-frontend.mjs   # frontend: compila y publica en Amplify Hosting
```

---

## 🗂️ Estructura del proyecto

```
src/
├── data/
│   ├── services.js     # Catálogo de 18 servicios AWS (nombre, categoría, color, costo estimado, descripción)
│   └── missions.js     # Las misiones: historia, presupuesto, requisitos, flujos y bonus
├── lib/
│   ├── evaluate.js     # Evaluador local por reglas (no depende de la interfaz)
│   └── mentor.js       # evaluate() y getRanking(): llaman a la API, con respaldo local
├── components/
│   ├── Board.jsx       # Tablero 2D (nodos, conexiones, arrastrar)  ← lo reemplaza el 3D
│   ├── Palette.jsx     # Lista de servicios para arrastrar          ← adaptable al 3D
│   └── ResultPanel.jsx # Ventana de resultados
├── App.jsx             # Menú, pantalla de juego y progreso
└── index.css           # Estilos (tema oscuro)
backend/
├── template.yaml       # Infraestructura como código (CloudFormation)
├── src/
│   ├── handler.js      # Lambda: rutas /evaluate, /ranking, /missions, /health + mentor IA
│   ├── generate.js     # Generación y validación de misiones con IA
│   ├── missions-store.js # Misiones IA en DynamoDB y límite por hora
│   └── clients.js      # Clientes AWS (DynamoDB, Bedrock vía STS)
└── deploy.mjs          # Despliegue del backend
scripts/
└── deploy-frontend.mjs # Publicación en Amplify Hosting
```

---

## 🎨 Guía para el frontend 3D

La idea es **cambiar solo la capa visual**. Los datos y la evaluación ya están separados de la interfaz, así que el 3D puede reutilizarlos tal cual.

### Lo que se reutiliza sin tocar
- `src/data/services.js` y `src/data/missions.js`
- `src/lib/evaluate.js` y `src/lib/mentor.js`

### El "contrato": lo único que el 3D tiene que producir
El tablero, sea 2D o 3D, maneja dos listas. Mientras el 3D las mantenga con esta forma, la evaluación y el mentor IA funcionan sin cambios:

```js
// Servicios colocados en la escena
nodes = [
  { uid: 'n1', serviceId: 'lambda', x: 120, y: 80 },   // serviceId = id de services.js
  { uid: 'n2', serviceId: 'dynamodb', x: 300, y: 80 }, // x, y (y z si quieres) son solo visuales
]

// Conexiones entre servicios (por uid)
edges = [
  { from: 'n1', to: 'n2' },
]

// Para evaluar (player es opcional: si viene, el puntaje entra al ranking):
import { evaluate, getRanking } from './lib/mentor.js'
const resultado = await evaluate(mission, nodes, edges, player)
// resultado: { score, estrellas, aprobado, costo, presupuesto,
//              requisitos[], flujos[], bonus[], pilares[], consejos[],
//              mentor?, fuente: 'ia' | 'reglas' | 'local' }

// Ranking de una misión (top 10):
const top = await getRanking(mission.id)  // [{ player, score, estrellas, costo }]

// Misiones creadas por IA (mismo formato que las de missions.js, con generada: true):
import { generateMission, listAiMissions } from './lib/mentor.js'
const nueva = await generateMission(2)      // nivel 1, 2 o 3; tarda ~3-6 s; lanza Error con mensaje para el jugador
const recientes = await listAiMissions()    // últimas 12

// Conexiones válidas en AWS (útil para resaltar en 3D a qué se puede conectar un servicio):
import { isValidLink } from './data/services.js'
isValidLink('lambda', 'dynamodb') // true
```

`ResultPanel.jsx` ya sabe mostrar ese `resultado`.

### Recomendaciones
- **No borrar la versión 2D** hasta que el 3D esté estable: es el respaldo para la demo y el video.
- Sugerencia de librerías: `three` + `@react-three/fiber` + `@react-three/drei`, que se integran con React.
- **Revisar la licencia** de cualquier modelo 3D, ícono o textura que se use: el reglamento prohíbe infringir derechos de terceros. Anotar las licencias en este README.
- Cuidar el rendimiento (el jurado evalúa "rendimiento y optimización de recursos"): modelos low-poly y pocas luces.
- El video dura máximo **5 minutos**: el 3D tiene que verse bien en una grabación de pantalla.

---

## ☁️ Arquitectura AWS (región us-east-2)

```mermaid
flowchart LR
    U(["👤 Jugador<br/>navegador"])

    subgraph MAIN["☁️ Cuenta AWS principal · us-east-2"]
        direction LR
        AMP["AWS Amplify Hosting<br/>web React + CDN + HTTPS"]
        APIGW["Amazon API Gateway<br/>HTTP API"]
        L["AWS Lambda<br/>Node.js 22 · arm64"]
        DDB[("Amazon DynamoDB<br/>ranking · misiones IA")]
        CW["Amazon CloudWatch<br/>logs · métricas · alarma"]
        CFN["AWS CloudFormation<br/>infraestructura como código"]
        S3[("Amazon S3<br/>artefactos de despliegue")]
    end

    subgraph TEAM["🤝 Cuenta AWS del equipo"]
        ROLE["IAM Role<br/>solo bedrock:InvokeModel"]
        BR["Amazon Bedrock<br/>Amazon Nova Lite"]
    end

    U -- "1 · carga el juego" --> AMP
    U -- "2 · evaluar, ranking,<br/>crear misión" --> APIGW
    APIGW -- "3 · invoca" --> L
    L -- "4 · puntajes y misiones" --> DDB
    L -- "5 · sts:AssumeRole" --> ROLE
    L -- "6 · Converse: mentor<br/>y misiones nuevas" --> BR
    L -. "logs y métricas" .-> CW
    CFN -. "despliega" .-> APIGW
    CFN -. "despliega" .-> L
    CFN -. "despliega" .-> DDB
    S3 -. "código de la Lambda" .-> L
```

**Qué pasa cuando el jugador presiona "Evaluar diseño":**

```mermaid
sequenceDiagram
    autonumber
    actor J as Jugador
    participant W as Web (Amplify)
    participant A as API Gateway
    participant L as Lambda
    participant B as Bedrock (Nova Lite)
    participant D as DynamoDB

    J->>W: Arma su arquitectura y presiona "Evaluar"
    W->>A: POST /evaluate {misión, servicios, conexiones, jugador}
    A->>L: Invoca la función
    L->>L: Valida la entrada y calcula la nota con las reglas<br/>(requisitos, conexiones, costo, pilares)
    L->>L: Elige el tema del mentor (corregir / mejora / felicitar)
    L->>B: Converse: "redacta este consejo en 3 frases"
    alt Bedrock responde
        B-->>L: Retroalimentación en español
    else Bedrock falla o tarda más de 8 s
        L->>L: Mentor por reglas (respaldo)
    end
    L->>D: Guarda el puntaje si es el mejor del jugador
    L-->>W: Nota, estrellas, costo, pilares y mentor
    W-->>J: Muestra el resultado y el ranking
```

Versiones en imagen (para presentaciones y el video): [`docs/arquitectura.png`](docs/arquitectura.png) · [`docs/flujo-evaluacion.png`](docs/flujo-evaluacion.png)

| Servicio | Para qué | Estado |
|---|---|---|
| **AWS Amplify Hosting** | Publicar la web (demo en línea) | ✅ |
| **Amazon API Gateway** (HTTP API) | API del juego: `POST /evaluate`, `GET /ranking`, `POST /missions/generate`, `GET /missions`, `GET /health` | ✅ |
| **AWS Lambda** (Node.js 22, arm64) | Evalúa el diseño en el servidor (el ranking no se puede falsear desde el navegador) y llama al mentor | ✅ |
| **Amazon DynamoDB** (on-demand) | Ranking por misión (solo el mejor puntaje de cada jugador), misiones generadas por IA y límite de generaciones por hora (con TTL) | ✅ |
| **Amazon CloudWatch** | Logs estructurados (14 días), dashboard de métricas en vivo y alarma de errores | ✅ |
| **AWS CloudFormation** | Toda la infraestructura como código (`backend/template.yaml`) | ✅ |
| **Amazon S3** | Artefactos de despliegue | ✅ |
| **AWS IAM** | Rol de mínimo privilegio para la Lambda | ✅ |
| **Amazon Bedrock** (Amazon Nova Lite) | Mentor IA en español y generación de misiones nuevas | ✅ |
| **AWS STS** | La Lambda asume un rol entre cuentas para usar Bedrock (ver nota) | ✅ |

**Misiones creadas por IA, siempre resolubles y correctas:**
1. El servidor elige el negocio (de una lista de 30) y el nivel; el jugador no escribe texto libre, así no hay prompts maliciosos ni contenido inapropiado.
2. Bedrock propone la misión **y una solución de referencia**, usando solo servicios del catálogo.
3. El código limpia la propuesta: solo acepta servicios intercambiables entre sí en cada requisito y solo **conexiones que existen en AWS** (`VALID_LINKS`; por ejemplo, descarta "SNS ↔ DynamoDB").
4. La solución de referencia se evalúa con el **mismo evaluador del juego**: si no aprueba, la misión se descarta y se intenta de nuevo. El presupuesto se ajusta para que sea alcanzable.
5. La misión se guarda en DynamoDB (con ranking propio) y la solución nunca se envía al navegador.
6. Un contador por hora en DynamoDB (30 generaciones) protege el costo de Bedrock.

**Cómo evita el mentor IA "inventar" problemas:** el evaluador por reglas decide la nota y el único tema del que hablará el mentor (lo que falta, una mejora opcional o una felicitación); Bedrock solo lo redacta de forma cercana. Si Bedrock no responde, la Lambda contesta con un mentor por reglas y el juego sigue funcionando.

**Nota sobre la cuenta:** Bedrock aún no está habilitado en la cuenta principal (plan gratuito, caso de soporte abierto). Mientras tanto, la Lambda asume con STS un rol de mínimo privilegio en la cuenta del otro integrante, que solo permite `bedrock:InvokeModel` sobre Nova Lite. Se configura con el parámetro `BedrockRoleArn` de la plantilla (`BEDROCK_ROLE_ARN=... node backend/deploy.mjs`).

---

## 📊 Métricas reales (medidas el 12 de diciembre de 2026)

Medidas con tráfico de prueba contra la API desplegada: 40 evaluaciones (30 secuenciales y 10 simultáneas) sobre las 3 misiones, con diseños buenos, parciales y malos, más 3 misiones generadas. Los tokens y tiempos internos salen de los logs estructurados de la Lambda (CloudWatch Logs Insights); la latencia total se midió desde fuera de AWS, en una conexión doméstica.

**Rendimiento**

| Métrica | Valor |
|---|---|
| Evaluación con mentor IA: respuesta completa al jugador | **p50 1,0 s** · p95 1,9 s |
| Evaluación: tiempo dentro de la Lambda | p50 0,94 s · p95 1,74 s (de ellos, ~0,89 s son Bedrock) |
| 10 evaluaciones simultáneas | p50 2,6 s: incluye arranques en frío de instancias nuevas (~0,37 s de inicio + credenciales STS) |
| Generar una misión nueva con IA | **2,4 – 3,1 s**, validación incluida; las 3 de prueba salieron válidas al primer intento |
| Respuestas del mentor que vinieron de la IA | 40 de 40 (el respaldo por reglas no fue necesario) |
| Errores | 0 |
| Memoria máxima de la Lambda | 115 MB de 256 MB asignados |

**Costo por uso** (precios de lista en us-east-2, sin contar el nivel gratuito)

| Operación | Tokens promedio (entrada / salida) | Costo aprox. |
|---|---|---|
| 1 evaluación con mentor IA | 479 / 83 | **≈ 0,000055 USD**: unos **5,5 centavos por 1.000 evaluaciones** |
| 1 misión nueva generada por IA | 1.267 / 566 | ≈ 0,00022 USD: unos **22 centavos por 1.000 misiones** |
| Juego sin jugadores | | **≈ 0 USD**: todo es serverless y on-demand (no hay servidores encendidos 24/7) |

Desglose de una evaluación: Bedrock Nova Lite (0,06 USD/M tokens de entrada, 0,24 USD/M de salida) ≈ 0,0000486 · Lambda arm64 256 MB, ~1 s ≈ 0,0000035 · API Gateway HTTP, DynamoDB on-demand y logs ≈ 0,0000024. El 88 % del costo es la IA, y por eso la nota y el tema del mentor se calculan con reglas y Bedrock solo redacta 3 frases.

Comparación: una sola instancia EC2 `t4g.small` encendida todo el mes (~12 USD de precio de lista) cuesta lo mismo que **~220.000 evaluaciones con IA** en este backend, que además escala solo con la demanda.

**Dashboard en vivo:** CloudWatch → Dashboards → `arquitecto-en-apuros` (peticiones, errores, duración p50/p95, tokens y misiones generadas por nivel). Se crea con la plantilla de CloudFormation.
