import { useState } from 'react'
import { soundEnabled, toggleSound } from '../lib/sound.js'

export default function SoundButton() {
  const [enabled, setEnabled] = useState(soundEnabled)
  return (
    <button className="btn sound" aria-label="Sonido" aria-pressed={enabled}
      title={enabled ? 'Silenciar' : 'Activar sonido'} onClick={() => setEnabled(toggleSound())}>
      {enabled ? '🔊' : '🔇'}
    </button>
  )
}
