import { useRef, useState } from 'react'
import { evaluate } from '../lib/mentor.js'
import { evaluateLocal } from '../lib/evaluate.js'
import { simulate } from '../lib/traffic.js'
import { play } from '../lib/sound.js'

function clue(mission, nodes, edges, trial, event) {
  if (!nodes.length) return 'Empieza por la persona que usará el sistema. ¿Desde dónde verá el menú, hará su pedido o reservará su cita?'
  const local = evaluateLocal(mission, nodes, edges)
  if (local.costo > local.presupuesto) return 'Superaste el presupuesto. Revisa las piezas más caras y las que cumplen la misma función.'
  const trace = trial ?? simulate(mission, nodes, edges, event)
  if (!trace.delivered) return trace.message
  return 'El recorrido funciona. ¿Puedes explicar qué pasaría si quitaras una de las piezas?'
}

export default function Mentor({ mission, nodes, edges, trial, event }) {
  const dialog = useRef(null)
  const request = useRef(0)
  const [advice, setAdvice] = useState('')
  const [tip, setTip] = useState('')
  const [loading, setLoading] = useState(false)

  async function ask() {
    const id = ++request.current
    setLoading(true)
    const response = await evaluate(mission, nodes, edges)
    if (request.current !== id) return
    setLoading(false)
    setAdvice(typeof response.mentor === 'string' && response.mentor.trim()
      ? response.mentor : 'El mentor no está disponible ahora. Puedes seguir con mi pista local.')
  }

  return <>
    <button className="btn ask-cat" onClick={() => {
      play('tap')
      setTip(clue(mission, nodes, edges, trial, event))
      setAdvice('')
      setLoading(false)
      dialog.current.showModal()
    }}>
      <span aria-hidden="true" className="cat-face">•ᴗ•</span> Miso
    </button>
    <dialog className="brief" ref={dialog} onClose={() => { request.current++ }} aria-label="Consejo de Miso">
      <h2 className="brief-client">Miso · Tu compañero</h2>
      <p>{tip}</p>
      {advice && <p className="mentor" aria-live="polite">{advice}</p>}
      <div className="mentor-actions">
        {import.meta.env.VITE_API_URL && nodes.length > 0 &&
          <button className="btn" onClick={ask} disabled={loading}>{loading ? 'Consultando…' : 'Consultar mentor IA'}</button>}
        <button className="btn primary" onClick={() => dialog.current.close()}>Volver al tablero</button>
      </div>
    </dialog>
  </>
}
