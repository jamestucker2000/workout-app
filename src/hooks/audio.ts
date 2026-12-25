/** Beeps made in code, so there are no sound files to load. */
let ctx: AudioContext | null = null
type AudioNav = Navigator & { audioSession?: { type: string } }

/** Must run inside a tap: iPhones keep sound locked until then. */
export function unlockAudio(overrideSilent: boolean) {
  try {
    const session = (navigator as AudioNav).audioSession
    // 'playback' ignores the silent switch but can pause your music
    if (session) session.type = overrideSilent ? 'playback' : 'ambient'
    const AC = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    if (ctx.state !== 'running') void ctx.resume()
  } catch { /* the screen flash still works */ }
}

function tone(freq: number, at: number, length: number, gain = 0.25) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015)
  g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(ctx.destination)
  o.start(t); o.stop(t + length + 0.02)
}
export type Cue = 'tick' | 'go' | 'done' | 'finish'
export function cue(kind: Cue, sound = true) {
  if (sound && ctx) {
    if (ctx.state !== 'running') void ctx.resume()
    if (kind === 'tick') tone(520, 0, 0.09, 0.14)
    if (kind === 'go') { tone(660, 0, 0.14); tone(880, 0.16, 0.26) }
    if (kind === 'done') tone(740, 0, 0.12, 0.16)
    if (kind === 'finish') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.32, 0.2))
  }
  // Works on Android. iPhones ignore it, so the screen flash carries the cue there.
  if (kind !== 'tick') navigator.vibrate?.(kind === 'go' ? [120, 60, 120] : 60)
}
