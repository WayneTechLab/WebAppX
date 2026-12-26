import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { CircleHelp, ExternalLink, MessageCircle, X } from 'lucide-react'
import { AppLink } from '@/components/navigation/AppLink'
import type { HelpDeskMode } from '@/config/siteControls'

const WebAppXaiPanel = lazy(() => import('./WebAppXaiPanel')
  .then(({ WebAppXaiPanel }) => ({ default: WebAppXaiPanel }))
  .catch(() => ({ default: QuickHelp })))

function QuickHelp() {
  return (
    <div className="my-3 text-sm">
      <p role="status">Chat could not load. Reconnect and refresh to try again.</p>
      {quickAnswers.map(({ question, answer }) => (
        <details key={question} className="py-2">
          <summary className="cursor-pointer font-semibold">{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  )
}

const quickAnswers = [
  {
    question: 'What is this template?',
    answer: 'A Firebase-ready React, TypeScript, and Vite starting point with SYSTEMX setup guidance.',
  },
  {
    question: 'Where do I start?',
    answer: 'Open the docs page, then follow the SYSTEMX guided setup process before connecting production services.',
  },
  {
    question: 'Can I get project help?',
    answer: 'Use the contact route for a human handoff. A generated project can connect this panel to an approved support workflow later.',
  },
]

export function HelpDeskChat({ mode }: { mode: HelpDeskMode }) {
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  function dismiss() {
    setOpen(false)
    toggleRef.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus({ preventScroll: true })
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) dismiss()
    }
    document.addEventListener('mousedown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  if (mode === 'off') return null

  return (
    <div
      ref={panelRef}
      className={`fixed bottom-3 left-3 sm:bottom-4 sm:left-4 ${open ? 'z-[73]' : 'z-40'}`}
      data-wtl-control="help-desk"
      {...(import.meta.env.DEV
        ? {
            'data-systemx-component': 'Help Desk',
            'data-systemx-source': 'src/components/shell/HelpDeskChat.tsx',
            'data-systemx-reusable': 'shell',
          }
        : {})}
    >
      {open && (
        <section
          id="wtl-help-desk-panel"
          aria-label="Self-service help desk"
          className="mb-2 max-h-[calc(100dvh-5rem)] w-[min(32rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl sm:p-4"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-neutral-950 text-white">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-neutral-950">Help desk</h2>
                <p className="mt-0.5 hidden text-sm text-neutral-600 sm:block">Search the docs or chat on this device.</p>
              </div>
            </div>
            <button
              type="button"
              ref={closeRef}
              onClick={dismiss}
              aria-label="Close help desk"
              className="grid min-h-10 min-w-10 place-items-center rounded-full text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <Suspense fallback={<p role="status" className="my-3 text-sm">Loading help…</p>}>
            <WebAppXaiPanel quickAnswers={quickAnswers} closeHelp={() => setOpen(false)} />
          </Suspense>

          <div className="mt-2 flex items-center border-t border-neutral-200 pt-1">
            <AppLink
              to="/contact"
              onClick={() => setOpen(false)}
              className="inline-flex min-h-10 items-center gap-2 rounded-md px-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              Contact support <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </AppLink>
          </div>
        </section>
      )}

      <button
        type="button"
        ref={toggleRef}
        aria-controls="wtl-help-desk-panel"
        aria-expanded={open}
        aria-label={open ? 'Close help desk' : 'Open help desk'}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-neutral-950 px-3 text-sm font-semibold text-white shadow-lg transition hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
      >
        <CircleHelp className="h-5 w-5" aria-hidden="true" />
        <span>Help</span>
      </button>
    </div>
  )
}
