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
import { testOrder } from './lib/order.js'
import { play } from './lib/sound.js'
import SoundButton from './components/SoundButton.jsx'
import StartScreen from './components/StartScreen.jsx'
import { KnowledgeCheck, LearningReport } from './components/KnowledgeCheck.jsx'

const PROGRESS_KEY = 'arquitecto-progreso'
const LEARNING_KEY = 'paso-firme-aprendizaje'
const Village = lazy(() => import('./components/Village.jsx').catch(() => ({
  default: function OfflineVillage({ onWork, onNext, victory, mission }) {
    return <main className="assessment"><section className="quiz">
      <h2>La plaza 3D no pudo cargar</h2>
      <p>{mission.historia}</p>
      <button className="btn primary" onClick={victory ? onNext : onWork}>
        {victory ? 'Continuar' : 'Abrir el tablero'}
      </button>
    </section></main>
  },
})))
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

function loadCheck() {
  try {
    return JSON.parse(localStorage.getItem(LEARNING_KEY))
  } catch {
    return null
  }
}

function reviewDue(record, now) {
  return record && !record.review && now >= record.completedAt + 86400000
}

function Menu({ progress, onPlay, earned }) {
  const [lastCheck, setLastCheck] = useState(loadCheck)
  const [reviewing, setReviewing] = useState(false)
  const [now] = useState(Date.now)
  const due = reviewDue(lastCheck, now)
  const stars = MISSIONS.reduce((total, m) => total + (progress[m.id]?.estrellas ?? 0), 0)
  const helped = MISSIONS.filter(m => progress[m.id]?.score >= 70).length
  const rank = ['Aprendiz', 'Constructor', 'Especialista', 'Arquitecto del barrio'][helped]
  if (reviewing && lastCheck.review) {
    return <LearningReport record={lastCheck} onExit={() => setReviewing(false)} />
  }
  if (reviewing) return <KnowledgeCheck phase="review" onComplete={answers => {
    const record = { ...lastCheck, review: answers }
    localStorage.setItem(LEARNING_KEY, JSON.stringify(record))
    setLastCheck(record)
  }} />
  return (
    <main className="menu">
      <div className="status">
        <strong><span className="cube" aria-hidden="true" />HackCats</strong>
        <SoundButton />
        <span className={earned ? 'star-total earned' : 'star-total'} aria-label="Estrellas obtenidas">
          ★ <b>{stars}</b> / {MISSIONS.length * 3}
          {earned > 0 && <i>+{earned} ★</i>}
        </span>
      </div>
      <header className="hero">
        <h1>Arquitecto <em>en Apuros</em></h1>
        <p>{helped ? `${rank} · ${helped} de ${MISSIONS.length} negocios ayudados` : 'Elige una misión y conecta servicios de AWS sin salirte del presupuesto.'}</p>
        {due && <button className="btn primary review" onClick={() => setReviewing(true)}>
          ¿Qué recuerdas de Paso Firme? · 2 preguntas
        </button>}
      </header>
      <div className="missions">
        {MISSIONS.map((m) => (
          <button key={m.id} className="mission-card" onClick={() => onPlay(m)}>
            <span className={`scene ${m.id}`}>
              <span className="mission-level">Nivel {m.nivel} · {m.dificultad}</span>
            </span>
            <span className="mission-client">{storefronts[m.id] ?? m.cliente}</span>
            <strong>{m.titulo}</strong>
            <Stars n={progress[m.id]?.estrellas ?? 0} />
            {m.id === 'tienda' && lastCheck && <span className="last-check">
              Antes {lastCheck.before}/2 · Después {lastCheck.after}/2
              {lastCheck.review ? ` · Repaso ${lastCheck.review.filter(Boolean).length}/2` : due ? ' · Repaso disponible' : ' · Repaso en 24 h'}
            </span>}
            <span className="mission-meta">
              <span>Presupuesto <b>${m.presupuesto} USD/mes</b></span>
              <span className="play">{progress[m.id]?.score >= 70 ? 'Visitar' : 'Explorar'} →</span>
            </span>
          </button>
        ))}
      </div>
    </main>
  )
}

function Game({ mission, onExit, onNext, onResult }) {
  const stage = useRef(null)
  const [nodes, setNodes] = useState([])
  const [edges, setEdges] = useState([])
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [briefOpen, setBriefOpen] = useState(false)
  const tutorial = mission.id === 'panaderia'
  const store = mission.id === 'tienda'
  const guide = tutorial ? getGuide(nodes, edges, selected) : {}
  const [phase, setPhase] = useState(store ? 'before' : 'board')
  const [baseline, setBaseline] = useState(0)
  const [report, setReport] = useState(null)
  const [hints, setHints] = useState(0)
  const [attempts, setAttempts] = useState(0)
  const [tests, setTests] = useState(0)
  const [trial, setTrial] = useState(null)
  const currentTrial = trial?.nodes === nodes && trial?.edges === edges ? trial : null

  const cost = nodes.reduce((s, n) => s + SERVICE_BY_ID[n.serviceId].cost, 0)

  function addNode(serviceId, pos) {
    play('add')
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
    setAttempts(value => value + 1)
    setSelected(null)
    setLoading(true)
    const r = await evaluate(mission, nodes, edges)
    play(r.aprobado ? 'success' : 'retry')
    setLoading(false)
    setResult(r)
    onResult(mission.id, r)
  }

  function sendOrder() {
    const order = testOrder(mission, nodes, edges)
    setTests(value => value + 1)
    setTrial({ ...order, nodes, edges })
    play(order.delivered ? 'success' : 'retry')
  }

  function completeCheck(answers) {
    const correct = answers.filter(Boolean).length
    if (phase === 'before') {
      setBaseline(correct)
      setPhase('board')
      return
    }
    const record = { before: baseline, after: correct, answers, attempts, hints, tests, completedAt: Date.now() }
    setReport(record)
    localStorage.setItem(LEARNING_KEY, JSON.stringify(record))
    setPhase('report')
  }

  if (phase === 'before' || phase === 'after') {
    return <KnowledgeCheck phase={phase} onComplete={completeCheck} />
  }
  if (phase === 'report') return <LearningReport record={report} onExit={onExit} onNext={() => onNext(result)} />

  return (
    <div className="game">
      <header className="topbar">
        <button className="btn ghost" onClick={onExit}>← Misiones</button>
        <div className="topbar-title">
          <span>{mission.emoji} {mission.nivel} · {mission.dificultad}</span>
          <strong>{mission.titulo}</strong>
        </div>
        <SoundButton />
        <button className="btn ghost" onClick={() => setBriefOpen((o) => !o)}>
          {briefOpen ? 'Ocultar encargo' : 'Ver encargo'}
        </button>
      </header>

      <div className="workspace" inert={loading || Boolean(result)}>
        <Palette onAdd={addNode} mission={mission} suggested={guide.service?.id} />

        <div className="stage" ref={stage}>
          {tutorial ? <section className="guide" aria-live="polite">
            <div>
              <small>Guía · {guide.count}/{guide.total} pasos</small>
              <h2>{guide.title}</h2>
              <p>{guide.why}</p>
            </div>
            {guide.service && <button className="btn primary" onClick={() => addNode(guide.service.id)}>
              + {guide.service.name} · ${guide.service.cost}
            </button>}
          </section> : <section className="guide challenge" aria-live="polite">
            <div>
              <h2>{store ? 'Que no se pierda ningún pedido' : 'Que nadie olvide su cita'}</h2>
              <p>{store ? 'Recibe pedidos en la web, guárdalos y confirma la compra por correo.' : 'Protege las citas y envía un recordatorio un día antes.'}</p>
              {hints > 0 && <p className="clue">{mission.pistas[hints - 1]}</p>}
              {currentTrial && <div className="receipt" key={tests}>
                <b>Pedido de prueba #{tests}</b>
                <ol>{currentTrial.stages.map(stage => <li key={stage.label} className={stage.ok ? 'passed' : ''}>
                  {stage.ok ? '✓' : '○'} {stage.label}
                </li>)}</ol>
                <p>{currentTrial.message}</p>
              </div>}
            </div>
            <div className="challenge-actions">
              {store && <button className="btn primary" onClick={sendOrder}>Probar pedido</button>}
              {mission.pistas && <button className="btn" disabled={hints === mission.pistas.length}
                onClick={() => { play('tap'); setHints(hints + 1) }}>
                Pista {hints}/{mission.pistas.length}
              </button>}
            </div>
          </section>}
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
          pendingStep={tutorial && !guide.ready ? guide.title : null}
          nextLabel={store ? 'Reto final · 2 preguntas' : tutorial ? 'Mostrarle a Doña Rosa' : 'Volver con la Dra. Camila'}
          onClose={() => setResult(null)}
          onMenu={onExit}
          onNext={() => store ? setPhase('after') : onNext(result)}
        />
      )}
    </div>
  )
}

export default function App() {
  const [starting, setStarting] = useState(true)
  const [reviewAvailable] = useState(() => reviewDue(loadCheck(), Date.now()))
  const [earned, setEarned] = useState(0)
  const [mission, setMission] = useState(null)
  const [village, setVillage] = useState(null)
  const startWork = useCallback(() => {
    setVillage(null)
    setMission(village.mission)
  }, [village])
  const [progress, setProgress] = useState(loadProgress)

  function saveResult(id, r) {
    const increase = r.estrellas - (progress[id]?.estrellas ?? 0)
    if (increase > 0) setEarned(total => total + increase)
    setProgress((p) => {
      if (p[id] && p[id].score >= r.score) return p
      const next = { ...p, [id]: { score: r.score, estrellas: r.estrellas } }
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next))
      return next
    })
  }

  function enter(m) {
    play('accept')
    setStarting(false)
    setEarned(0)
    setVillage({ mission: m })
  }

  if (starting) {
    const next = MISSIONS.find(m => (progress[m.id]?.score ?? 0) < 70)
    const destination = next ?? MISSIONS[0]
    return <StartScreen
      mission={destination}
      shop={storefronts[destination.id] ?? destination.cliente}
      returning={Boolean(next && Object.keys(progress).length)}
      reviewAvailable={reviewAvailable}
      onStart={enter}
      onMenu={() => { play('tap'); setStarting(false) }}
    />
  }

  const nextMission = village && MISSIONS[MISSIONS.indexOf(village.mission) + 1]
  if (village) return (
    <Suspense fallback={<p>Cargando la plaza…</p>}>
      <Village
        key={village.mission.id + (village.victory ? '-victory' : '')}
        mission={village.mission}
        completed={progress[village.mission.id]?.score >= 70}
        nextShop={nextMission && storefronts[nextMission.id]}
        onVisit={() => setVillage({ mission: village.mission })}
        victory={village.victory}
        onExit={() => setVillage(null)}
        onWork={startWork}
        onNext={() => setVillage(nextMission ? { mission: nextMission } : null)}
      />
    </Suspense>
  )
  if (!mission) return <Menu progress={progress} earned={earned} onPlay={enter} />

  return (
    <Game
      key={mission.id}
      mission={mission}
      onExit={() => setMission(null)}
      onNext={result => {
        setMission(null)
        setVillage({ mission, victory: result })
      }}
      onResult={saveResult}
    />
  )
}
