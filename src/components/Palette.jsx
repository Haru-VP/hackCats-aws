import { useState } from 'react'
import { CATEGORIES, SERVICES } from '../data/services.js'

export default function Palette({ onAdd, mission, suggested }) {
  const [all, setAll] = useState(false)
  const relevant = new Set([...mission.requisitos, ...mission.bonus].flatMap(r => r.anyOf))
  const visible = SERVICES.filter(s => all || relevant.has(s.id))
  return (
    <aside className="palette">
      <h2>Servicios AWS</h2>
      <button className="btn catalog" onClick={() => setAll(!all)}>
        {all ? 'Ver sugeridos' : 'Ver todos (' + SERVICES.length + ')'}
      </button>
      {Object.entries(CATEGORIES).filter(([id]) => visible.some(s => s.category === id)).map(([catId, cat]) => (
        <section key={catId}>
          <h3 style={{ color: `var(--cat-${catId}, ${cat.color})` }}>{cat.label}</h3>
          {visible.filter((s) => s.category === catId).map((s) => (
            <button
              key={s.id}
              className={`palette-item ${suggested === s.id ? 'suggested' : ''}`}
              style={{ '--c': `var(--cat-${catId}, ${cat.color})` }}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/plain', s.id)}
              onClick={() => onAdd(s.id)}
              title={s.desc}
            >
              <span className="node-badge">{s.abbr}</span>
              <span className="palette-text">
                <span className="palette-name">{s.name}</span>
                <span className="palette-desc">{s.desc}</span>
              </span>
              <span className="palette-cost">~${s.cost}</span>
            </button>
          ))}
        </section>
      ))}
      <p className="palette-note">Costos: estimación educativa en USD/mes para un negocio pequeño.</p>
    </aside>
  )
}
