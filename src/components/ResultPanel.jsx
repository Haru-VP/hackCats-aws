import { useEffect, useState } from 'react'
import { getRanking } from '../lib/mentor.js'

const SOURCE_LABEL = {
  ia: 'Mentor IA · Amazon Bedrock',
  reglas: 'Mentor · reglas en AWS Lambda',
  local: 'Evaluación sin conexión',
}

function Ranking({ missionId, player, score }) {
  const [top, setTop] = useState(null)
  useEffect(() => {
    getRanking(missionId).then(setTop)
  }, [missionId, score])
  if (!top || top.length === 0) return null
  return (
    <section>
      <h3>🏆 Ranking de esta misión</h3>
      <ol className="ranking">
        {top.map((r) => (
          <li key={r.player} className={r.player === player ? 'me' : ''}>
            <span>{r.player}</span>
            <span>{r.score} pts · ${r.costo}/mes</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Check({ item }) {
  return (
    <li className={item.ok ? 'ok' : 'fail'}>
      <span className="mark">{item.ok ? '✔' : '✖'}</span>
      <span>
        {item.texto}
        {!item.ok && item.pista && <details className="hint"><summary>Ver explicación</summary>{item.pista}</details>}
      </span>
    </li>
  )
}

export default function ResultPanel({ result, missionId, player, pendingStep, nextLabel, onClose, onMenu, onNext }) {
  const r = result
  return (
    <div className="overlay" onClick={onClose}>
      <div className="result" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Resultado">
        <header className={`result-head ${r.aprobado ? 'pass' : 'retry'}`}>
          <div className="stars">{[1, 2, 3].map((i) => <span key={i} className={i <= r.estrellas ? 'on' : ''}>★</span>)}</div>
          <div className="score">{r.score}<small>/100</small></div>
          <p>{r.aprobado ? '¡Puntuación aprobada!' : (r.blockers ?? []).join(' ') || 'Al cliente todavía le preocupan algunas cosas.'}</p>
          {pendingStep && <p className="pending-step">Paso pendiente de la guía · {pendingStep}</p>}
          <p className={`cost ${r.costo > r.presupuesto ? 'over' : ''}`}>
            Costo estimado: <strong>${r.costo} USD/mes</strong> · Presupuesto: ${r.presupuesto} USD/mes
          </p>
        </header>

        <div className="result-body">
          {r.mentor && (
            <section className="mentor">
              <h3>🧠 Tu mentor dice</h3>
              <p>{r.mentor}</p>
              <small className="source">{SOURCE_LABEL[r.fuente] ?? ''}</small>
            </section>
          )}

          <Ranking missionId={missionId} player={player} score={r.score} />

          <section>
            <h3>Lo que pidió el cliente</h3>
            <ul className="checks">{r.requisitos.map((x) => <Check key={x.id} item={x} />)}</ul>
          </section>

          {r.flujos.length > 0 && (
            <section>
              <h3>Conexiones</h3>
              <ul className="checks">{r.flujos.map((x) => <Check key={x.id} item={x} />)}</ul>
            </section>
          )}

          {r.bonus.length > 0 && (
            <section>
              <h3>Puntos extra (buenas prácticas)</h3>
              <ul className="checks">{r.bonus.map((x) => <Check key={x.id} item={x} />)}</ul>
            </section>
          )}

          <section>
            <h3>Pilares Well-Architected</h3>
            <div className="pillars">
              {r.pilares.map((p) => (
                <div key={p.id} className="pillar">
                  <span>{p.nombre}</span>
                  <div className="bar"><div style={{ width: `${p.valor}%` }} /></div>
                  <b>{p.valor}</b>
                </div>
              ))}
            </div>
          </section>

          {r.consejos.length > 0 && (
            <section>
              <h3>Consejos</h3>
              <ul className="tips">{r.consejos.map((c) => <li key={c}>{c}</li>)}</ul>
            </section>
          )}
        </div>

        <footer className="result-actions">
          <button className="btn ghost" onClick={onMenu}>Volver a misiones</button>
          <button className="btn ghost" onClick={onClose}>Seguir mejorando</button>
          {r.aprobado && nextLabel && <button className="btn primary" onClick={onNext}>{nextLabel} →</button>}
        </footer>
      </div>
    </div>
  )
}
