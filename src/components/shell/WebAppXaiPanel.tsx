import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import type { User } from 'firebase/auth'
import { createPilotWorker } from '@waynetechlab/webappxai'
import { useFirebaseAuth } from '@/auth/useFirebaseAuth'
import { auth } from '@/config/firebase'
import { findHelpDeskAnswer } from '@/webappxai/faq'
import { AppLink } from '@/components/navigation/AppLink'

type Message = { role: 'user' | 'assistant'; content: string; parent?: number; faq?: true; sources?: { path: string; url: string }[] }
type QuickAnswer = { question: string; answer: string }
type Phase = 'idle' | 'loading' | 'ready' | 'generating' | 'stopping' | 'deleting'
type Session = { controller: AbortController; worker?: Worker }
type WorkerReply =
  | { type: 'ready' }
  | { type: 'chunk' | 'done'; text: string; stopped?: boolean }
  | { type: 'error'; message: string }

const button = 'inline-flex min-h-10 items-center justify-center rounded-lg border border-neutral-300 bg-white px-3 text-sm font-semibold text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50'
const primaryButton = 'inline-flex min-h-10 items-center justify-center rounded-lg bg-neutral-950 px-3 text-sm font-semibold text-white hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50'
const secondaryButton = 'min-h-10 rounded px-1 text-sm text-neutral-700 underline underline-offset-2 focus-visible:outline-2 disabled:opacity-50'

function release(sessionRef: RefObject<Session | null>) {
  const session = sessionRef.current
  sessionRef.current = null
  session?.controller.abort()
  session?.worker?.terminate()
}

async function loadWasm(signal: AbortSignal) {
  const response = await fetch('/webappxai/runtime/ort-wasm-simd-threaded.wasm', {
    mode: 'same-origin', redirect: 'error', signal,
  })
  if (!response.ok) throw new Error('Runtime unavailable')
  return response.arrayBuffer()
}

function PilotChat({ user, canLoad, quickAnswers, access }: { user?: User; canLoad: boolean; quickAnswers: QuickAnswer[]; access: React.ReactNode }) {
  const sessionRef = useRef<Session | null>(null)
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [prompt, setPrompt] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [partial, setPartial] = useState('')
  const [replyTo, setReplyTo] = useState<number>()
  const pendingQuestion = useRef<number | undefined>(undefined)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const streaming = phase === 'generating' || phase === 'stopping'
  const loaded = phase === 'ready' || streaming

  useEffect(() => () => release(sessionRef), [])

  useEffect(() => {
    const log = logRef.current
    if (log && followLatest.current) log.scrollTop = log.scrollHeight
  }, [messages, partial])

  function isCurrent(session: Session) {
    return sessionRef.current === session && (!user || auth?.currentUser?.uid === user.uid)
  }

  function clearChat() {
    setMessages([])
    setReplyTo(undefined)
    pendingQuestion.current = undefined
    setPartial('')
    setPrompt('')
  }

  function unload(notice: string) {
    release(sessionRef)
    clearChat()
    setPhase('idle')
    setStatus(notice)
  }

  async function loadModel() {
    if (!canLoad || sessionRef.current || (user && auth?.currentUser?.uid !== user.uid)) return
    if (!window.isSecureContext || !window.crypto.subtle || typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      setStatus('This browser needs a secure connection, Web Workers and WebAssembly to run the pilot.')
      return
    }
    const session: Session = { controller: new AbortController() }
    sessionRef.current = session
    setPhase('loading')
    setStatus('Loading and verifying the model…')
    try {
      const { loadPilotAssets, loadGuestPilotAssets } = await import('@/webappxai/assets')
      if (!isCurrent(session)) return
      const [{ model, tokenizer }, wasm] = await Promise.all([
        user ? loadPilotAssets(user, session.controller.signal) : loadGuestPilotAssets(session.controller.signal),
        loadWasm(session.controller.signal),
      ])
      if (!isCurrent(session)) return
      const worker = createPilotWorker()
      session.worker = worker
      const failed = () => {
        if (isCurrent(session)) unload('The local model stopped. Load it again or use the FAQ.')
      }
      worker.onerror = failed
      worker.onmessageerror = failed
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
        if (!isCurrent(session)) return
        switch (data.type) {
          case 'ready':
            setPhase('ready')
            setStatus('Ready on this device.')
            break
          case 'chunk':
            setPartial(data.text)
            break
          case 'done':
            if (data.text) setMessages(previous => [...previous, { role: 'assistant', content: data.text, parent: pendingQuestion.current }])
            setPartial('')
            setPhase('ready')
            setStatus(data.stopped ? 'Reply stopped.' : data.text ? 'Reply complete.' : 'The pilot returned an empty reply.')
            break
          case 'error':
            failed()
            break
        }
      }
      worker.postMessage({ type: 'load', model, tokenizer, wasm }, [model, wasm])
    } catch {
      if (isCurrent(session)) unload('Could not load the pilot. Check your connection and model access, then try again.')
    }
  }

  async function deleteModel() {
    if ((user && auth?.currentUser?.uid !== user.uid) || phase === 'deleting') return
    unload('Deleting the saved model…')
    setPhase('deleting')
    const session: Session = { controller: new AbortController() }
    sessionRef.current = session
    try {
      const { deletePilotAssets } = await import('@/webappxai/assets')
      if (!isCurrent(session)) return
      await deletePilotAssets()
      if (isCurrent(session)) unload('Downloaded model deleted.')
    } catch {
      if (isCurrent(session)) unload('Could not delete the saved model. Please try again.')
    }
  }

  function send(event: FormEvent) {
    event.preventDefault()
    const session = sessionRef.current
    const content = prompt.trim()
    if (!content || streaming) return
    const answer = replyTo === undefined ? findHelpDeskAnswer(content) : undefined
    if (answer) {
      followLatest.current = true
      setMessages(previous => [...previous, { role: 'user', content },
        { role: 'assistant', ...answer, faq: true, parent: previous.length }])
      setPrompt('')
      setStatus('FAQ answer.')
      return
    }
    if (phase !== 'ready' || !session?.worker || !isCurrent(session)) {
      setStatus('Load the local model to ask a follow-up or a question outside the FAQ.')
      return
    }
    let parent = replyTo ?? messages.length - 1
    while (parent >= 0 && messages[parent].role !== 'assistant') parent--
    const question: Message = { role: 'user', content, parent: parent >= 0 ? parent : undefined }
    const context = [question]
    for (let index = question.parent; index !== undefined && context.length < 8; index = messages[index].parent) {
      context.unshift(messages[index])
    }
    const next = [...messages, question]
    pendingQuestion.current = messages.length
    setReplyTo(undefined)
    followLatest.current = true
    setMessages(next)
    setPrompt('')
    setPartial('')
    setPhase('generating')
    setStatus('Generating on this device…')
    session.worker.postMessage({ type: 'generate', messages: context.map(({ role, content }) => ({ role, content })) })
  }

  function stop() {
    const session = sessionRef.current
    if (phase !== 'generating' || !session?.worker || !isCurrent(session)) return
    session.worker.postMessage({ type: 'stop' })
    setPhase('stopping')
    setStatus('Stopping reply…')
  }

  return (
    <>
      <div className="flex flex-wrap gap-2" aria-label="Suggested FAQ questions">
        {quickAnswers.map(({ question, answer }) => (
          <button key={question} type="button" className={button} disabled={streaming} onClick={() => {
            followLatest.current = true
            setMessages(previous => [...previous, { role: 'user', content: question },
              { role: 'assistant', content: answer, parent: previous.length, faq: true }])
          }}>{question}</button>
        ))}
      </div>
      {!canLoad && access}
      {canLoad && !loaded && (
        <>
          <p className="text-xs leading-relaxed text-neutral-600">
            First load uses 20.85 MB for the model, 0.27 MB for its tokenizer and about 15 MB for the browser runtime.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {phase === 'loading'
              ? <button type="button" className={button} onClick={() => unload('Loading canceled.')}>Cancel load</button>
              : <button type="button" className={primaryButton} disabled={phase === 'deleting'} onClick={loadModel}>Load model</button>}
            {user && phase !== 'loading' && <button type="button" className={secondaryButton} disabled={phase === 'deleting'} onClick={deleteModel}>Delete downloaded model</button>}
          </div>
        </>
      )}
      {(messages.length > 0 || loaded) && (
        <div role="log" aria-label="Local conversation" ref={logRef}
          onScroll={({ currentTarget: log }) => {
            followLatest.current = log.scrollHeight - log.clientHeight - log.scrollTop < 12
          }}
          className="max-h-52 space-y-2 overflow-y-auto break-words text-sm">
          {messages.map((message, index) => {
            const parent = message.parent === undefined ? undefined : messages[message.parent]
            const quoted = message.role === 'user' ? parent : undefined
            const nested = quoted || (parent?.role === 'user' && parent.parent !== undefined)
            return (
              <div key={index} className={nested ? 'ml-3 border-l-2 border-neutral-300 pl-2' : ''}>
                {quoted && <span className="block text-xs text-neutral-600">Reply to · {quoted.content.slice(0, 80)}</span>}
                <p className="whitespace-pre-wrap">
                  <strong>{message.role === 'user' ? 'You' : message.sources ? 'Docs FAQ' : message.faq ? 'Approved FAQ' : 'WebAppXai'}</strong>{' · '}{message.content}
                </p>
                {message.sources?.map(source => (
                  <a key={source.path} href={source.url} target="_blank" rel="noreferrer"
                    className="block text-xs underline">Source · {source.path}</a>
                ))}
                {message.role === 'assistant' && loaded && (
                  <button type="button" disabled={streaming} className={secondaryButton} onClick={() => {
                    setReplyTo(index)
                    inputRef.current?.focus({ preventScroll: true })
                  }}>Reply to answer</button>
                )}
              </div>
            )
          })}
          {partial && <p aria-hidden="true" className="whitespace-pre-wrap"><strong>WebAppXai</strong>{' · '}{partial}</p>}
        </div>
      )}
      <form onSubmit={send} className="space-y-2">
            {replyTo !== undefined && (
              <div className="flex items-center gap-2 text-xs">
                <span className="min-w-0 truncate">Replying to {messages[replyTo].content}</span>
                <button type="button" className={secondaryButton} onClick={() => setReplyTo(undefined)}>Cancel reply</button>
              </div>
            )}
            <label className="block text-sm font-medium" htmlFor="wtl-pilot-prompt">Message</label>
            <textarea
              ref={inputRef}
              id="wtl-pilot-prompt"
              rows={2}
              maxLength={2000}
              autoComplete="off"
              spellCheck={false}
              value={prompt}
              onChange={event => setPrompt(event.target.value)}
              className="block w-full resize-y rounded-lg border border-neutral-300 bg-white p-2 text-base focus-visible:outline-2"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" disabled={streaming || !prompt.trim()} className={primaryButton}>Send locally</button>
              {streaming && <button type="button" className={button} disabled={phase === 'stopping'} onClick={stop}>Stop</button>}
              <button type="button" className={secondaryButton} disabled={streaming || (!prompt && !messages.length)} onClick={clearChat}>Clear chat</button>
            </div>
          </form>
      {loaded && (
          <div className="flex flex-wrap gap-x-3">
            <button type="button" className={secondaryButton} onClick={() => unload('Model unloaded. Conversation cleared.')}>Unload model</button>
            {user && <button type="button" className={secondaryButton} onClick={deleteModel}>Delete downloaded model</button>}
          </div>
      )}
      <p role="status" className="text-xs font-medium text-neutral-700 empty:hidden">{status}</p>
    </>
  )
}

export function WebAppXaiPanel({ closeHelp, quickAnswers }: { closeHelp: () => void; quickAnswers: QuickAnswer[] }) {
  const { user, loading } = useFirebaseAuth()
  const guest = (!user || user.isAnonymous) && import.meta.env.DEV && import.meta.env.VITE_SYSTEMX_LOCAL_SESSION === 'true' &&
    window.location.hostname === '127.0.0.1'
  return (
    <section aria-label="WebAppXai" className="mt-3 space-y-2 rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-neutral-950">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h3 className="font-semibold">WebAppXai</h3>
        <span className="text-xs font-semibold text-neutral-600">Research pilot</span>
      </div>
      <p className="text-sm text-neutral-700">This pilot answered 3 of 32 Help desk questions correctly. Use the curated FAQ or contact support for guidance.</p>
      {guest && <p className="text-xs text-neutral-600">Runs on this device · 0 saved conversation records</p>}
      <PilotChat key={user?.uid ?? 'guest'} user={user && !user.isAnonymous ? user : undefined}
        canLoad={guest || Boolean(user && !user.isAnonymous)} quickAnswers={quickAnswers}
        access={loading ? <p role="status" className="text-sm">Checking sign-in…</p>
          : <AppLink to="/login" onClick={closeHelp} className={button}>Sign in to load model</AppLink>} />

    </section>
  )
}
