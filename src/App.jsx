import { useEffect, useState } from 'react'
import Board, { NODE_W, NODE_H } from './components/Board.jsx'
import Palette from './components/Palette.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import { MISSIONS } from './data/missions.js'
import { SERVICE_BY_ID } from './data/services.js'
import { evaluate, generateMission, listAiMissions } from './lib/mentor.js'

const PROGRESS_KEY = 'arquitecto-progreso'
const PLAYER_KEY = 'arquitecto-jugador'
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
  return <span className="mini-stars">{[1, 2, 3].map((i) => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}</span>
}

function MissionCard({ m, progress, onPlay }) {
  return (
    <button className={`mission-card${m.generada ? ' ai' : ''}`} onClick={() => onPlay(m)}>
      <span className="mission-emoji">{m.emoji}</span>
      <span className="mission-level">Nivel {m.nivel}{m.generada && <span className="ai-badge">✨ IA</span>}</span>
      <strong>{m.titulo}</strong>
      <span className="mission-client">{m.cliente}</span>
      <span className="mission-meta">
        Presupuesto: ${m.presupuesto} USD/mes
        {progress[m.id] ? <Stars n={progress[m.id].estrellas} /> : <span className="new">Nueva</span>}
      </span>
    </button>
  )
}

function AiMissions({ progress, onPlay }) {
  const [list, setList] = useState([])
  const [generating, setGenerating] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    listAiMissions().then(setList)
  }, [])

  async function create(nivel) {
    setGenerating(nivel)
    setError('')
    try {
      const m = await generateMission(nivel)
      setList((l) => [m, ...l.filter((x) => x.id !== m.id)])
      onPlay(m)
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(null)
    }
  }

  return (
    <section className="ai-section">
      <div className="ai-head">
        <div>
          <h2>✨ Misiones creadas por IA</h2>
          <p>Amazon Bedrock inventa un negocio nuevo con un problema real. Cada misión se valida para que siempre tenga solución.</p>
        </div>
        <div className="ai-buttons">
          {[1, 2, 3].map((n) => (
            <button key={n} className="btn" disabled={generating !== null} onClick={() => create(n)}>
              {generating === n ? 'Creando…' : `Nueva nivel ${n}`}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="ai-error">{error}</p>}
      {list.length > 0 && (
        <div className="missions">
          {list.map((m) => <MissionCard key={m.id} m={m} progress={progress} onPlay={onPlay} />)}
        </div>
      )}
    </section>
  )
}

function Menu({ progress, onPlay, player, setPlayer }) {
  return (
    <main className="menu">
      <header className="hero">
        <h1>🏗️ Arquitecto en Apuros</h1>
        <p>Negocios reales tienen problemas reales. Tú diseñas la solución en AWS, un mentor la evalúa y aprendes jugando, en español y gratis.</p>
        <label className="player">
          Tu nombre para el ranking
          <input value={player} maxLength={20} placeholder="Opcional" onChange={(e) => setPlayer(e.target.value)} />
        </label>
      </header>
      <h2 className="section-title">Misiones de la historia</h2>
      <div className="missions">
        {MISSIONS.map((m) => <MissionCard key={m.id} m={m} progress={progress} onPlay={onPlay} />)}
      </div>
      <AiMissions progress={progress} onPlay={onPlay} />
    </main>
  )
}

function Game({ mission, player, onExit, onNext, hasNext, onResult }) {
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [briefOpen, setBriefOpen] = useState(true)

  const cost = nodes.reduce((s, n) => s + SERVICE_BY_ID[n.serviceId].cost, 0)

  function addNode(serviceId, pos) {
    // Sin posición (clic en la paleta): se coloca en cascada para no encimar.
    const i = nodes.length
    const p = pos ?? { x: 40 + (i % 5) * (NODE_W + 40), y: 40 + Math.floor(i / 5) * (NODE_H + 50) }
    setNodes((ns) => [...ns, { uid: newUid(), serviceId, ...p }])
  }

  async function check() {
    setLoading(true)
    const r = await evaluate(mission, nodes, edges, player.trim())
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

        <div className="stage">
          {briefOpen && (
            <section className="brief">
              <p className="brief-client">📨 Encargo de <strong>{mission.cliente}</strong></p>
              <p>{mission.historia}</p>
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
              Costo: <strong>${cost.toFixed(1)}</strong> / ${mission.presupuesto} USD/mes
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
          missionId={mission.id}
          player={player.trim()}
          hasNext={hasNext}
          onClose={() => setResult(null)}
          onMenu={onExit}
          onNext={onNext}
        />
      )}
    </div>
  )
}

export default function App() {
  const [mission, setMission] = useState(null)
  const [progress, setProgress] = useState(loadProgress)
  const [player, setPlayerState] = useState(() => localStorage.getItem(PLAYER_KEY) ?? '')

  function setPlayer(name) {
    setPlayerState(name)
    localStorage.setItem(PLAYER_KEY, name)
  }

  function saveResult(id, r) {
    setProgress((p) => {
      if (p[id] && p[id].score >= r.score) return p
      const next = { ...p, [id]: { score: r.score, estrellas: r.estrellas } }
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
      return next
    })
  }

  if (!mission) return <Menu progress={progress} onPlay={setMission} player={player} setPlayer={setPlayer} />

  const idx = MISSIONS.findIndex((m) => m.id === mission.id)
  return (
    <Game
      key={mission.id}
      mission={mission}
      player={player}
      hasNext={idx >= 0 && idx < MISSIONS.length - 1}
      onExit={() => setMission(null)}
      onNext={() => setMission(MISSIONS[idx + 1])}
      onResult={saveResult}
    />
  )
}
