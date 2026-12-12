import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import '@fontsource-variable/nunito'
import '@fontsource-variable/baloo-2'
import Board, { NODE_W, NODE_H } from './components/Board.jsx'
import Palette from './components/Palette.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import { MISSIONS } from './data/missions.js'
import { SERVICE_BY_ID } from './data/services.js'
import { evaluate } from './lib/mentor.js'

const PROGRESS_KEY = 'arquitecto-progreso'
const Village = lazy(() => import('./components/Village.jsx'))
const loadProgress = () => {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY)) ?? {}
  } catch {
    return {}
  }
}

let uidCounter = 0
const newUid = () => `n${Date.now().toString(36)}${uidCounter++}`

function Stars({ n }) {
  return <span className="mini-stars" aria-label={`${n} de 3 estrellas`}>{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}</span>
}

const storefronts = {
  panaderia: 'Panadería La Espiga',
  tienda: 'Tienda Paso Firme',
  clinica: 'Clínica Sonrisas',
}

function Menu({ progress, onPlay }) {
  const stars = MISSIONS.reduce((total, m) => total + (progress[m.id]?.estrellas ?? 0), 0)
  return (
    <main className="menu">
      <div className="status">
        <strong><span className="cube" aria-hidden="true" />HackCats</strong>
        <span aria-label="Estrellas obtenidas">★ <b>{stars}</b> / {MISSIONS.length * 3}</span>
      </div>
      <header className="hero">
        <h1>Arquitecto <em>en Apuros</em></h1>
        <p>Elige una misión y conecta servicios de AWS sin salirte del presupuesto.</p>
      </header>
      <div className="missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className="mission-card" onClick={() => onPlay(m)}>
            <span className={`scene ${m.id}`}>
              <span className="mission-level">Nivel {m.nivel}</span>
            </span>
            <span className="mission-client">{storefronts[m.id] ?? m.cliente}</span>
            <strong>{m.titulo}</strong>
            <Stars n={progress[m.id]?.estrellas ?? 0} />
            <span className="mission-meta">
              <span>Presupuesto <b>${m.presupuesto} USD/mes</b></span>
              <span className="play">{m.id === 'panaderia' ? 'Explorar' : progress[m.id] ? 'Reintentar' : 'Jugar'} →</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  )
}

function boardHint(mission, nodes, edges) {
  if (mission.id !== 'panaderia') return mission.historia
  const services = new Map(nodes.map(n => [n.uid, n.serviceId]))
  const has = id => nodes.some(n => n.serviceId === id)
  if (has('amplify')) return 'Amplify Hosting incluye alojamiento y distribución de contenido. Evalúa tu diseño y revisa cuánto cuesta.'
  if (!has('s3')) return 'Empieza por las fotos. Busca S3 en Datos y pulsa el servicio para añadirlo al tablero.'
  if (!has('cloudfront')) return 'S3 puede alojar la web y sus fotos. Añade CloudFront para entregar copias cercanas a los visitantes.'
  const connected = edges.some(({ from, to }) => {
    const pair = [services.get(from), services.get(to)]
    return pair.includes('s3') && pair.includes('cloudfront')
  })
  return connected
    ? 'CloudFront puede entregar copias de las fotos guardadas en S3. Revisa el presupuesto y pulsa Evaluar diseño.'
    : 'Pulsa S3 y luego CloudFront para indicar de dónde saldrán las fotos.'
}

function Game({ mission, onExit, onNext, hasNext, onResult }) {
  const stage = useRef(null)
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [briefOpen, setBriefOpen] = useState(true)

  const cost = nodes.reduce((s, n) => s + SERVICE_BY_ID[n.serviceId].cost, 0)

  function addNode(serviceId, pos) {
    // Sin posición (clic en la paleta): se coloca en cascada para no encimar.
    const columns = Math.max(1, Math.floor((stage.current.clientWidth - 16) / (NODE_W + 36)))
    for (let i = 0; !pos; i++) {
      const x = 24 + (i % columns) * (NODE_W + 36)
      const y = 24 + Math.floor(i / columns) * (NODE_H + 40)
      const occupied = nodes.some(n => Math.abs(n.x - x) < NODE_W && Math.abs(n.y - y) < NODE_H)
      if (!occupied) pos = { x, y }
    }
    setNodes((ns) => [...ns, { uid: newUid(), serviceId, ...pos }])
  }

  async function check() {
    setLoading(true)
    const r = await evaluate(mission, nodes, edges)
    setLoading(false)
    setResult(r)
    onResult(mission.id, r)
  }

  return (
    <div className="game">
      <header className="topbar">
        <button className="btn ghost" onClick={onExit}>← Misiones</button>
        <div className="topbar-title">
          <span>{mission.emoji} Nivel {mission.nivel}</span>
          <strong>{mission.titulo}</strong>
        </div>
        <button className="btn ghost" onClick={() => setBriefOpen((o) => !o)}>
          {briefOpen ? 'Ocultar encargo' : 'Ver encargo'}
        </button>
      </header>

      <div className="workspace">
        <Palette onAdd={addNode} />

        <div className="stage" ref={stage}>
          {briefOpen && (
            <section className="brief">
              <p className="brief-client">📨 Encargo de <strong>{mission.cliente}</strong></p>
              <p aria-live="polite">{boardHint(mission, nodes, edges)}</p>
              <ul>
                {mission.requisitos.map((r) => <li key={r.id}>{r.texto}</li>)}
              </ul>
            </section>
          )}

          <Board
            nodes={nodes} setNodes={setNodes}
            edges={edges} setEdges={setEdges}
            selected={selected} setSelected={setSelected}
            onAdd={addNode}
          />

          <footer className="toolbar">
            <span className={`budget ${cost > mission.presupuesto ? 'over' : ''}`}>
              {cost > mission.presupuesto ? '¡Exceso!' : 'Costo'} <strong>${cost.toFixed(1)}</strong> / ${mission.presupuesto} USD/mes
              <progress aria-label="Presupuesto utilizado" max={mission.presupuesto} value={cost} />
            </span>
            <span className="toolbar-help">
              {selected ? 'Ahora haz clic en otro servicio para conectarlos (o en Supr para quitarlo).' : `${nodes.length} servicios · ${edges.length} conexiones`}
            </span>
            <button className="btn ghost" onClick={() => { setNodes([]); setEdges([]); setSelected(null) }} disabled={!nodes.length}>
              Limpiar
            </button>
            <button className="btn primary" onClick={check} disabled={!nodes.length || loading}>
              {loading ? 'Evaluando…' : 'Evaluar diseño'}
            </button>
          </footer>
        </div>
      </div>

      {result && (
        <ResultPanel
          result={result}
          nextLabel={mission.id === 'panaderia' ? 'Mostrarle a Doña Rosa' : 'Siguiente misión'}
          hasNext={hasNext}
          onClose={() => setResult(null)}
          onMenu={onExit}
          onNext={() => onNext(result)}
        />
      )}
    </div>
  )
}

export default function App() {
  const [mission, setMission] = useState(null)
  const [village, setVillage] = useState(null)
  const startWork = useCallback(() => {
    setVillage(null)
    setMission(MISSIONS[0])
  }, [])
  const [progress, setProgress] = useState(loadProgress)

  function saveResult(id, r) {
    setProgress((p) => {
      if (p[id] && p[id].score >= r.score) return p
      const next = { ...p, [id]: { score: r.score, estrellas: r.estrellas } }
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
      return next
    })
  }

  if (village) return (
    <Suspense fallback={<p>Cargando la plaza…</p>}>
      <Village
        victory={village.victory}
        onExit={() => setVillage(null)}
        onWork={startWork}
        onNext={() => {
          setVillage(null)
          setMission(MISSIONS[1])
        }}
      />
    </Suspense>
  )
  if (!mission) return <Menu progress={progress} onPlay={m => {
    if (m.id === 'panaderia') setVillage({})
    else setMission(m)
  }} />

  const idx = MISSIONS.findIndex((m) => m.id === mission.id)
  return (
    <Game
      key={mission.id}
      mission={mission}
      hasNext={idx < MISSIONS.length - 1}
      onExit={() => setMission(null)}
      onNext={result => {
        if (mission.id === 'panaderia') {
          setMission(null)
          setVillage({ victory: result })
        } else setMission(MISSIONS[idx + 1])
      }}
      onResult={saveResult}
    />
  )
}
