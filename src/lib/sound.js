// Efectos de sonido del juego.
// Los efectos son archivos WAV creados con earshot (public/sounds). Mientras cargan,
// o si el navegador no puede decodificarlos, suena el sintetizador de respaldo.
const motifs = {
  tap: [510],
  add: [392, 587],
  link: [523, 659, 784],
  accept: [330, 494, 660],
  success: [523, 659, 784, 1047],
  retry: [392, 294],
  remove: [360, 240],
}

const VOLUME = 0.7

let context
let output
const buffers = {}
let enabled = localStorage.getItem('hackcats-sound') !== 'off'

export function soundEnabled() {
  return enabled
}

export function toggleSound() {
  enabled = !enabled
  localStorage.setItem('hackcats-sound', enabled ? 'on' : 'off')
  if (output) output.gain.value = enabled ? VOLUME : 0
  if (enabled) play('link')
  return enabled
}

function loadSamples() {
  const base = import.meta.env?.BASE_URL ?? '/'
  Promise.all(Object.keys(motifs).map(async (cue) => {
    try {
      const response = await fetch(`${base}sounds/${cue}.wav`)
      if (!response.ok) return
      buffers[cue] = await context.decodeAudioData(await response.arrayBuffer())
    } catch {
      // Sin el archivo seguimos con el sintetizador.
    }
  }))
}

function synth(cue) {
  const start = context.currentTime
  const beat = cue === 'success' ? .12 : .065
  motifs[cue].forEach((frequency, i) => {
    const at = start + i * beat
    const note = context.createOscillator()
    const envelope = context.createGain()
    note.type = cue === 'success' ? 'triangle' : 'sine'
    note.frequency.value = frequency
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(.1, at + .009)
    envelope.gain.exponentialRampToValueAtTime(.0001, at + beat * 2.8)
    note.connect(envelope).connect(output)
    note.start(at)
    note.stop(at + beat * 3)
  })
}

export function play(cue) {
  if (!enabled || !window.AudioContext || !motifs[cue]) return
  if (!context) {
    context = new AudioContext()
    output = context.createGain()
    output.gain.value = VOLUME
    output.connect(context.destination)
    loadSamples()
  }
  if (context.state === 'suspended') context.resume().catch(() => {})
  const buffer = buffers[cue]
  if (!buffer) return synth(cue)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.connect(output)
  source.start()
}
