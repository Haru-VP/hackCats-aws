import { useEffect, useRef, useState } from 'react'
import { createVillage } from './villageScene.js'
import './village.css'
import SoundButton from './SoundButton.jsx'
import { play } from '../lib/sound.js'

export default function Village({ mission, onExit, onWork, victory, onNext }) {
  const store = mission.id === 'tienda'
  const person = store ? 'Andrés' : 'Doña Rosa'
  const shop = store ? 'Paso Firme' : 'Panadería La Espiga'
  const canvas = useRef(null)
  const scene = useRef(null)
  const [step, setStep] = useState(() => {
    if (victory) return 'celebrate'
    if (store) return 'client'
    return localStorage.getItem('espiga-tutorial') ? 'client' : 'walk'
  })
  const [celebrated, setCelebrated] = useState(false)
  const [near, setNear] = useState(false)
  const [answer, setAnswer] = useState('')
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    try {
      scene.current = createVillage(canvas.current, setNear, onWork, () => {
        setCelebrated(true)
        play('success')
      }, store)
    } catch (error) {
      console.error(error)
      const fallback = requestAnimationFrame(() => setFailed(true))
      return () => cancelAnimationFrame(fallback)
    }
    return () => scene.current?.dispose()
  }, [onWork, store])

  useEffect(() => {
    scene.current?.setStep(step)
  }, [step])

  useEffect(() => {
    if (!near) return
    function interact(event) {
      if (event.code !== 'KeyE' || event.repeat) return
      if (step === 'walk') setStep('lesson')
      if (step === 'client') setStep('talk')
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [step, near])

  function finishLesson() {
    localStorage.setItem('espiga-tutorial', 'done')
    setStep('client')
  }

  const walking = step === 'walk' || step === 'client'
  const tutorial = step === 'walk' || step === 'lesson'
  return (
    <main className={`village ${step}`}>
      <canvas ref={canvas} aria-label={victory ? 'Doña Rosa celebra tu solución' : `${shop}. Camina con WASD, las flechas o tocando el suelo.`} />
      <header>
        <button className="btn" onClick={onExit}>← Misiones</button>
        <SoundButton />
        {walking && !store && <button className="btn" onClick={() => {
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
          <p>{mission.historia}</p>
          <button className="btn primary" onClick={onWork}>Aceptar misión · {shop}</button>
        </section>
      ) : walking ? (
        <section className="quest" aria-live="polite">
          <small>{tutorial ? 'Tutorial · Tu primer encargo' : `Misión ${mission.nivel} · ${shop}`}</small>
          {near ? <button className="btn primary" onClick={() => setStep(tutorial ? 'lesson' : 'talk')}>
            {tutorial ? 'Abrir sobre' : `Hablar con ${person}`} <kbd>E</kbd>
          </button> : <>
            <h2>{tutorial ? 'Ve al sobre del suelo' : `Acércate a ${person}`}</h2>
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
          <small>{person} · {shop}</small>
          {store ? <>
            <h2>¡Se me pierden los pedidos!</h2>
            <p>Anoto los pedidos de WhatsApp en un cuaderno. En quincena llegan tantos que se me pasan algunos. ¿Me ayudas a crear una web que reciba cada pedido, lo guarde y envíe un correo de confirmación? Tengo <b>{mission.presupuesto} USD al mes</b>.</p>
          </> : <>
            <h2>¡En diciembre se me cae la página!</h2>
            <p>Todos entran a ver los roscones a la vez. ¿Me ayudas a publicar el menú y las fotos sin que se caiga la web? Tengo <b>{mission.presupuesto} USD al mes</b> y no sé administrar servidores.</p>
          </>}
          <div className="choices">
            <button className="btn ghost" onClick={() => setStep('client')}>Ahora no</button>
            <button className="btn primary" onClick={() => {
              play('accept')
              setStep('work')
            }}>Aceptar misión →</button>
          </div>
        </section>
      ) : <p className="quest">Preparando tu computadora…</p>}
    </main>
  )
}
