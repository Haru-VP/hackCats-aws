import { useEffect, useState } from 'react'
import SoundButton from './SoundButton.jsx'
import './start.css'

function loadImage(path) {
  const image = new Image()
  image.src = path
  return image.decode()
}

const resources = [
  () => loadImage('/barrio.webp'),
  () => loadImage('/misiones.webp'),
  () => document.fonts.load('800 64px "Baloo 2 Variable"'),
  () => import('./Village.jsx'),
]

export default function StartScreen({ mission, shop, returning, reviewAvailable, onStart, onMenu }) {
  const [loaded, setLoaded] = useState(0)
  useEffect(() => {
    let active = true
    for (const load of resources) {
      const finish = () => {
        if (active) setLoaded(count => count + 1)
      }
      Promise.resolve().then(load).then(finish, finish)
    }
    return () => { active = false }
  }, [])

  const ready = loaded === resources.length
  return (
    <main className="start">
      <header className="status">
        <strong><span className="cube" aria-hidden="true" />HackCats</strong>
        <SoundButton />
      </header>
      <div className="cover">
        <h1>Arquitecto <em>en Apuros</em></h1>
        <p>Construye en la nube y ayuda a los negocios de tu barrio.</p>
        <div className="start-actions">
          {ready ? (
            <button className="start-play" onClick={() => onStart(mission)}>
              <span>{returning ? 'Continuar' : 'Jugar'} ▸</span>
              <small>Nivel {mission.nivel} · {shop}</small>
            </button>
          ) : (
            <div className="preload" role="status">
              <b>Preparando el barrio… {Math.round(loaded / resources.length * 100)}%</b>
              <progress aria-label="Carga del juego" max={resources.length} value={loaded} />
            </div>
          )}
          <button className="choose" onClick={onMenu}>
            {reviewAvailable ? 'Misiones · Repaso disponible' : 'Elegir misión'}
          </button>
        </div>
      </div>
    </main>
  )
}
