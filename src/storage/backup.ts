import type { AppData } from '../engine/types'
import { parseData } from './store'

export const backupText = (d: AppData) => JSON.stringify({ app: 'tenpm', ...d, active: undefined }, null, 1)
export const backupName = (day: string) => `workout-backup-${day}.json`

export function readBackup(text: string): AppData {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error('This file could not be read as a backup.') }
  return { ...parseData(raw), active: undefined }
}

/** Uses the iPhone share sheet where it can, otherwise a normal download. */
export async function shareBackup(d: AppData, day: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([backupText(d)], backupName(day), { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared' } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url; a.download = file.name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
