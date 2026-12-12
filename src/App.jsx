import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { loadDraft, saveDraft } from './lib/drafts.js'
import '@fontsource-variable/nunito'
import '@fontsource-variable/baloo-2'
import Board from './components/Board.jsx'
import { freePosition, overlaps } from './lib/layout.js'
import Palette from './components/Palette.jsx'
import ResultPanel from './components/ResultPanel.jsx'
import { MISSIONS } from './data/missions.js'
import { SERVICE_BY_ID } from './data/services.js'
import { getGuide } from './lib/guide.js'
import { evaluate, generateMission, listAiMissions } from './lib/mentor.js'
import { challenges, simulate } from './lib/traffic.js'
import Mentor from './components/Mentor.jsx'
import './components/traffic.css'
import { play } from './lib/sound.js'
import SoundButton from './components/SoundButton.jsx'
import StartScreen from './components/StartScreen.jsx'
import { KnowledgeCheck, LearningReport } from './components/KnowledgeCheck.jsx'

const PROGRESS_KEY = 'arquitecto-progreso'
const PLAYER_KEY = 'arquitecto-jugador'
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

function AiMissionCard({ m, progress, onPlay }) {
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
          {list.map((m) => <AiMissionCard key={m.id} m={m} progress={progress} onPlay={onPlay} />)}
        </div>
      )}
    </section>
  )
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

function Menu({ progress, onPlay, onPlayAi, earned, player, setPlayer }) {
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
        <label className="player">
          Tu nombre para el ranking
          <input value={player} maxLength={20} placeholder="Opcional" onChange={(e) => setPlayer(e.target.value)} />
        </label>
      </header>
      <h2 className="section-title">Misiones de la historia</h2>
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
      <AiMissions progress={progress} onPlay={onPlayAi} />
    </main>
  )
}

function Game({ mission, player, onExit, onNext, onResult }) {
  const stage = useRef(null)
  const [draft] = useState(() => loadDraft(mission.id))
  const [nodes, setNodes] = useState(draft?.nodes ?? [])
  const [edges, setEdges] = useState(draft?.edges ?? [])
  const [saved, setSaved] = useState(true)
  const [finished, setFinished] = useState(draft?.finished ?? false)
  const [selected, setSelected] = useState(null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const brief = useRef(null)
  const tutorial = mission.id === 'panaderia'
  const store = mission.id === 'tienda'
  const guide = tutorial ? getGuide(nodes, edges, selected) : {}
  const resume = draft && !draft.finished
  const [phase, setPhase] = useState(store && !resume ? 'before' : 'board')
  const [baseline, setBaseline] = useState(resume ? draft.baseline : 0)
  const [report, setReport] = useState(null)
  const [hints, setHints] = useState(resume ? Math.min(draft.hints, mission.pistas?.length ?? 0) : 0)
  const [attempts, setAttempts] = useState(resume ? draft.attempts : 0)
  const [tests, setTests] = useState(resume ? draft.tests : 0)
  const [event, setEvent] = useState(resume ? draft.event : null)
  useEffect(() => {
    if (phase !== 'board') return
    const persist = () => saveDraft(mission.id, { nodes, edges, baseline, attempts, tests, hints, event, finished })
    const timer = setTimeout(() => setSaved(persist()), 200)
    window.addEventListener('pagehide', persist)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', persist)
    }
  }, [nodes, edges, baseline, attempts, tests, hints, event, phase, finished, mission.id])
  function leave() {
    saveDraft(mission.id, { nodes, edges, baseline, attempts, tests, hints, event, finished })
    onExit()
  }
  const [trial, setTrial] = useState(null)
  const currentTrial = trial?.nodes === nodes && trial?.edges === edges && trial.event === event ? trial : null
  const challenge = challenges[mission.id]

  const cost = nodes.reduce((s, n) => s + SERVICE_BY_ID[n.serviceId].cost, 0)
  const overBudget = cost > mission.presupuesto

  function addNode(serviceId, pos) {
    setFinished(false)
    play('add')
    const width = stage.current.clientWidth
    const uid = newUid()
    setSelected(null)
    setNodes(ns => {
      const position = pos && !overlaps(ns, pos) ? pos : freePosition(ns, width)
      return [...ns, { uid, serviceId, ...position }]
    })
  }

  async function check() {
    setAttempts(value => value + 1)
    setSelected(null)
    setLoading(true)
    const r = await evaluate(mission, nodes, edges, player.trim())
    if (!stage.current) return
    setFinished(r.aprobado)
    saveDraft(mission.id, { nodes, edges, baseline, attempts: attempts + 1, tests, hints, event, finished: r.aprobado })
    play(r.aprobado ? 'success' : 'retry')
    setLoading(false)
    setResult(r)
    onResult(mission.id, r)
  }

  function simulateTraffic() {
    const order = simulate(mission, nodes, edges, event)
    setTests(value => value + 1)
    setTrial({ ...order, nodes, edges, event, id: tests + 1 })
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
        <button className="btn ghost" onClick={leave}>← Misiones</button>
        <div className="topbar-title">
          <span>{mission.emoji} {mission.nivel} · {mission.dificultad}</span>
          <strong>{mission.titulo}</strong>
          {!saved && <span role="alert">No se pudo guardar el tablero</span>}
        </div>
        <SoundButton />
        <button className="btn ghost" onClick={() => {
          setSelected(null)
          brief.current.showModal()
        }}>
          Ver encargo
        </button>
      </header>
      <dialog className="brief" ref={brief} aria-labelledby="brief-client">
        <h2 id="brief-client" className="brief-client">{mission.cliente}</h2>
        <p>{mission.historia}</p>
        <ul>
          {mission.requisitos.map(r => <li key={r.id}>{r.texto}</li>)}
          {mission.flujos.map(f => <li key={f.id}>{f.texto}</li>)}
        </ul>
        <p>Para aprobar, cumple los requisitos y conexiones sin superar los <strong>{mission.presupuesto} USD al mes</strong>.</p>
        <button className="btn primary" onClick={() => brief.current.close()}>Volver al tablero</button>
      </dialog>

      <div className="workspace" inert={loading || Boolean(result)}>
        <Palette onAdd={addNode} mission={mission} suggested={guide.service?.id} />

        <div className="stage" ref={stage}>
          {tutorial ? <section className="guide" aria-live="polite">
            <div>
              <small>Guía · {guide.count}/{guide.total} pasos</small>
              <h2>{overBudget ? 'Reduce el costo para aprobar' : guide.title}</h2>
              <p>{overBudget ? 'Selecciona una pieza que sobre y pulsa ✕ para quitarla.' : guide.why}</p>
            </div>
            {guide.service && !overBudget && <button className="btn primary" onClick={() => addNode(guide.service.id)}>
              + {guide.service.name} · ${guide.service.cost}
            </button>}
          </section> : <section className="guide challenge" aria-live="polite">
            <div>
              <h2>{store ? 'Que no se pierda ningún pedido' : mission.generada ? mission.titulo : 'Que nadie olvide su cita'}</h2>
              <p>{store ? 'Recibe pedidos en la web, guárdalos y confirma la compra por correo.' : mission.generada ? mission.historia : 'Protege las citas y envía un recordatorio un día antes.'}</p>
              {hints > 0 && <p className="clue">{mission.pistas[hints - 1]}</p>}
            </div>
            <div className="challenge-actions">
              {mission.pistas && <button className="btn" disabled={hints === mission.pistas.length}
                onClick={() => { play('tap'); setHints(hints + 1) }}>
                Pista {hints}/{mission.pistas.length}
              </button>}
            </div>
          </section>}
          <section className="traffic">
            <div className="traffic-controls">
              <button className="btn simulate" onClick={simulateTraffic} disabled={!nodes.length}>
                ▸ {event ? 'Probar reto' : store ? 'Probar pedido' : tutorial || mission.generada ? 'Probar web' : 'Probar cita'}
              </button>
              <Mentor mission={mission} nodes={nodes} edges={edges} trial={currentTrial} event={event} />
              {nodes.length > 0 && <small>{saved ? 'Guardado local' : 'No se pudo guardar'}</small>}
            </div>
            {event && <div className="event">
              <strong>{event === 'budget' ? `Recorte · ${challenge.limit} USD/mes` : challenge.title}</strong>
              <span>{event === 'budget' ? 'Conserva el servicio con menos dinero.' : challenge.goal}</span>
              <button onClick={() => setEvent(null)}>Salir del reto</button>
            </div>}
            {currentTrial && <div className="receipt" role="status">
              <p className={currentTrial.delivered ? 'passed' : 'blocked'}>{currentTrial.delivered ? '✓ ' : '⚠ '}{currentTrial.message}</p>
              {currentTrial.delivered && !event && challenge && <div className="extra">
                <b>Retos extra</b>
                <button onClick={() => setEvent('rush')}>{challenge.title}</button>
                <button onClick={() => setEvent('budget')}>Recorte de presupuesto</button>
              </div>}
              {currentTrial.stages && <details><summary>Recorrido del pedido</summary>
                <ol>{currentTrial.stages.map(stage => <li key={stage.label} className={stage.ok ? 'passed' : ''}>
                  {stage.ok ? '✓' : '○'} {stage.label}
                </li>)}</ol>
              </details>}
            </div>}
          </section>
          <Board
            guide={guide}
            trial={currentTrial}
            nodes={nodes} setNodes={setNodes}
            edges={edges} setEdges={setEdges}
            selected={selected} setSelected={setSelected}
            onAdd={addNode}
            onEdit={() => setFinished(false)}
          />

          <footer className="toolbar">
            <span className={`budget ${overBudget ? 'over' : ''}`} aria-live="polite">
              {overBudget ? 'Exceso' : 'Costo'} <strong>${cost.toFixed(1)}</strong> / ${mission.presupuesto} USD/mes
              <progress aria-label="Presupuesto utilizado" max={mission.presupuesto} value={cost} />
            </span>
            <span className="toolbar-help">
              {selected ? 'Pulsa otra pieza para conectar o la misma para soltar.' : `${nodes.length} servicios · ${edges.length} ${edges.length === 1 ? 'conexión' : 'conexiones'}`}
            </span>
            <button className="btn ghost" onClick={() => { setNodes([]); setEdges([]); setSelected(null); setEvent(null); setFinished(false) }} disabled={!nodes.length}>
              Limpiar
            </button>
            <button className={`btn primary ${guide.ready && !overBudget ? 'ready' : ''}`} onClick={check} disabled={!nodes.length || loading}>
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
          pendingStep={tutorial && !guide.ready ? guide.title : null}
          nextLabel={mission.generada ? null : store ? 'Reto final · 2 preguntas' : tutorial ? 'Mostrarle a Doña Rosa' : 'Volver con la Dra. Camila'}
          onClose={() => setResult(null)}
          onMenu={leave}
          onNext={() => store ? setPhase('after') : onNext(result)}
        />
      )}
    </div>
  )
}

export default function App() {
  const [starting, setStarting] = useState(true)
  const [pending] = useState(() => MISSIONS.map(m => ({ mission: m, draft: loadDraft(m.id) }))
    .filter(item => item.draft && !item.draft.finished)
    .sort((a, b) => b.draft.updated - a.draft.updated)[0]?.mission)
  const [reviewAvailable] = useState(() => reviewDue(loadCheck(), Date.now()))
  const [earned, setEarned] = useState(0)
  const [mission, setMission] = useState(null)
  const [village, setVillage] = useState(null)
  const startWork = useCallback(() => {
    setVillage(null)
    setMission(village.mission)
  }, [village])
  const [progress, setProgress] = useState(loadProgress)
  const [player, setPlayerState] = useState(() => localStorage.getItem(PLAYER_KEY) ?? '')

  function setPlayer(name) {
    setPlayerState(name)
    localStorage.setItem(PLAYER_KEY, name)
  }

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
    const destination = pending ?? next ?? MISSIONS[0]
    return <StartScreen
      mission={destination}
      shop={storefronts[destination.id] ?? destination.cliente}
      returning={Boolean(pending || (next && Object.keys(progress).length))}
      reviewAvailable={reviewAvailable}
      onStart={pending ? () => { play('accept'); setStarting(false); setMission(pending) } : enter}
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
  if (!mission) return <Menu progress={progress} earned={earned} onPlay={enter}
    onPlayAi={m => { play('accept'); setEarned(0); setMission(m) }} player={player} setPlayer={setPlayer} />

  return (
    <Game
      key={mission.id}
      mission={mission}
      player={player}
      onExit={() => setMission(null)}
      onNext={result => {
        setMission(null)
        // Las misiones creadas por IA todavía no tienen edificio en la plaza 3D.
        if (!mission.generada) setVillage({ mission, victory: result })
      }}
      onResult={saveResult}
    />
  )
}
