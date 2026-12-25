const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
export const isIOS = /iPhone|iPad|iPod/.test(ua)
export const iosVersion = (): number => {
  // Home Screen apps leave out "Version/", so fall back to the OS number
  const m = ua.match(/OS (\d+)[_.](\d+)/)
  return m ? +m[1] + +m[2] / 100 : 0
}
export const isStandalone = () =>
  (navigator as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: standalone)').matches
export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches
