import media from 'nosleep.js/src/media.js'
import { iosVersion, isIOS, isStandalone } from './device'

let lock: { release(): Promise<void> } | null = null
let video: HTMLVideoElement | null = null
let wanted = false

// Home Screen apps before iOS 18.4 accept the built-in lock but ignore it
const nativeWorks = () => 'wakeLock' in navigator && !(isIOS && isStandalone() && iosVersion() < 18.04)

async function acquire() {
  if (!wanted || document.visibilityState !== 'visible') return
  if (nativeWorks()) {
    try { lock = await navigator.wakeLock.request('screen') } catch { /* low power mode refuses */ }
    return
  }
  if (!video) {
    video = document.createElement('video')
    video.setAttribute('playsinline', '')
    video.setAttribute('title', 'Keeps the screen on')
    video.src = media.mp4
    // Seeking instead of looping is what stops iPhones from dimming (the NoSleep.js method)
    video.addEventListener('timeupdate', () => { if (video && video.currentTime > 0.5) video.currentTime = Math.random() * 0.4 })
  }
  try { await video.play() } catch { /* Auto-Lock guide covers this */ }
}
/** Call from a tap. */
export function keepAwake(on: boolean) {
  wanted = on
  if (on) void acquire()
  else { void lock?.release().catch(() => {}); lock = null; video?.pause() }
}
document.addEventListener('visibilitychange', () => void acquire())
