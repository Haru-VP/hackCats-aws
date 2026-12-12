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

export default function ResultPanel({ result, pendingStep, hasNext, nextLabel, onClose, onMenu, onNext }) {
  const r = result
  return (
    <div className="overlay" onClick={onClose}>
      <div className="result" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Resultado">
        <header className={`result-head ${r.aprobado ? 'pass' : 'retry'}`}>
          <div className="stars">{[1, 2, 3].map((i) => <span key={i} className={i <= r.estrellas ? 'on' : ''}>★</span>)}</div>
          <div className="score">{r.score}<small>/100</small></div>
          <p>{r.aprobado ? '¡Puntuación aprobada!' : 'Al cliente todavía le preocupan algunas cosas.'}</p>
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
            </section>
          )}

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
          {r.aprobado && hasNext && <button className="btn primary" onClick={onNext}>{nextLabel} →</button>}
        </footer>
      </div>
    </div>
  )
}
