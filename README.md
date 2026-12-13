# 🏗️ Arquitecto en Apuros

![El barrio de Arquitecto en Apuros](public/barrio.webp)

**Aprende a diseñar en AWS resolviendo los problemas de negocios reales en un barrio en 3D, con un mentor de IA que te explica en español qué hiciste bien y qué mejorar.**

🎮 **Juega aquí:** https://main.dufi3waung5se.amplifyapp.com  ·  🎥 **Video:** _[enlace al video]_  ·  🏗️ [Arquitectura](#arquitectura)  ·  📊 [Métricas](#metricas)

Proyecto para el **Hackathon AWS desde Cero** (Código Facilito + AWS).

---

## 🎯 El problema

Aprender a diseñar en la nube tiene tres barreras para quien empieza en Latinoamérica:

- **La teoría no alcanza.** Se puede memorizar qué hace Lambda o DynamoDB y, aun así, no saber cuál elegir cuando un negocio tiene un problema concreto.
- **Practicar en una cuenta real da miedo.** Requiere tarjeta, verificación y el riesgo de dejar algo encendido que genere cobros. Lo vivimos en este mismo hackathon: una cuenta nueva puede tener servicios bloqueados durante días.
- **Gran parte del material está en inglés** y casi nunca habla de costos, aunque elegir mal un servicio es lo que más le cuesta a un negocio pequeño.

## 💡 La solución

Un juego web, **gratis, en español y sin necesidad de cuenta de AWS**, donde cada nivel es el encargo de un negocio:

> 🥐 *"Doña Rosa tiene una web con su menú. Cada diciembre se cae por las visitas. Tiene poco presupuesto y no quiere administrar servidores."*

**Cómo se juega:**
1. **Recorre el barrio y escucha al cliente:** camina hasta el negocio, conoce su problema y cuánto puede pagar al mes.
2. **Diseña:** añade servicios de AWS al tablero y conéctalos. El costo mensual estimado se actualiza en vivo y puedes **probar el recorrido** de los datos para ver dónde se corta.
3. **Evalúa:** el servidor calcula una nota de 0 a 100, los 6 pilares *Well-Architected* y el costo frente al presupuesto.
4. **Aprende del mentor:** Amazon Bedrock te explica en 3 frases, en lenguaje de negocio, lo más importante a corregir o mejorar.
5. **Compite y sigue:** tu mejor puntaje entra al ranking de la misión, y la IA puede crearte **misiones nuevas e infinitas** de 3 niveles de dificultad.

### 🎮 Primera partida

1. Pulsa **Jugar**. Muévete con **WASD**, las flechas o tocando el suelo. Acércate al sobre y pulsa **E** o el botón en pantalla.
2. Habla con Doña Rosa y acepta el encargo. Tu personaje abre el portátil y aparece el tablero.
3. Añade servicios con un clic o arrastrándolos. Para conectar dos tarjetas, pulsa la primera y luego la segunda. Vigila el costo mensual mientras construyes.
4. Pulsa **Probar web**. Si el recorrido se corta, revisa la tarjeta marcada o pide una pista a **Miso**, el gato que te acompaña. Si funciona, puedes intentar un reto extra.
5. Pulsa **Evaluar diseño** para ver la nota, las estrellas, los seis pilares Well-Architected y el consejo del mentor IA. Al aprobar, vuelve con el cliente para ver su reacción y los cambios en el negocio.

### 🏘️ Misiones y retos

| Negocio | Dificultad | Encargo | Presupuesto mensual | Reto opcional |
|---|---|---|---:|---|
| Panadería La Espiga | Tutorial | Publicar el menú y sus fotos durante los picos de diciembre | 5 USD | Conectar un dominio para la campaña de 1.000 visitas |
| Tienda Paso Firme | Intermedio | Registrar pedidos y confirmar la compra por correo | 15 USD | Detectar errores en Black Friday |
| Clínica Dental Sonrisas | Avanzado | Reservar citas con acceso autenticado y enviar recordatorios | 25 USD | Usar una cola para atender 200 avisos en una mañana |
| ✨ Misiones creadas por IA | Niveles 1 a 3 | Un negocio latinoamericano nuevo cada vez, inventado por Amazon Bedrock | Ajustado a la solución | Ranking propio |

Cada misión de la historia también ofrece un **recorte de presupuesto**: mantener el servicio funcionando con menos dinero. Los costos son estimaciones didácticas y las pruebas de recorrido se simulan en el navegador, sin generar tráfico en AWS. En la Tienda Paso Firme, el juego mide lo aprendido con preguntas antes y después de diseñar, y ofrece un repaso al día siguiente.

**Objetivos del proyecto:** que una persona sin experiencia entienda *por qué* se elige cada servicio, que piense en costos desde el primer día y que practique sin miedo, sin tarjeta y en su idioma.

## ✨ Qué lo hace diferente

| | Cómo lo resolvimos |
|---|---|
| **IA que no inventa** | La nota y el tema del mentor los decide un evaluador por reglas; Bedrock solo los redacta. El mentor nunca contradice la nota ni recomienda algo que no aplica. |
| **Contenido infinito y correcto** | La IA crea misiones nuevas **y debe demostrar que tienen solución**: su solución de referencia pasa por el mismo evaluador del juego. Solo puede usar conexiones que existen en AWS. |
| **Pensar en costos** | Cada servicio tiene un costo estimado; pasarse del presupuesto del cliente baja la nota y el mentor lo explica. |
| **Ranking justo** | La nota se calcula en el servidor (Lambda), no en el navegador, así que no se puede falsear. |
| **Aprender haciendo, no leyendo** | Un barrio en 3D con clientes que reaccionan, pruebas de recorrido que muestran por dónde viajan los datos, pistas graduales y medición de lo aprendido antes y después. |
| **Barato y escalable** | 100 % serverless: **≈ 0 USD sin jugadores**, ~5,5 centavos de dólar por cada 1.000 evaluaciones con IA y escala solo con la demanda. |
| **Seguro por diseño** | Infraestructura como código, permisos mínimos, el jugador no escribe prompts libres, límite de generaciones por hora y respaldo por reglas si la IA falla. |

---

<a id="arquitectura"></a>

## ☁️ Cómo usamos AWS

Todo corre en la región **us-east-2** y se despliega con un solo comando desde [`backend/template.yaml`](backend/template.yaml) (CloudFormation).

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

<a id="metricas"></a>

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

---

## 🚀 Cómo probarlo y correrlo

**La forma más fácil:** abre la [demo en línea](https://main.dufi3waung5se.amplifyapp.com), pulsa **Jugar** y ayuda a la panadería. Luego, desde **Misiones**, escribe tu nombre para el ranking y crea una misión nueva con IA.

### En tu computadora

Requisitos: Node.js 20.19+ (serie 20) o 22.12+.

```bash
npm ci
npm run dev      # http://localhost:5173
npm run build    # compila a dist/
npm run lint
node --test test/evaluate.test.js test/traffic.test.js
```

Para que el juego local use la API real, crea un archivo `.env.local` en la raíz con:
```
VITE_API_URL=https://0l5k8yu2m2.execute-api.us-east-2.amazonaws.com
```
(Sin ese archivo, el juego funciona igual, con evaluación y pistas locales.)

### Desplegar (solo quien tiene acceso a la cuenta AWS)
Requiere AWS CLI con un perfil `hackathon` (credenciales MFA temporales).
```bash
node backend/deploy.mjs            # backend: CloudFormation (API, Lambda, DynamoDB, CloudWatch)
node scripts/deploy-frontend.mjs   # frontend: compila y publica en Amplify Hosting
```

---

## 🗂️ Estructura del proyecto

| Área | Archivos |
|---|---|
| Inicio, misiones y progreso | [App.jsx](src/App.jsx) · [StartScreen.jsx](src/components/StartScreen.jsx) |
| Barrio 3D (Three.js) | [Village.jsx](src/components/Village.jsx) · [villageScene.js](src/components/villageScene.js) |
| Tablero y catálogo | [Board.jsx](src/components/Board.jsx) · [Palette.jsx](src/components/Palette.jsx) · [services.js](src/data/services.js) |
| Encargos y simulaciones | [missions.js](src/data/missions.js) · [traffic.js](src/lib/traffic.js) · [order.js](src/lib/order.js) · [clinic.js](src/lib/clinic.js) |
| Evaluación, mentor y aprendizaje | [evaluate.js](src/lib/evaluate.js) · [mentor.js](src/lib/mentor.js) · [Mentor.jsx](src/components/Mentor.jsx) · [ResultPanel.jsx](src/components/ResultPanel.jsx) · [KnowledgeCheck.jsx](src/components/KnowledgeCheck.jsx) |
| Guardado, sonido y pruebas | [drafts.js](src/lib/drafts.js) · [sound.js](src/lib/sound.js) · [test/](test/) |
| Backend (Lambda) | [handler.js](backend/src/handler.js) · [generate.js](backend/src/generate.js) · [missions-store.js](backend/src/missions-store.js) · [clients.js](backend/src/clients.js) |
| Infraestructura y despliegue | [template.yaml](backend/template.yaml) · [deploy.mjs](backend/deploy.mjs) · [deploy-frontend.mjs](scripts/deploy-frontend.mjs) |
| Diagramas y guías | [docs/](docs/) · [Paleta de colores](design/paleta.html) |

La Lambda reutiliza el mismo evaluador del juego (`src/lib/evaluate.js` y `src/data/`), así la nota del servidor y la del navegador nunca se contradicen.

---

## 👥 Equipo

| Integrante | Rol |
|---|---|
| **Haru-VP** | AWS y backend: arquitectura serverless, Bedrock, misiones con IA, despliegue y métricas |
| **Saidres** | Diseño y frontend: barrio 3D, tablero, simulaciones, aprendizaje y sonido |

**Aportes de Saidres al diseño y al juego**

- **Dirección visual y sonido.** [Paleta de colores](design/paleta.html), tipografías, pantalla de carga, diálogos centrados, efectos de sonido y controles adaptados a pantallas táctiles.
- **Barrio en Three.js.** Personaje controlable, clientes animados, encuentros en los tres negocios, celebraciones y visitas después de completar una misión. Miso sigue al personaje y celebra las entregas.
- **Tablero interactivo.** Tarjetas de servicios, guía paso a paso en la panadería, pistas opcionales en los siguientes niveles y paquetes animados sobre las conexiones del jugador.
- **Aprendizaje.** Paso Firme compara respuestas antes y después de diseñar, propone un caso distinto y ofrece un repaso posterior. El informe incluye los intentos, las pruebas y las pistas utilizadas.
- **Continuidad.** El navegador guarda el progreso y los tableros por misión en `localStorage`. **Continuar** recupera el último diseño pendiente con sus conexiones y el reto activo.

## 🖼️ Recursos y licencias

- La ilustración de inicio (`public/barrio.webp`) y las tres escenas de `public/misiones.webp` se generaron para el juego con OpenAI ImageGen.
- La tipografía Nunito se sirve localmente con `@fontsource-variable/nunito` bajo la licencia SIL Open Font License 1.1.
- Los títulos y botones usan Baloo 2 de `@fontsource-variable/baloo-2` bajo la licencia SIL Open Font License 1.1.
- Los efectos de sonido (`public/sounds/`) se crearon para el juego con [earshot](https://github.com/Leonxlnx/earshot) (licencia MIT), que genera tomas nuevas a partir de diseños aprendidos de grabaciones de dominio público. Diseños usados: `tock/wood` (tocar), `paper/card` (añadir servicio), `click/soft` (conectar), `success/rise` (aceptar encargo), `success/triad` (aprobar), `error/double` (reintentar) y `paper/rip` (quitar). Si un archivo no carga, el juego usa un sintetizador Web Audio de respaldo.
