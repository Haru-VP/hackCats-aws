const motifs = {
  tap: [510],
  add: [392, 587],
  link: [523, 659, 784],
  accept: [330, 494, 660],
  success: [523, 659, 784, 1047],
  retry: [392, 294],
  remove: [360, 240],
}

let context
let output
let enabled = localStorage.getItem('hackcats-sound') !== 'off'

export function soundEnabled() {
  return enabled
}

export function toggleSound() {
  enabled = !enabled
  localStorage.setItem('hackcats-sound', enabled ? 'on' : 'off')
  if (output) output.gain.value = enabled ? 1 : 0
  if (enabled) play('link')
  return enabled
}

export function play(cue) {
  if (!enabled || !window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    output = context.createGain()
    output.connect(context.destination)
  }
  if (context.state === 'suspended') context.resume().catch(() => {})
  const start = context.currentTime
  const beat = cue === 'success' ? .12 : .065
  motifs[cue].forEach((frequency, i) => {
    const at = start + i * beat
    const note = context.createOscillator()
    const envelope = context.createGain()
    note.type = cue === 'success' ? 'triangle' : 'sine'
    note.frequency.value = frequency
    envelope.gain.setValueAtTime(0, at)
    envelope.gain.linearRampToValueAtTime(.075, at + .009)
    envelope.gain.exponentialRampToValueAtTime(.0001, at + beat * 2.8)
    note.connect(envelope).connect(output)
    note.start(at)
    note.stop(at + beat * 3)
  })
}
