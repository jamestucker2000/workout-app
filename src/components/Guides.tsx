import { useState } from 'react'

export const appUrl = () => `${location.origin}${location.pathname}?session=tonight`
export const oneTapUrl = () => appUrl().replace(/^https?:/, 'webapp:')

function CopyRow({ text, label }: { text: string; label: string }) {
  const [state, set] = useState<'idle' | 'ok' | 'no'>('idle')
  const copy = async () => { try { await navigator.clipboard.writeText(text); set('ok') } catch { set('no') } setTimeout(() => set('idle'), 2500) }
  return (
    <div className="mt-2 rounded-2xl bg-ink p-3">
      <p className="select-all break-all text-base text-dim" style={{ WebkitUserSelect: 'all' }}>{text}</p>
      <button type="button" className="btn-soft mt-2 min-h-[48px] text-base" onClick={copy}>{state === 'ok' ? 'Copied' : state === 'no' ? 'Press and hold the link to copy' : label}</button>
    </div>
  )
}
const Steps = ({ items }: { items: string[] }) => (
  <ol className="space-y-3">{items.map((t, i) => <li key={i} className="flex gap-3"><span className="num flex h-8 w-8 flex-none items-center justify-center rounded-full bg-raised font-extrabold">{i + 1}</span><span className="pt-1">{t}</span></li>)}</ol>
)

export const InstallGuide = () => (
  <Steps items={['Open this page in Safari.', 'Tap the Share button (the square with an arrow pointing up).', 'Scroll down and tap Add to Home Screen, then Add.', 'From now on, open it from the new icon. It runs full screen and works offline.']} />
)

export function AlertGuide() {
  return (
    <div className="space-y-7">
      <section>
        <h3 className="mb-1">Reminder (most reliable)</h3>
        <p className="mb-3 text-dim">Pops up at 10 PM, even when your phone is locked. Then tap the workout icon.</p>
        <Steps items={['Open the Reminders app and tap New Reminder.', 'Type: 10 PM workout.', 'Tap Details. Turn on Date and Time, and set the time to 10:00 PM.', 'Set Repeat to Daily, then tap Add.']} />
      </section>
      <section>
        <h3 className="mb-1">One tap to the app (needs a test)</h3>
        <p className="mb-3 text-dim">Opens the app for you at 10 PM. Apple does not document this link, so test it first.</p>
        <Steps items={['Copy the link below.', 'Open the Shortcuts app, tap Automation, then + in the corner.', 'Choose Time of Day. Set 10:00 PM and Daily.', 'Choose Run After Confirmation, so a notification waits for your tap. Tap Next.', 'Tap New Blank Automation, then Add Action. Search for Open URLs and pick it.', 'Paste the link into the URL box. Press the play button to test it, then tap Done.']} />
        <CopyRow text={oneTapUrl()} label="Copy one-tap link" />
        <p className="mt-3 text-base text-dim">If the test opens nothing, delete it and use the reminder. Avoid the normal web link here: it opens Safari, which keeps separate progress.</p>
      </section>
    </div>
  )
}
export const ScreenGuide = () => (
  <p>The app tries to keep your screen on during a workout. If it still dims, go to iPhone Settings, Display &amp; Brightness, Auto-Lock, and choose 5 minutes. Timers stay correct if the phone locks, but no beep can play until you unlock it.</p>
)
