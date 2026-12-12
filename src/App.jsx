import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import '@fontsource-variable/nunito'
import '@fontsource-variable/baloo-2'
import Board, { NODE_W, NODE_H } from './components/Board.jsx'
import Palette from './components/Palette.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import { MISSIONS } from './data/missions.js'
import { SERVICE_BY_ID } from './data/services.js'
import { getGuide } from './lib/guide.js'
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
              <span className="play">{m.nivel <= 2 ? 'Explorar' : progress[m.id] ? 'Reintentar' : 'Jugar'} →</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  )
}

function Game({ mission, onExit, onNext, hasNext, onResult }) {
  const stage = useRef(null)
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [briefOpen, setBriefOpen] = useState(false)
  const guide = getGuide(mission, nodes, edges, selected)

  const cost = nodes.reduce((s, n) => s + SERVICE_BY_ID[n.serviceId].cost, 0)

  function addNode(serviceId, pos) {
    const width = stage.current.clientWidth
    const gap = width < 540 ? Math.max(26, Math.min(38, width - 2 * NODE_W - 40)) : 80
    const columns = Math.min(3, Math.max(1, Math.floor((width + gap - 40) / (NODE_W + gap))))
    const left = Math.max(20, Math.floor((width - columns * NODE_W - (columns - 1) * gap) / 2))
    for (let i = 0; !pos; i++) {
      const row = Math.floor(i / columns)
      const col = row % 2 ? columns - 1 - i % columns : i % columns
      const x = left + col * (NODE_W + gap)
      const y = 42 + row * (NODE_H + 60)
      const occupied = nodes.some(n => Math.abs(n.x - x) < NODE_W && Math.abs(n.y - y) < NODE_H)
      if (!occupied) pos = { x, y }
    }
    setSelected(null)
    setNodes((ns) => [...ns, { uid: newUid(), serviceId, ...pos }])
  }

  async function check() {
    setSelected(null)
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

      <div className="workspace" inert={loading || Boolean(result)}>
        <Palette onAdd={addNode} mission={mission} suggested={guide.service?.id} />

        <div className="stage" ref={stage}>
          <section className="guide" aria-live="polite">
            <div>
              <small>Guía · {guide.count}/{guide.total} pasos</small>
              <h2>{guide.title}</h2>
              <p>{guide.why}</p>
            </div>
            {guide.service && <button className="btn primary" onClick={() => addNode(guide.service.id)}>
              + {guide.service.name} · ${guide.service.cost}
            </button>}
          </section>
          {briefOpen && (
            <section className="brief">
              <p className="brief-client">📨 Encargo de <strong>{mission.cliente}</strong></p>
              <p>{mission.historia}</p>
              <ul>
                {mission.requisitos.map((r) => <li key={r.id}>{r.texto}</li>)}
                {mission.flujos.map(f => <li key={f.id}>{f.texto}</li>)}
              </ul>
            </section>
          )}

          <Board
            guide={guide}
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
              {selected ? 'Pulsa otra pieza para conectar o la misma para soltar.' : `${nodes.length} servicios · ${edges.length} ${edges.length === 1 ? 'conexión' : 'conexiones'}`}
            </span>
            <button className="btn ghost" onClick={() => { setNodes([]); setEdges([]); setSelected(null) }} disabled={!nodes.length}>
              Limpiar
            </button>
            <button className={`btn primary ${guide.ready ? 'ready' : ''}`} onClick={check} disabled={!nodes.length || loading}>
              {loading ? 'Evaluando…' : 'Evaluar diseño'}
            </button>
          </footer>
        </div>
      </div>

      {result && (
        <ResultPanel
          result={result}
          pendingStep={guide.ready ? null : guide.title}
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
    setMission(village.mission)
  }, [village])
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
        key={village.mission.id}
        mission={village.mission}
        victory={village.victory}
        onExit={() => setVillage(null)}
        onWork={startWork}
        onNext={() => setVillage({ mission: MISSIONS[1] })}
      />
    </Suspense>
  )
  if (!mission) return <Menu progress={progress} onPlay={m => {
    if (m.nivel <= 2) setVillage({ mission: m })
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
          setVillage({ mission, victory: result })
        } else setMission(MISSIONS[idx + 1])
      }}
      onResult={saveResult}
    />
  )
}
