# 🏗️ Arquitecto en Apuros

![El barrio de Arquitecto en Apuros](public/barrio.webp)

**Aprende a diseñar en AWS resolviendo encargos de un barrio en 3D.** Camina hasta el negocio, escucha al cliente y arma una solución que pueda pagar. Al probarla, verás por dónde viajan los datos y en qué punto se detienen.

Proyecto para el **Hackathon AWS desde Cero** de Código Facilito y AWS.

Esta rama, `design/interfaz-3d`, contiene la experiencia jugable de **Saidres**. La [rama principal](https://github.com/Haru-VP/hackCats-aws/tree/main) documenta el backend y el despliegue de **Haru-VP**. Puedes jugar las tres misiones de esta rama sin una cuenta de AWS.

## 🎮 Primera partida

1. Pulsa **Jugar**. Muévete con **WASD**, las flechas o tocando el suelo. Acércate al sobre y pulsa **E** o el botón en pantalla.
2. Habla con Doña Rosa y acepta el encargo. Tu personaje abre el portátil y aparece el tablero.
3. Añade servicios con un clic o arrastrándolos. Para conectar dos tarjetas, pulsa la primera y luego la segunda. Vigila el costo mensual mientras construyes.
4. Pulsa **Probar web**. Si el recorrido se corta, revisa la tarjeta marcada o pide una pista a **Miso**. Si funciona, puedes intentar un reto extra.
5. Pulsa **Evaluar diseño** para consultar la puntuación, las estrellas y los seis pilares de AWS Well-Architected. Al aprobar, vuelve con el cliente para ver su reacción y los cambios en el negocio.

## 🏘️ Misiones y retos

| Negocio | Dificultad | Encargo | Presupuesto mensual | Reto opcional |
|---|---|---|---:|---|
| Panadería La Espiga | Tutorial | Publicar el menú y sus fotos durante los picos de diciembre | 5 USD | Conectar un dominio para la campaña de 1.000 visitas |
| Tienda Paso Firme | Intermedio | Registrar pedidos y confirmar la compra por correo | 15 USD | Detectar errores en Black Friday |
| Clínica Dental Sonrisas | Avanzado | Reservar citas con acceso autenticado y enviar recordatorios | 25 USD | Usar una cola para atender 200 avisos en una mañana |

Cada misión también ofrece un **recorte de presupuesto**. El jugador debe mantener el servicio funcionando con menos dinero. Los costos son estimaciones didácticas y el tráfico se simula localmente mediante reglas. Las pruebas del tablero no generan tráfico en AWS.

## 🎨 Aportes de Saidres al diseño y al juego

- **Dirección visual y sonido.** [Paleta de colores](design/paleta.html), tipografías, pantalla de carga, diálogos centrados, efectos de sonido y controles adaptados a pantallas táctiles.
- **Barrio en Three.js.** Personaje controlable, clientes animados, encuentros en los tres negocios, celebraciones y visitas después de completar una misión. Miso sigue al personaje y celebra las entregas.
- **Tablero interactivo.** Tarjetas de servicios, guía paso a paso en la panadería, pistas opcionales en los siguientes niveles y paquetes animados sobre las conexiones del jugador.
- **Aprendizaje.** Paso Firme compara respuestas antes y después de diseñar, propone un caso distinto y ofrece un repaso posterior. El informe incluye los intentos, las pruebas y las pistas utilizadas.
- **Continuidad.** El navegador guarda el progreso y los tableros por misión en `localStorage`. **Continuar** recupera el último diseño pendiente con sus conexiones y el reto activo.

## 🚀 Ejecutar la rama 3D

Usa Node.js 20.19 o superior de la serie 20, o Node.js 22.12 en adelante.

```bash
git clone --branch design/interfaz-3d https://github.com/Haru-VP/hackCats-aws.git
cd hackCats-aws
npm ci
npm run dev
```

Abre la dirección local que indique Vite. Para verificar el proyecto, ejecuta lo siguiente.

```bash
node --test
npm run lint
npm run build
```

## ☁️ Integración con AWS

En esta rama, el evaluador local calcula la puntuación y comprueba los requisitos, el presupuesto y las conexiones. Miso ofrece pistas locales. Para activar la consulta al mentor de Amazon Bedrock, configura `VITE_API_URL` en `.env.local` con la URL base de la API y reinicia Vite.

El cliente usa `POST /evaluate` y lee el campo `mentor` de la respuesta. Si falla la solicitud, se mantienen la evaluación y las pistas locales. La integración de esta interfaz con el backend actualizado de `main` sigue pendiente de validación conjunta.

## 🗂️ Dónde trabajar

| Área | Archivos |
|---|---|
| Inicio, misiones y progreso | [StartScreen.jsx](src/components/StartScreen.jsx) · [App.jsx](src/App.jsx) |
| Personajes y escenarios | [Village.jsx](src/components/Village.jsx) · [villageScene.js](src/components/villageScene.js) |
| Tablero y catálogo | [Board.jsx](src/components/Board.jsx) · [Palette.jsx](src/components/Palette.jsx) · [services.js](src/data/services.js) |
| Encargos y simulaciones | [missions.js](src/data/missions.js) · [traffic.js](src/lib/traffic.js) · [order.js](src/lib/order.js) · [clinic.js](src/lib/clinic.js) |
| Evaluación y aprendizaje | [evaluate.js](src/lib/evaluate.js) · [mentor.js](src/lib/mentor.js) · [KnowledgeCheck.jsx](src/components/KnowledgeCheck.jsx) |
| Guardado y pruebas | [drafts.js](src/lib/drafts.js) · [Pruebas automáticas](test/) |

## Recursos visuales

- La ilustración de inicio en `public/barrio.webp` se generó para el juego con OpenAI ImageGen.

- Las tres escenas de `public/misiones.webp` se generaron para el juego con OpenAI ImageGen.
- La tipografía Nunito se sirve localmente con `@fontsource-variable/nunito` bajo la licencia SIL Open Font License 1.1.
- Los títulos y botones usan Baloo 2 de `@fontsource-variable/baloo-2` bajo la licencia SIL Open Font License 1.1.

_Desarrollado con el apoyo de Claude (Anthropic) y Codex (OpenAI) como asistentes de programación._
