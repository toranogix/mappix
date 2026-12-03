
const SOUND_KEY = 'mappix-sound'

export function getSoundEnabled(): boolean {
  return localStorage.getItem(SOUND_KEY) !== 'off'
}

export function setSoundEnabled(on: boolean) {
  localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
}

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, start: number, duration: number, type: OscillatorType, gain = 0.12) {
  const ac = audio()
  if (!ac) return
  const t0 = ac.currentTime + start
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(g).connect(ac.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

function vibrate(pattern: number | number[]) {
  if ('vibrate' in navigator) navigator.vibrate(pattern)
}

export function unlockAudio() {
  if (getSoundEnabled()) audio()
}

export function playCorrect(streak: number) {
  vibrate(20)
  if (!getSoundEnabled()) return
  const step = Math.min(streak - 1, 7)
  const base = 520 * Math.pow(2, step / 12)
  tone(base, 0, 0.12, 'triangle')
  tone(base * 1.5, 0.07, 0.16, 'triangle')
}

export function playComboUp() {
  vibrate([20, 40, 20])
  if (!getSoundEnabled()) return
  ;[660, 830, 990, 1320].forEach((f, i) => tone(f, i * 0.06, 0.14, 'square', 0.06))
}

export function playWrong() {
  vibrate([60, 30, 60])
  if (!getSoundEnabled()) return
  tone(180, 0, 0.22, 'sawtooth', 0.08)
  tone(140, 0.08, 0.24, 'sawtooth', 0.08)
}

export function playSkip() {
  if (!getSoundEnabled()) return
  tone(300, 0, 0.1, 'sine', 0.06)
}
