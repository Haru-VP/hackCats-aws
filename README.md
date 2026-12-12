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

_Desarrollado con el apoyo de Claude (Anthropic) como asistente de programación._

---

## 📍 Estado actual (12 de diciembre)

Hay una **versión 2D funcional** que sirve como base y como respaldo si el 3D no alcanza para la entrega.

**Ya funciona:**
- Menú con 3 misiones de dificultad creciente (panadería, tienda de tenis, clínica dental).
- Tablero 2D: arrastrar servicios desde la paleta (o hacer clic), mover nodos, conectar (clic en un nodo y luego en otro), borrar conexiones (clic en la flecha) y nodos (tecla Supr).
- Costo mensual estimado en vivo frente al presupuesto del cliente.
- Evaluación local por reglas: nota de 0 a 100, estrellas, requisitos y conexiones cumplidos (con pistas), 6 pilares Well-Architected y consejos.
- Progreso guardado en `localStorage`.
- Punto de conexión listo para el mentor IA: si existe la variable `VITE_API_URL`, el juego llama a `POST {VITE_API_URL}/evaluate`; si falla, sigue con la evaluación local.

**Pendiente:**
- [ ] AWS: Lambda + Bedrock para el mentor IA *(bloqueado: la cuenta de AWS tiene una política que niega todos los servicios; se está resolviendo)*
- [ ] AWS: DynamoDB para progreso y ranking
- [ ] AWS: despliegue en Amplify Hosting (demo en línea)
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

---

## 🗂️ Estructura del proyecto

```
src/
├── data/
│   ├── services.js     # Catálogo de 18 servicios AWS (nombre, categoría, color, costo estimado, descripción)
│   └── missions.js     # Las misiones: historia, presupuesto, requisitos, flujos y bonus
├── lib/
│   ├── evaluate.js     # Evaluador local por reglas (no depende de la interfaz)
│   └── mentor.js       # evaluate(): evaluación local + mentor IA si hay API
├── components/
│   ├── Board.jsx       # Tablero 2D (nodos, conexiones, arrastrar)  ← lo reemplaza el 3D
│   ├── Palette.jsx     # Lista de servicios para arrastrar          ← adaptable al 3D
│   └── ResultPanel.jsx # Ventana de resultados
├── App.jsx             # Menú, pantalla de juego y progreso
└── index.css           # Estilos (tema oscuro)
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

// Para evaluar:
import { evaluate } from './lib/mentor.js'
const resultado = await evaluate(mission, nodes, edges)
// resultado: { score, estrellas, aprobado, costo, presupuesto,
//              requisitos[], flujos[], bonus[], pilares[], consejos[], mentor? }
```

`ResultPanel.jsx` ya sabe mostrar ese `resultado`.

### Recomendaciones
- **No borrar la versión 2D** hasta que el 3D esté estable: es el respaldo para la demo y el video.
- Sugerencia de librerías: `three` + `@react-three/fiber` + `@react-three/drei`, que se integran con React.
- **Revisar la licencia** de cualquier modelo 3D, ícono o textura que se use: el reglamento prohíbe infringir derechos de terceros. Anotar las licencias en este README.
- Cuidar el rendimiento (el jurado evalúa "rendimiento y optimización de recursos"): modelos low-poly y pocas luces.
- El video dura máximo **5 minutos**: el 3D tiene que verse bien en una grabación de pantalla.

---

## Recursos visuales

- La ilustración de inicio en `public/barrio.webp` se generó para el juego con OpenAI ImageGen.

- Las tres escenas de `public/misiones.webp` se generaron para el juego con OpenAI ImageGen.
- La tipografía Nunito se sirve localmente con `@fontsource-variable/nunito` bajo la licencia SIL Open Font License 1.1.
- Los títulos y botones usan Baloo 2 de `@fontsource-variable/baloo-2` bajo la licencia SIL Open Font License 1.1.

## ☁️ Arquitectura AWS (planeada)

| Servicio | Para qué |
|---|---|
| **AWS Amplify Hosting** | Publicar la web (demo en línea) |
| **Amazon API Gateway** | API HTTP del juego (`/evaluate`, `/ranking`, `/missions`) |
| **AWS Lambda** (Node.js) | Lógica del backend |
| **Amazon Bedrock** | Mentor IA: evalúa diseños y genera misiones nuevas |
| **Amazon DynamoDB** | Progreso de jugadores y ranking |
| **Amazon S3** | Recursos del juego y diseños compartidos |
| **Amazon CloudWatch** | Logs, métricas y alarmas |

El diagrama de arquitectura se agregará aquí.
