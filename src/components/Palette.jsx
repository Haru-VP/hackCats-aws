import { CATEGORIES, SERVICES } from '../data/services.js'

export default function Palette({ onAdd }) {
  return (
    <aside className="palette">
      <h2>Servicios</h2>
      {Object.entries(CATEGORIES).map(([catId, cat]) => (
        <section key={catId}>
          <h3 style={{ color: `var(--cat-${catId}, ${cat.color})` }}>{cat.label}</h3>
          {SERVICES.filter((s) => s.category === catId).map((s) => (
            <button
              key={s.id}
              className="palette-item"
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
