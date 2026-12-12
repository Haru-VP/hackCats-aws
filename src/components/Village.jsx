import { useEffect, useRef, useState } from 'react'
import { createVillage } from './villageScene.js'
import './village.css'

const objectives = {
  walk: 'Ve al sobre del suelo',
  bakery: 'Acércate a Doña Rosa',
  work: 'Preparando tu computadora…',
}

export default function Village({ onExit, onWork, victory, onNext }) {
  const canvas = useRef(null)
  const scene = useRef(null)
  const [step, setStep] = useState(() => {
    if (victory) return 'celebrate'
    return localStorage.getItem('espiga-tutorial') ? 'bakery' : 'walk'
  })
  const [celebrated, setCelebrated] = useState(false)
  const [near, setNear] = useState(false)
  const [answer, setAnswer] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    try {
      scene.current = createVillage(canvas.current, setNear, onWork, () => setCelebrated(true))
    } catch (error) {
      console.error(error)
      const fallback = requestAnimationFrame(() => setFailed(true))
      return () => cancelAnimationFrame(fallback)
    }
    return () => scene.current?.dispose()
  }, [onWork])

  useEffect(() => {
    scene.current?.setStep(step)
  }, [step])

  useEffect(() => {
    if (!near) return
    function interact(event) {
      if (event.code !== 'KeyE' || event.repeat) return
      if (step === 'walk') setStep('lesson')
      if (step === 'bakery') setStep('talk')
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [step, near])

  function finishLesson() {
    localStorage.setItem('espiga-tutorial', 'done')
    setStep('bakery')
  }

  const walking = step === 'walk' || step === 'bakery'
  const tutorial = step === 'walk' || step === 'lesson'
  return (
    <main className={`village ${step}`}>
      <canvas ref={canvas} aria-label={victory ? 'Doña Rosa celebra tu solución' : 'Plaza de La Espiga. Camina con WASD, las flechas o tocando el suelo.'} />
      <header>
        <button className="btn" onClick={onExit}>← Misiones</button>
        {walking && <button className="btn" onClick={() => {
          setAnswer('')
          if (tutorial) finishLesson()
          else setStep('walk')
        }}>{tutorial ? 'Saltar tutorial' : 'Repetir tutorial'}</button>}
      </header>
      {victory ? (
        (celebrated || failed) && <section className="dialogue victory" aria-live="polite">
          <small>Doña Rosa · Misión cumplida</small>
          <div className="stars" aria-label={`${victory.estrellas} de 3 estrellas`}>
            {[1, 2, 3].map(i => <span key={i} className={i <= victory.estrellas ? 'on' : ''}>★</span>)}
          </div>
          <h2>¡Lo logramos!</h2>
          <p>¡Gracias por ayudarme con la web! Te guardé un roscón. Andrés, el de la tienda de tenis, también necesita tu ayuda.</p>
          <button className="btn primary" onClick={onNext}>Misión 2 · Paso Firme →</button>
        </section>
      ) : failed ? (
        <section className="dialogue">
          <p>Tu navegador no pudo abrir la plaza 3D.</p>
          <button className="btn primary" onClick={onWork}>Ir al tablero de La Espiga</button>
        </section>
      ) : walking ? (
        <section className="quest" aria-live="polite">
          <small>{tutorial ? 'Tutorial · Tu primer encargo' : 'Misión 1 · Panadería La Espiga'}</small>
          {near ? <button className="btn primary" onClick={() => setStep(tutorial ? 'lesson' : 'talk')}>
            {tutorial ? 'Abrir sobre' : 'Hablar con Doña Rosa'} <kbd>E</kbd>
          </button> : <>
            <h2>{objectives[step]}</h2>
            <p>Toca el suelo o usa WASD y las flechas para caminar.</p>
          </>}
        </section>
      ) : step === 'lesson' ? (
        <section className="dialogue">
          <small>Tutorial · Una foto para el barrio</small>
          <h2>¿Dónde guardarías la foto de la plaza?</h2>
          <p>El periódico quiere mostrarla en su web. Elige el servicio que guarda archivos.</p>
          <div className="choices">
            <button className="btn" onClick={() => setAnswer('lambda')}>Lambda · Ejecutar código</button>
            <button className="btn" onClick={() => setAnswer('s3')}>S3 · Guardar objetos</button>
          </div>
          {answer === 'lambda' && <p>Lambda podría reducir el tamaño de la foto. Para conservarla, busca almacenamiento.</p>}
          {answer === 's3' && <>
            <p>¡Exacto! En S3, cada archivo es un objeto. También puedes guardar ahí fotos de productos.</p>
            <button className="btn primary" onClick={finishLesson}>Buscar a Doña Rosa →</button>
          </>}
        </section>
      ) : step === 'talk' ? (
        <section className="dialogue">
          <small>Doña Rosa · Panadería La Espiga</small>
          <h2>¡En diciembre se me cae la página!</h2>
          <p>Todos entran a ver los roscones a la vez. ¿Me ayudas a publicar el menú y las fotos sin que se caiga la web? Tengo <b>5 USD al mes</b> y no sé administrar servidores.</p>
          <div className="choices">
            <button className="btn ghost" onClick={() => setStep('bakery')}>Ahora no</button>
            <button className="btn primary" onClick={() => setStep('work')}>Aceptar misión →</button>
          </div>
        </section>
      ) : <p className="quest">{objectives.work}</p>}
    </main>
  )
}
