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
- [ ] Frontend: versión 3D
- [ ] Generación de misiones nuevas con IA
- [ ] Diagrama de arquitectura, README final y video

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
├── src/handler.js      # Lambda: /evaluate, /ranking, /health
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
        DDB[("Amazon DynamoDB<br/>ranking por misión")]
        CW["Amazon CloudWatch<br/>logs · métricas · alarma"]
        CFN["AWS CloudFormation<br/>infraestructura como código"]
        S3[("Amazon S3<br/>artefactos de despliegue")]
    end

    subgraph TEAM["🤝 Cuenta AWS del equipo"]
        ROLE["IAM Role<br/>solo bedrock:InvokeModel"]
        BR["Amazon Bedrock<br/>Amazon Nova Lite"]
    end

    U -- "1 · carga el juego" --> AMP
    U -- "2 · POST /evaluate<br/>GET /ranking" --> APIGW
    APIGW -- "3 · invoca" --> L
    L -- "4 · guarda el mejor puntaje" --> DDB
    L -- "5 · sts:AssumeRole" --> ROLE
    L -- "6 · Converse: mentor IA" --> BR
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
| **Amazon API Gateway** (HTTP API) | API del juego: `POST /evaluate`, `GET /ranking`, `GET /health` | ✅ |
| **AWS Lambda** (Node.js 22, arm64) | Evalúa el diseño en el servidor (el ranking no se puede falsear desde el navegador) y llama al mentor | ✅ |
| **Amazon DynamoDB** (on-demand) | Ranking por misión; guarda solo el mejor puntaje de cada jugador | ✅ |
| **Amazon CloudWatch** | Logs con 14 días de retención, métrica por evaluación y alarma de errores | ✅ |
| **AWS CloudFormation** | Toda la infraestructura como código (`backend/template.yaml`) | ✅ |
| **Amazon S3** | Artefactos de despliegue | ✅ |
| **AWS IAM** | Rol de mínimo privilegio para la Lambda | ✅ |
| **Amazon Bedrock** (Amazon Nova Lite) | Mentor IA: retroalimentación personalizada en español | ✅ |
| **AWS STS** | La Lambda asume un rol entre cuentas para usar Bedrock (ver nota) | ✅ |

**Cómo evita el mentor IA "inventar" problemas:** el evaluador por reglas decide la nota y el único tema del que hablará el mentor (lo que falta, una mejora opcional o una felicitación); Bedrock solo lo redacta de forma cercana. Si Bedrock no responde, la Lambda contesta con un mentor por reglas y el juego sigue funcionando.

**Nota sobre la cuenta:** Bedrock aún no está habilitado en la cuenta principal (plan gratuito, caso de soporte abierto). Mientras tanto, la Lambda asume con STS un rol de mínimo privilegio en la cuenta del otro integrante, que solo permite `bedrock:InvokeModel` sobre Nova Lite. Se configura con el parámetro `BedrockRoleArn` de la plantilla (`BEDROCK_ROLE_ARN=... node backend/deploy.mjs`).
