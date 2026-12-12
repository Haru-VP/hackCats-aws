import { useEffect, useRef } from 'react'
import { CATEGORIES, SERVICE_BY_ID } from '../data/services.js'
import { play } from '../lib/sound.js'

import { NODE_W, NODE_H, overlaps } from '../lib/layout.js'

const center = (n) => ({ x: n.x + NODE_W / 2, y: n.y + NODE_H / 2 })

// Recorta la línea en el borde del nodo para que la flecha se vea.
function edgePoints(a, b) {
  const p = center(a)
  const q = center(b)
  const dx = q.x - p.x
  const dy = q.y - p.y
  const t = Math.min(
    Math.abs(dx) > 0 ? NODE_W / 2 / Math.abs(dx) : Infinity,
    Math.abs(dy) > 0 ? NODE_H / 2 / Math.abs(dy) : Infinity,
  )
  const clip = Math.min(t, 0.5)
  return { x1: p.x + dx * clip, y1: p.y + dy * clip, x2: q.x - dx * clip, y2: q.y - dy * clip }
}

export default function Board({ nodes, setNodes, edges, setEdges, selected, setSelected, onAdd, onEdit, guide, trial }) {
  const boardRef = useRef(null)
  const drag = useRef(null)
  const target = useRef(null)
  useEffect(() => {
    target.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [guide.target, nodes.length])

  // Borrar el nodo seleccionado con Supr/Retroceso.
  useEffect(() => {
    const onKey = (e) => {
      if (!selected || !['Delete', 'Backspace'].includes(e.key)) return
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return
      removeNode(selected)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function removeNode(uid) {
    onEdit()
    play('remove')
    setNodes((ns) => ns.filter((n) => n.uid !== uid))
    setEdges((es) => es.filter((e) => e.from !== uid && e.to !== uid))
    setSelected(null)
  }

  function removeEdge(edge) {
    onEdit()
    play('remove')
    setEdges(es => es.filter(x => x !== edge))
  }

  function clickNode(uid) {
    if (selected && selected !== uid) {
      const exists = edges.find(
        (e) => (e.from === selected && e.to === uid) || (e.from === uid && e.to === selected),
      )
      if (!exists) {
        onEdit()
        play('link')
        const reverse = guide.pair?.[1] === selected && guide.pair[0] === uid
        const edge = reverse ? { from: uid, to: selected } : { from: selected, to: uid }
        setEdges(es => [...es, edge])
      }
      setSelected(null)
    } else {
      play('tap')
      setSelected(selected === uid ? null : uid)
    }
  }

  function onPointerDown(e, node) {
    if (e.button !== 0 || !e.isPrimary) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { uid: node.uid, sx: e.clientX, sy: e.clientY, ox: node.x, oy: node.y, moved: false }
  }

  function onPointerMove(e) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx
    const dy = e.clientY - d.sy
    if (!d.moved && Math.hypot(dx, dy) < 4) return
    d.moved = true
    const board = boardRef.current
    const maxX = board.scrollWidth - NODE_W - 16
    const maxY = board.scrollHeight - NODE_H - 36
    setNodes((ns) =>
      ns.map((n) =>
        n.uid === d.uid
          ? { ...n, x: Math.max(16, Math.min(maxX, d.ox + dx)), y: Math.max(36, Math.min(maxY, d.oy + dy)) }
          : n,
      ),
    )
  }

  function endDrag(cancelled = false) {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved && !cancelled) clickNode(d.uid)
    if (d.moved) {
      onEdit()
      setNodes(ns => {
        const moved = ns.find(n => n.uid === d.uid)
        if (!moved || (!cancelled && !overlaps(ns, moved))) return ns
        return ns.map(n => n.uid === d.uid ? { ...n, x: d.ox, y: d.oy } : n)
      })
    }
  }

  function onDrop(e) {
    e.preventDefault()
    const serviceId = e.dataTransfer.getData('text/plain')
    if (!Object.hasOwn(SERVICE_BY_ID, serviceId)) return
    const rect = boardRef.current.getBoundingClientRect()
    onAdd(serviceId, {
      x: Math.max(16, e.clientX - rect.left + boardRef.current.scrollLeft - NODE_W / 2),
      y: Math.max(36, e.clientY - rect.top + boardRef.current.scrollTop - NODE_H / 2),
    })
  }

  const byUid = Object.fromEntries(nodes.map((n) => [n.uid, n]))
  const preview = guide.pair?.map(uid => byUid[uid])

  return (
    <div
      className="board"
      ref={boardRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      onPointerDown={() => setSelected(null)}
    >
      <div className="board-surface" style={{
        width: Math.max(0, ...nodes.map(n => n.x + NODE_W + 16)),
        height: Math.max(0, ...nodes.map(n => n.y + NODE_H + 36)),
      }}>
        <svg className="edges" width="100%" height="100%">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--cyan)" />
            </marker>
          </defs>
          {preview && <line className="preview-link" {...edgePoints(...preview)} />}
          {edges.map((e) => {
            const a = byUid[e.from]
            const b = byUid[e.to]
            if (!a || !b) return null
            const p = edgePoints(a, b)
            return (
              <g key={`${e.from}-${e.to}`} className="edge" role="button" tabIndex={0}
                aria-label={`Quitar conexión entre ${SERVICE_BY_ID[a.serviceId].name} y ${SERVICE_BY_ID[b.serviceId].name}`}
                onPointerDown={ev => ev.stopPropagation()}
                onClick={() => removeEdge(e)}
                onKeyDown={event => {
                  if (!['Enter', ' ', 'Delete', 'Backspace'].includes(event.key)) return
                  event.preventDefault()
                  event.stopPropagation()
                  removeEdge(e)
                }}>
                <title>Clic para borrar la conexión</title>
                <line {...p} className="edge-hit" />
                <line {...p} className="edge-line" markerEnd="url(#arrow)" />
              </g>
            )
          })}
          {trial && <g key={trial.id} className="packets" pointerEvents="none">
            {trial.route.map(([from, to], i) => {
              const { x1, y1, x2, y2 } = edgePoints(byUid[from], byUid[to])
              return <g key={i}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ok)" strokeWidth="3" />
                {[0, 1, 2].map(round => <circle key={round} cx={x1} cy={y1} r="6" style={{
                  '--dx': (x2 - x1) + 'px', '--dy': (y2 - y1) + 'px',
                  animationDelay: (i * .54 + round * (trial.route.length * .54 + .6)) + 's',
                }} />)}
              </g>
            })}
          </g>}
        </svg>

        {nodes.map((n) => {
          const s = SERVICE_BY_ID[n.serviceId]
          const color = `var(--cat-${s.category}, ${CATEGORIES[s.category].color})`
          const isSel = selected === n.uid
          const suggested = guide.target === n.uid
          return (
            <div
              key={n.uid}
              ref={(guide.target ? suggested : n === nodes.at(-1)) ? target : null}
              className={`node${isSel ? ' selected' : ''}${selected && !isSel ? ' connectable' : ''}${suggested ? ' suggested' : ''}${trial?.stop === n.uid ? ' stopped' : ''}${trial?.origin === n.uid ? ' serving' : ''}`}
              style={{ left: n.x, top: n.y, width: NODE_W, height: NODE_H, '--c': color }}
              onPointerDown={(e) => onPointerDown(e, n)}
              onPointerMove={onPointerMove}
              onPointerUp={() => endDrag()}
              onPointerCancel={() => endDrag(true)}
              title={s.desc}
            >
              <button className="node-content" aria-pressed={isSel}
                onClick={event => { if (event.detail === 0) clickNode(n.uid) }}>
                {trial?.stop === n.uid ? <span className="node-tip">¡Se detuvo!</span> :
                  suggested && <span className="node-tip">{isSel ? 'Soltar' : selected ? '2 · Conectar' : '1 · Pulsa aquí'}</span>}
                <span className="node-badge">{s.abbr}</span>
                <span className="node-name">{s.name}</span>
              </button>
              {isSel && (
                <button className="node-del" title="Quitar servicio"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => removeNode(n.uid)}>✕</button>
              )}
            </div>
          )
        })}

        {nodes.length === 0 && (
          <div className="board-empty">
            <strong>¿Cómo se conectan?</strong>
            <div className="demo"><span>1 · Origen</span> → <span>2 · Destino</span></div>
            <p>Añade dos servicios. Pulsa uno y después el otro.<br />Para borrar el enlace, pulsa la flecha.</p>
          </div>
        )}
      </div>
    </div>
  )
}
