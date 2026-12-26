import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { chooseStorage, displayChoice, subscribeStorage } from '@/lib/display-storage'
import { AppLink } from '@/components/navigation/AppLink'

const action = 'min-h-11 rounded-md border border-neutral-500 bg-white px-3 py-2 font-semibold hover:bg-neutral-100'

export function StorageChoices() {
  const choice = useSyncExternalStore(subscribeStorage, displayChoice)
  const [message, setMessage] = useState('')
  const panel = useRef<HTMLDetailsElement>(null)
  const remember = useRef<HTMLInputElement>(null)
  const gpc = 'globalPrivacyControl' in navigator && navigator.globalPrivacyControl === true

  useEffect(() => subscribeStorage(() => setMessage('')), [])

  function save(allow: boolean) {
    const saved = chooseStorage(allow)
    if (panel.current) panel.current.open = false
    if (remember.current) remember.current.checked = allow
    setMessage(saved
      ? allow ? 'Display storage enabled. Saving depends on available browser space.' : 'Saved display settings removed. This tab keeps its current appearance.'
      : 'Your browser blocked this change. It applies only to this tab. Clear site data to remove any earlier choice.')
  }

  return (
    <section aria-label="Cookie and storage choices" className="min-w-0 max-w-2xl text-sm leading-6 text-neutral-800">
      <h2 className="font-semibold">Cookie and storage choices</h2>
      <p>Optional display storage is {choice === 'allow' ? 'on' : 'off'}. No advertising or analytics trackers are enabled.{' '}
        <AppLink className="underline underline-offset-4" to="/privacy">Privacy and cookies</AppLink>
      </p>
      {gpc && <p>Global Privacy Control detected. This template does not sell or share personal data for advertising.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={action} onClick={() => save(true)}>Accept all</button>
        <button type="button" className={action} onClick={() => save(false)}>Reject all</button>
      </div>
      <details ref={panel} onToggle={e => {
        if (e.currentTarget.open && remember.current) remember.current.checked = choice === 'allow'
      }}>
        <summary className="w-fit cursor-pointer py-3 font-semibold underline underline-offset-4">Customize storage</summary>
        <p>We store your choice on this device. Account sessions, demo saves and downloads you request work independently.</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2">
          <input key={choice} type="checkbox" ref={remember} className="size-5 shrink-0" defaultChecked={choice === 'allow'} />
          Remember my display settings on this device
        </label>
        <button className={action} type="button" onClick={() => {
          save(remember.current?.checked ?? false)
          panel.current?.querySelector('summary')?.focus()
        }}>Save choices</button>
      </details>
      <p role="status">{message}</p>
    </section>
  )
}
