import { useEffect, useRef, useState } from 'react'

interface InstallPrompt extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallApp() {
  const summary = useRef<HTMLElement>(null)
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!import.meta.env.PROD || !window.isSecureContext) return
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {
        console.warn('WebAppX could not enable the offline notice. Online pages are still available.')
      })
    }

    function available(event: Event) {
      if (!('prompt' in event) || typeof event.prompt !== 'function') return
      event.preventDefault()
      setPrompt(event as InstallPrompt)
      setMessage('')
    }
    function installed() {
      setPrompt(null)
      setMessage('WebAppX has been installed.')
    }
    window.addEventListener('beforeinstallprompt', available)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('beforeinstallprompt', available)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  if (!import.meta.env.PROD || !window.isSecureContext || window.matchMedia('(display-mode: standalone)').matches) {
    return null
  }

  async function install() {
    if (!prompt) return
    summary.current?.focus()
    setPrompt(null)
    try {
      const choice = await prompt.prompt()
      if (choice.outcome === 'dismissed') setMessage('Installation canceled.')
    } catch {
      setMessage('Try installing from your browser menu instead.')
    }
  }

  return (
    <details className="max-w-md text-left text-sm leading-6 text-neutral-800">
      <summary ref={summary} className="min-h-11 cursor-pointer py-2.5 font-semibold">Install app</summary>
      <p>Open WebAppX from your device. Pages still need a connection.</p>
      {prompt && (
        <button type="button" onClick={install} className="my-2 min-h-11 rounded-md bg-neutral-950 px-4 py-2 font-semibold text-white">
          Install WebAppX
        </button>
      )}
      <p role="status">{message}</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>On iPhone or iPad, open Safari, tap Share and select Add to Home Screen.</li>
        <li>On Mac, choose File → Add to Dock in Safari if available.</li>
        <li>In Chrome or Edge, look for the install option in the browser menu.</li>
      </ul>
    </details>
  )
}
