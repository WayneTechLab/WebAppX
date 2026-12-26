import { useEffect, useMemo, useRef, useState, type FormEvent, type RefObject } from 'react'
import { ArrowUp, BookOpen, CircleCheck, CornerUpLeft, Cpu, Terminal, Trash2, X } from 'lucide-react'
import type { User } from 'firebase/auth'
import { createPilotWorker } from '@waynetechlab/webappxai'
import { useFirebaseAuth } from '@/auth/useFirebaseAuth'
import { auth } from '@/config/firebase'
import { isIncompletePilotReply, suggestHelpDeskQuestions } from '@/webappxai/faq'
import { commandExamples, commandLabel, confirmAction, modelThread, replyContext, routeHelpDesk, routeLabels, type LocalAnswer, type LocalContext } from '@/webappxai/router'
import type { Notebook } from '@/webappxai/notebook'
import { examples } from '@/webappxai/language'
import { useLexicon } from '@/webappxai/useLexicon'
import modelPin from '@/webappxai/model-pin.json'
import researchPin from '@/webappxai/local-research-pin.json'
import { AppLink } from '@/components/navigation/AppLink'
import { HelpDeskAnswer } from './HelpDeskAnswer'

type Message = Omit<LocalAnswer, 'route'> & {
  role: 'user' | 'assistant'
  parent?: number
  route?: LocalAnswer['route'] | 'approved'
}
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

function readSetting(key: string) {
  switch (key) {
    case 'language': return navigator.language
    case 'network': return navigator.onLine ? 'browser reports online' : 'browser reports offline'
    case 'viewport': return window.innerWidth + ' × ' + window.innerHeight + ' CSS pixels'
    case 'motion': return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced motion' : 'no preference'
    case 'theme': return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    default: return 'unavailable'
  }
}

async function loadWasm(signal: AbortSignal) {
  const response = await fetch('/webappxai/runtime/ort-wasm-simd-threaded.wasm', {
    mode: 'same-origin', redirect: 'error', signal,
  })
  if (!response.ok) throw new Error('Runtime unavailable')
  return response.arrayBuffer()
}

function PilotChat({ user, canLoad, localResearch, quickAnswers, access }: { user?: User; canLoad: boolean; localResearch: boolean; quickAnswers: QuickAnswer[]; access: React.ReactNode }) {
  const sessionRef = useRef<Session | null>(null)
  const notebook = useRef<Notebook>(new Map())
  const dictionary = useLexicon()
  const [phase, setPhase] = useState<Phase>('idle')
  const [status, setStatus] = useState('')
  const [prompt, setPrompt] = useState('')
  const [completionIndex, setCompletionIndex] = useState(0)
  const [dismissedCompletion, setDismissedCompletion] = useState<string>()
  const [messages, setMessages] = useState<Message[]>([])
  const [partial, setPartial] = useState('')
  const [replyTo, setReplyTo] = useState<number>()
  const pendingQuestion = useRef<{ index: number; prompt: string } | undefined>(undefined)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const firstLocalReply = useRef<number | null>(null)
  const streaming = phase === 'generating' || phase === 'stopping'
  const selectedPlan = replyTo === undefined ? undefined : messages[replyTo]?.planning
  const supplyingDetails = selectedPlan !== undefined && !selectedPlan.complete
  const completions = useMemo(() => {
    if (streaming || supplyingDetails || prompt === dismissedCompletion) return []
    if (!prompt.startsWith('##')) {
      const questions = suggestHelpDeskQuestions(prompt)
      const prefix = prompt.trimStart().toLowerCase()
      if (questions.length || prefix.length < 3) return questions
      return Object.values(examples).filter(text => text.length > prefix.length && text.toLowerCase().startsWith(prefix)).slice(0, 3)
    }
    const prefix = prompt.toLowerCase()
    return commandExamples.filter(example => example.length > prompt.length && example.toLowerCase().startsWith(prefix))
  }, [dismissedCompletion, prompt, streaming, supplyingDetails])
  const chosenCompletion = completionIndex % Math.max(completions.length, 1)
  const completion = completions[chosenCompletion]
  const loaded = phase === 'ready' || streaming

  useEffect(() => () => release(sessionRef), [])

  useEffect(() => {
    if (completionIndex) suggestionsRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [completionIndex])

  useEffect(() => {
    const log = logRef.current
    if (!log) return
    const start = firstLocalReply.current
    firstLocalReply.current = null
    const answer = start === null ? null : log.children.item(start)
    if (answer instanceof HTMLElement) log.scrollTop = answer.offsetTop
    else if (followLatest.current) log.scrollTop = log.scrollHeight
  }, [messages, partial])

  function isCurrent(session: Session) {
    return sessionRef.current === session && (!user || auth?.currentUser?.uid === user.uid)
  }

  function clearChat() {
    notebook.current = new Map()
    setStatus('')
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

  function resetModel(notice: string) {
    release(sessionRef)
    pendingQuestion.current = undefined
    setPartial('')
    setPhase('idle')
    setStatus(notice)
  }

  async function loadModel() {
    if (!canLoad || sessionRef.current || (user && auth?.currentUser?.uid !== user.uid)) return
    if (!user && !navigator.onLine) {
      setStatus('Reconnect to load the model. The FAQ is still available offline.')
      return
    }
    if (!window.isSecureContext || !window.crypto.subtle || typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
      setStatus('This browser needs a secure connection, Web Workers and WebAssembly to run the pilot.')
      return
    }
    const session: Session = { controller: new AbortController() }
    sessionRef.current = session
    setPhase('loading')
    setStatus('Loading and verifying the model…')
    try {
      const { loadPilotAssets, loadGuestPilotAssets, loadSignedInResearchAssets } = await import('@/webappxai/assets')
      if (!isCurrent(session)) return
      const [{ model, tokenizer }, wasm] = await Promise.all([
        user
          ? (localResearch ? loadSignedInResearchAssets : loadPilotAssets)(user, session.controller.signal)
          : loadGuestPilotAssets(session.controller.signal, localResearch),
        loadWasm(session.controller.signal),
      ])
      if (!isCurrent(session)) return
      const worker = localResearch
        ? new Worker('/webappxai/research-worker.js', { type: 'module', name: 'WebAppXai local research' })
        : createPilotWorker()
      session.worker = worker
      const failed = () => {
        if (isCurrent(session)) resetModel('The local model stopped. Select Load model to retry, or use the FAQ.')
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
          case 'done': {
            const question = pendingQuestion.current
            pendingQuestion.current = undefined
            const answer = data.text.trim()
            const incomplete = isIncompletePilotReply(answer, question?.prompt ?? '')
            if (answer && !incomplete) setMessages(previous => [...previous, { role: 'assistant', content: answer, parent: question?.index }])
            setPartial('')
            setPhase('ready')
            setStatus(data.stopped ? 'Reply stopped.' : answer && !incomplete ? 'Reply complete.'
              : 'The local model did not finish an answer. Try rephrasing, ask a FAQ, or contact support.')
            break
          }
          case 'error':
            failed()
            break
        }
      }
      worker.postMessage({
        type: 'load', model, tokenizer, wasm,
        ...(localResearch ? { generationProfile: researchPin.generationProfile, attentionCache: researchPin.attentionCache } : {}),
      }, [model, wasm])
    } catch {
      if (isCurrent(session)) resetModel(navigator.onLine
        ? 'Could not load the model. Select Load model to retry, or use the FAQ.'
        : 'Reconnect to load the model. The FAQ is still available offline.')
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

  function localContext(parent?: number): LocalContext {
    const selected = parent === undefined ? undefined : messages[parent]
    return {
      pathname: window.location.pathname,
      online: navigator.onLine,
      model: loaded ? 'ready' : phase === 'loading' ? 'loading' : canLoad ? 'not loaded' : 'sign-in required',
      ...replyContext(selected),
      notebook: notebook.current, lexicon: dictionary ?? undefined,
    }
  }

  function decide(index: number, accept: boolean) {
    const message = messages[index]
    if (!message.pending || streaming) return
    const result: ReturnType<typeof confirmAction> = accept
      ? confirmAction(message.pending, localContext(messages[message.parent!].parent), readSetting)
      : { answer: { route: 'clarify', content: 'Canceled. No further steps ran.' } }
    if (result.notebook) notebook.current = result.notebook
    firstLocalReply.current = index
    // Keep existing reply indices stable even if another branch was opened
    // while an approval was waiting. Resume only this card's remaining steps.
    setMessages(previous => {
      const next = previous.slice()
      next[index] = { role: 'assistant', parent: message.parent, command: message.command, ...result.answer }
      for (const answer of result.more ?? []) next.push({ role: 'assistant', parent: message.parent, ...answer })
      return next
    })
    setStatus(accept ? routeLabels[result.more?.at(-1)?.route ?? result.answer.route] + '.' : 'Canceled.')
  }

  function send(event: FormEvent) {
    event.preventDefault()
    const session = sessionRef.current
    const content = prompt.trim()
    if (!content || streaming) return
    const question: Message = { role: 'user', content, parent: replyTo }
    const answers = routeHelpDesk(content, localContext(replyTo))
    if (answers) {
      followLatest.current = true
      firstLocalReply.current = messages.length + 1
      setMessages(previous => [...previous, question,
        ...answers.map((answer): Message => ({ role: 'assistant', ...answer, parent: previous.length }))])
      setReplyTo(undefined)
      setPrompt('')
      const last = answers.at(-1)
      setStatus(last?.planning && !last.planning.complete ? 'Choose Reply to answer to add details, or start a new question.' :
        answers.length > 1 ? answers.length + ' local replies.' :
        answers[0].route === 'faq' ? 'FAQ answer.' : routeLabels[answers[0].route] + '.')
      return
    }
    if (phase !== 'ready' || !session?.worker || !isCurrent(session)) {
      setStatus('Load the model for open-ended questions. The FAQ and local commands work without it.')
      return
    }
    const next = [...messages, question]
    pendingQuestion.current = { index: messages.length, prompt: content }
    setReplyTo(undefined)
    followLatest.current = true
    setMessages(next)
    setPrompt('')
    setPartial('')
    setPhase('generating')
    setStatus('Generating on this device…')
    session.worker.postMessage({ type: 'generate', messages: modelThread(messages, question) })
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
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <Cpu className="h-4 w-4 shrink-0 text-neutral-600" aria-hidden="true" />
          {phase === 'loading' ? 'Loading local model…' : loaded ? 'Local model ready' : 'Local model'}
        </div>
        {canLoad && !loaded && (phase === 'loading'
          ? <button type="button" className={button} onClick={() => resetModel('Loading canceled.')}>Cancel load</button>
          : <button type="button" className={primaryButton} disabled={phase === 'deleting'} onClick={loadModel}>Load model</button>)}
        {!canLoad && access}
        {loaded && <button type="button" className={secondaryButton} onClick={() => unload('Model unloaded. Conversation cleared.')}>Unload model</button>}
      </div>
      <p className="px-1 text-xs text-neutral-600">{dictionary ? 'Dictionary ready' : dictionary === null ? 'Dictionary unavailable' : 'Loading dictionary…'} · Memory clears with chat</p>
      {!loaded && phase !== 'loading' && canLoad && (
        <p className="px-1 text-xs text-neutral-600">About {localResearch ? Math.round((researchPin.assets['model.onnx'].bytes + researchPin.assets['tokenizer.json'].bytes) / 1_000_000) : '36'} MB to load. Keep Help open to chat offline.</p>
      )}
      {user && phase !== 'loading' && <button type="button" className={secondaryButton} disabled={phase === 'deleting'} onClick={deleteModel}>Delete downloaded model</button>}
      {!messages.length && !prompt.startsWith('##') && (
        <div className="space-y-2 py-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><BookOpen className="h-4 w-4" aria-hidden="true" /> Try a FAQ</p>
          <div className="flex flex-wrap gap-2" aria-label="Suggested FAQ questions">
            {quickAnswers.map(({ question, answer }) => (
              <button key={question} type="button" className={button} disabled={streaming} onClick={() => {
                followLatest.current = true
                setMessages(previous => [...previous, { role: 'user', content: question },
                  { role: 'assistant', content: answer, parent: previous.length, route: 'approved' }])
              }}>{question}</button>
            ))}
          </div>
          <button type="button" className="block text-left text-sm text-neutral-700 underline underline-offset-2"
            disabled={streaming} onClick={() => { setPrompt('Define durable then give me synonyms'); inputRef.current?.focus() }}>
            Try a chain · Define durable then give me synonyms
          </button>
          <button type="button" className="block text-left text-sm text-neutral-700 underline underline-offset-2"
            disabled={streaming} onClick={() => { setPrompt('Compare two contractor proposals and prepare a client report.'); inputRef.current?.focus() }}>
            Compare two proposals and draft a client report
          </button>
        </div>
      )}
      {(messages.length > 0 || loaded) && (
        <div role="log" aria-label="Local conversation" tabIndex={0} ref={logRef}
          onScroll={({ currentTarget: log }) => {
            followLatest.current = log.scrollHeight - log.clientHeight - log.scrollTop < 12
          }}
          className="relative max-h-[min(22rem,34dvh)] space-y-3 overflow-y-auto overscroll-contain px-1 py-2 text-sm [overflow-wrap:anywhere] sm:max-h-[min(22rem,38dvh)]">
          {messages.map((message, index) => {
            const parent = message.parent === undefined ? undefined : messages[message.parent]
            const quoted = message.role === 'user' ? parent : undefined
            const nested = quoted || (parent?.role === 'user' && parent.parent !== undefined)
            return (
              <article key={index} className={`max-w-full rounded-xl px-3 py-2 ${message.role === 'user' ? 'ml-auto w-fit bg-neutral-900 text-white' : 'border border-neutral-200 bg-neutral-50 text-neutral-900'} ${nested ? 'border-l-2 border-l-blue-400' : ''}`}>
                {quoted && <span className="mb-1 block text-xs text-neutral-200">Reply to · {quoted.content.slice(0, 80)}</span>}
                <p className="mb-1 text-xs font-semibold">{message.role === 'user' ? 'You' : message.route === 'approved' ? 'Approved FAQ' : message.planning && !message.planning.complete ? 'Details needed' : message.route ? routeLabels[message.route] : 'WebAppXai · Research pilot'}</p>
                {message.role === 'assistant' && !message.pending && !message.noteKey ? <HelpDeskAnswer text={message.content} />
                  : <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>}
                {message.planning?.kind === 'input' && message.planning.steps.length > 1 && (
                  <span className="mt-2 block text-xs text-neutral-600">Up next · {message.planning.steps.slice(1).map(step => step.phrase).join(' → ')}</span>
                )}
                {message.checked && <span className="mt-2 flex items-start gap-1.5 text-xs leading-5 text-emerald-800">
                  <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{' ' + message.checked}
                </span>}
                {message.sources?.map(source => (
                  <a key={source.path} href={source.url} target="_blank" rel="noreferrer"
                    className="block text-xs underline">Source · {source.path}</a>
                ))}
                {message.pending ? (
                  <div className="mt-2 flex flex-wrap gap-3">
                    {message.pending.type !== 'plan' && message.pending.continuation && (
                      <p className="w-full text-xs text-neutral-600">Up next · {message.pending.continuation.map(item => item.phrase).join(' → ')}</p>
                    )}
                    <button type="button" className={button} disabled={streaming} onClick={() => decide(index, true)}>
                      {message.pending.type === 'observe' ? 'Allow once' : message.pending.type === 'plan' ? 'Run plan' : 'Approve for this chat'}
                    </button>
                    <button type="button" className={secondaryButton} disabled={streaming} onClick={() => decide(index, false)}>Cancel</button>
                  </div>
                ) : message.role === 'assistant' && (message.route !== 'clarify' || message.planning) && (
                  <button type="button" disabled={streaming} className={secondaryButton} onClick={() => {
                    setReplyTo(index)
                    inputRef.current?.focus({ preventScroll: true })
                  }}><CornerUpLeft className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />Reply to answer</button>
                )}
              </article>
            )
          })}
          {partial && <p aria-hidden="true" className="whitespace-pre-wrap"><strong>WebAppXai</strong>{' · '}{partial}</p>}
        </div>
      )}
      <form onSubmit={send} className="space-y-2 rounded-xl border border-neutral-300 bg-white p-2 focus-within:border-neutral-500">
        {replyTo !== undefined && (
          <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-2 text-xs text-blue-950">
            <span className="min-w-0 truncate">Replying to {messages[replyTo].content}</span>
            <button type="button" className={secondaryButton} onClick={() => { setReplyTo(undefined); inputRef.current?.focus() }} aria-label="Cancel reply"><X className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        )}
        <label className="sr-only" htmlFor="wtl-pilot-prompt">Message</label>
        <textarea
          ref={inputRef}
          id="wtl-pilot-prompt"
          rows={2}
          placeholder={supplyingDetails ? 'Add the missing details or type “cancel”…' : replyTo !== undefined ? 'Ask a follow-up…' : 'Ask a question or link steps with “then”…'}
          aria-describedby={completion ? 'wtl-pilot-completion-hint' : undefined}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Escape' && completion) {
              event.preventDefault()
              event.stopPropagation()
              setDismissedCompletion(prompt)
              return
            }
            if (completion && completions.length > 1 && (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
                event.currentTarget.selectionStart === prompt.length && event.currentTarget.selectionEnd === prompt.length) {
              event.preventDefault()
              setCompletionIndex((chosenCompletion + (event.key === 'ArrowDown' ? 1 : completions.length - 1)) % completions.length)
              return
            }
            if (event.key === 'Tab' && !event.shiftKey && completion &&
                event.currentTarget.selectionStart === prompt.length && event.currentTarget.selectionEnd === prompt.length) {
              event.preventDefault()
              setPrompt(completion)
              return
            }
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              if (!streaming && prompt.trim()) event.currentTarget.form?.requestSubmit()
            }
          }}
          maxLength={2000}
          autoComplete="off"
          spellCheck={false}
          value={prompt}
          onChange={event => { setDismissedCompletion(undefined); setCompletionIndex(0); setPrompt(event.target.value) }}
          className="block max-h-32 w-full resize-y rounded-md bg-white p-2 text-base focus-visible:outline-2"
        />
        {completion && (
          <div ref={suggestionsRef} className="max-h-[min(13rem,30dvh)] overflow-y-auto overscroll-contain rounded-lg bg-neutral-50 p-1">
            <span id="wtl-pilot-completion-hint" className="sr-only">
              Suggestion: {completion}. Tab to complete. Use Up and Down to choose another suggestion.
            </span>
            {completions.map((suggestion, index) => {
              const opcode = suggestion.split(' ', 1)[0]
              const command = commandLabel(opcode)
              return <button key={suggestion} type="button" aria-current={index === chosenCompletion ? 'true' : undefined}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-neutral-200 ${index === chosenCompletion ? 'bg-neutral-200 text-neutral-950' : 'text-neutral-700'}`}
                onClick={() => { setPrompt(suggestion); inputRef.current?.focus() }}>
                <span>{command ? <><code className="mr-2 inline-block w-24 text-xs">{opcode}</code>{command}</> : suggestion}</span>
                {index === chosenCompletion && <kbd className="hidden shrink-0 rounded border border-neutral-300 bg-white px-1.5 py-0.5 text-xs sm:inline">Tab</kbd>}
              </button>
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={streaming || !prompt.trim()} className={primaryButton}><ArrowUp className="mr-1 h-4 w-4" aria-hidden="true" />Send locally</button>
          {!streaming && !prompt && <button type="button" className={secondaryButton} aria-label="Commands" title="Insert an example command" onClick={() => {
            setPrompt('##')
            setCompletionIndex(0)
            setDismissedCompletion(undefined)
            inputRef.current?.focus()
          }}><Terminal className="mr-1 inline h-4 w-4" aria-hidden="true" /><span className="max-[360px]:sr-only">Commands</span></button>}
          {streaming && <button type="button" className={button} disabled={phase === 'stopping'} onClick={stop}>Stop</button>}
          <button type="button" className={secondaryButton + ' min-w-10'} title="Clear chat" disabled={streaming || (!prompt && !messages.length)} onClick={clearChat}><Trash2 className="inline h-4 w-4 sm:mr-1" aria-hidden="true" /><span className="sr-only sm:not-sr-only">Clear chat</span></button>
        </div>
      </form>
      <p role="status" className="text-xs font-medium text-neutral-700 empty:hidden">{status}</p>
    </>
  )
}

export function WebAppXaiPanel({ closeHelp, quickAnswers }: { closeHelp: () => void; quickAnswers: QuickAnswer[] }) {
  const { user, loading } = useFirebaseAuth()
  const local = import.meta.env.DEV && import.meta.env.VITE_SYSTEMX_LOCAL_SESSION === 'true' &&
    window.location.hostname === '127.0.0.1'
  const signedInResearch = local && import.meta.env.VITE_WEBAPPXAI_LOCAL_RESEARCH === 'signed-in'
  const localResearch = signedInResearch || (local && import.meta.env.VITE_WEBAPPXAI_LOCAL_RESEARCH === 'true')
  const guest = !signedInResearch && (localResearch || (local && (!user || user.isAnonymous)))
  return (
    <section aria-label="WebAppXai" className="mt-3 space-y-2 text-neutral-950">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
        <h3 className="text-sm font-semibold">WebAppXai <span className="ml-1 text-xs font-medium text-neutral-600">Research pilot</span></h3>
        {guest && <span className="text-xs text-neutral-600">Runs on this device · 0 saved conversation records</span>}
      </div>
      <details className="px-1 text-xs leading-relaxed text-neutral-600">
        <summary className="cursor-pointer">Model and privacy</summary>
        <p className="mt-1">{localResearch
          ? 'Local checkpoint (' + researchPin.revision.slice(0, 7) + '). Passed the 40-case and 13-case offline Chrome suites, including both threaded follow-ups.'
          : 'Model: ' + modelPin.pilot + '. It answered 3 of 32 Help Desk questions correctly.'} Closing Help clears the conversation.</p>
        <p className="mt-1">Dictionary and thesaurus adapted from <a className="underline" href="/wordnet-notice.txt" target="_blank" rel="noreferrer">Open English Wordnet 2025 (CC BY 4.0)</a>.</p>
      </details>
      <PilotChat key={user?.uid ?? 'guest'} user={(!localResearch || signedInResearch) && user && !user.isAnonymous ? user : undefined} localResearch={localResearch}
        canLoad={guest || Boolean(user && !user.isAnonymous)}
        quickAnswers={quickAnswers}
        access={loading ? <p role="status" className="text-sm">Checking sign-in…</p>
          : <AppLink to="/login" onClick={closeHelp} className={button}>Sign in to load model</AppLink>} />

    </section>
  )
}
