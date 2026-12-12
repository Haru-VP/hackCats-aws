# 🎨 Guía para el frontend 3D

Documento interno del equipo. La versión 2D actual funciona completa y es el respaldo para la demo y el video.

La idea es **cambiar solo la capa visual**. Los datos y la evaluación ya están separados de la interfaz, así que el 3D puede reutilizarlos tal cual.

## Lo que se reutiliza sin tocar
- `src/data/services.js` y `src/data/missions.js`
- `src/lib/evaluate.js` y `src/lib/mentor.js`

## El "contrato": lo único que el 3D tiene que producir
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

## Recomendaciones
- **No borrar la versión 2D** hasta que el 3D esté estable: es el respaldo para la demo y el video.
- Sugerencia de librerías: `three` + `@react-three/fiber` + `@react-three/drei`, que se integran con React.
- **Revisar la licencia** de cualquier modelo 3D, ícono o textura que se use: el reglamento prohíbe infringir derechos de terceros. Anotar las licencias en este README.
- Cuidar el rendimiento (el jurado evalúa "rendimiento y optimización de recursos"): modelos low-poly y pocas luces.
- El video dura máximo **5 minutos**: el 3D tiene que verse bien en una grabación de pantalla.
