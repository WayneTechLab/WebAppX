import { findHelpDeskAnswer, findHelpDeskTopic, helpDeskTopicIds } from './faq.ts'
import { wordOperations, wordQuestion, type Lexicon } from './lexicon.ts'
import { convertOperation } from './convert.ts'
import { textOperations } from './text-ops.ts'
import { approveChange, checkChange, learnedAnswer, notebookOperations, type Change, type Notebook } from './notebook.ts'

type BranchData = {
  noteKey?: string
  word?: string
  conversion?: { value: number; unit: string }
  textInput?: string
  observations?: ReadonlyMap<string, string>
  calculation?: { result: string; explanation: string }
}

export type LocalContext = BranchData & {
  notebook?: Notebook
  lexicon?: Lexicon
  pathname: string
  online: boolean
  model: 'ready' | 'loading' | 'not loaded' | 'sign-in required'
}

export const routeLabels = {
  remember: 'Chat note',
  recall: 'Approved memory',
  correct: 'Correction',
  verify: 'Evidence check',
  learn: 'Chat example',
  observe: 'Device observation',
  plan: 'Local plan',
  define: 'Dictionary',
  synonym: 'Thesaurus',
  compare: 'Comparison',
  extract: 'Extracted details',
  summarize: 'Extractive summary',
  report: 'Local report',
  classify: 'Suggested category',
  convert: 'Unit conversion',
  faq: 'Docs FAQ',
  status: 'Device status',
  brief: 'Local brief',
  calc: 'Calculation',
  help: 'Local commands',
  clarify: 'Check request',
}

export type LocalAnswer = BranchData & {
  pending?: Change | { type: 'observe'; fields: string[] } | { type: 'plan'; steps: string[] }
  route: keyof typeof routeLabels
  content: string
  command?: string
  sources?: { path: string; url: string }[]
}

const clarify = (content: string): LocalAnswer => ({ route: 'clarify', content })

function help(): LocalAnswer {
  return {
    route: 'help',
    content: 'Send one command per line, up to four. Use Shift+Enter for another line.\n\n' +
      commandExamples.filter(example => example !== '##help').map(example => '- `' + example + '`').join('\n') +
      '\n\nUse an exact FAQ question, a topic ID or a known set of keywords. Calculations take two integers with +, - or *. Reply with `Explain that` or `Add 5`.' +
      '\n\nBriefs use your notes and app status. Available fields are ' + channelNames +
      '. Reply to a brief with `##brief` and changed fields to update that branch.',
  }
}

// Only complete, reviewed keyword sets qualify. Never discard an unfamiliar
// word (including a negation) to force an ordinary prompt onto an FAQ route.
const shortcuts = new Map([
  ['webappx', 'webappx-overview'],
  ['systemx', 'systemx-overview'],
  ['setup webappx', 'setup-guide'],
  ['add lan page', 'systemx-lan-add-page'],
  ['add page systemx', 'systemx-lan-add-page'],
  ['format lan route', 'lan-local-page-fixture-helpdesk-route-format'],
  ['duplicate lan route', 'lan-local-page-fixture-helpdesk-duplicate-route'],
  ['backup cms unsaved', 'cms-editor-recovery-support-helpdesk-backup-buffer'],
  ['crm merge opportunities', 'crm-contact-merge-opportunities'],
  ['contractor hr onboarding', 'hr-contractor-navigation-management-checklist'],
  ['contact support', 'human-contact'],
  ['chat clear', 'model-clear'],
])

function keywords(input: string) {
  return input.normalize('NFKC').toLowerCase().trim().replace(/[?!.]+$/, '')
    .replace(/^(?:please |how (?:do|can) i |what is |show me |explain )/, '')
    .replace(/\bnew page\b/g, 'page')
    .replace(/\b(?:a|an|the|in|with|for|my)\b/g, ' ')
    .replace(/(^|\s)\.systemx\b/g, '$1systemx')
    .replace(/\bcreate\b/g, 'add').replace(/\bset up\b/g, 'setup')
    .trim().split(/\s+/).sort().join(' ')
}

function docs(answer: ReturnType<typeof findHelpDeskAnswer>): LocalAnswer | undefined {
  if (answer) return { route: 'faq', ...answer }
}

function shortcut(input: string) {
  const id = shortcuts.get(keywords(input))
  if (id) return docs(findHelpDeskTopic(id))
}

function faq(args: string): LocalAnswer {
  const missing = clarify('No matching FAQ. Try `##faq ###lan ###add ###page` or enter the full FAQ question.')
  if (!args.startsWith('###')) {
    return docs(findHelpDeskAnswer(args) ?? findHelpDeskTopic(args.toLowerCase())) ?? shortcut(args) ?? missing
  }
  const tags = args.toLowerCase().split(/\s+/)
  if (!tags.every(tag => /^###[a-z0-9_-]+$/.test(tag))) return missing
  const words = tags.map(tag => tag.slice(3))
  if (words.length === 1) {
    const exact = docs(findHelpDeskTopic(words[0]))
    if (exact) return exact
  }
  const ids = helpDeskTopicIds(words)
  if (ids.length > 1) {
    return clarify('These keywords match more than one topic. Choose the exact command.\n\n' +
      ids.map(id => '- `##faq ' + id + '`').join('\n'))
  }
  const topic = ids[0] ?? shortcuts.get(words.sort().join(' '))
  return (topic && docs(findHelpDeskTopic(topic))) || missing
}

function status(args: string, context: LocalContext): LocalAnswer {
  // Report public page names only. Never echo records, URL parameters or fragments.
  const page = context.pathname.split(/[?#]/, 1)[0]
  const section = /^\/(?:hr|cms|crm|employee|manager|contractor|admin)(?=\/|$)/.exec(page)?.[0]
  const known = /^\/(?:about|services|contact|social|docs|login|features|faq|support|security|accessibility|privacy|terms|changelog|offline)?$/.test(page)
  const fields = new Map([
    ['###page', '**Page** ' + (known ? page : section ? section + ' section' : 'Other page')],
    ['###model', '**Local model** ' + context.model],
    ['###network', '**Browser reports** ' + (context.online ? 'online' : 'offline')],
  ])
  const keys = args ? [...new Set(args.toLowerCase().split(/\s+/))] : [...fields.keys()]
  if (keys.some(key => !fields.has(key))) return clarify('Choose `###page`, `###network` or `###model`, or send `##status` for all three.')
  return { route: 'status', content: keys.map(key => fields.get(key)).join('\n') }
}

const channels = new Map([
  ['vision', 'Vision'], ['sound', 'Sound'], ['motion', 'Motion'],
  ['control', 'Control used'], ['feeling', 'Feeling'], ['data', 'Data'],
])
const channelNames = [...channels.keys()].map(channel => '`###' + channel + '`').join(', ')

// Join two independent observations. A single symptom is insufficient to
// recommend a workflow. Keep the advice in the reviewed, cited catalog.
const guidance = new Map([
  ['add local page|duplicate route', 'lan-local-page-fixture-helpdesk-duplicate-route'],
  ['add local page|route already exists', 'lan-local-page-fixture-helpdesk-duplicate-route'],
  ['add local page|invalid route', 'lan-local-page-fixture-helpdesk-route-format'],
  ['export cms backup|unsaved changes', 'cms-editor-recovery-support-helpdesk-backup-buffer'],
])

function brief(args: string, context: LocalContext): LocalAnswer {
  const observations = new Map(context.observations)
  const updated = new Set<string>()
  // These are user reports, never sensor readings or instructions to execute.
  for (const part of args ? args.split(/\s+(?=###)/) : []) {
    const field = /^###([a-z]+)\s+(.+)$/i.exec(part)
    const key = field?.[1].toLowerCase()
    if (!field || !key || !channels.has(key) || updated.has(key) || field[2].length > 240) {
      return clarify('Use each field once with 1–240 characters of text. Available fields are ' + channelNames + '.')
    }
    updated.add(key)
    observations.set(key, field[2])
  }
  if (!observations.size) return clarify('Describe what happened with `##brief ###vision Blank panel ###control Clicked Help` or reply to an existing brief.')
  const notes = [...observations].map(([key, text]) => '- **' + channels.get(key) + '** ' + text)
  const key = ['control', 'vision'].map(name => observations.get(name)?.toLowerCase().replace(/[.!?]+$/, '')).join('|')
  const topic = guidance.get(key)
  const advice = topic && findHelpDeskTopic(topic)
  const next = !context.online ? 'Use the local FAQ while offline. Reconnect before opening source links.'
    : !observations.has('control') ? 'Add the last action you took with `##brief ###control …`.'
    : 'Check the details before sharing them with support. Nothing was sent.'
  return {
    route: 'brief', observations, sources: advice ? advice.sources : undefined,
    content: '### Your observations\n\n' + notes.join('\n') + '\n\n### Current app status\n\n' +
      status('', context).content + (advice ? '\n\n### Docs FAQ\n\n' + advice.content : '\n\n**Next step** ' + next),
  }
}

function calculate(args: string): LocalAnswer | undefined {
  const match = /^(-?\d{1,18})\s*([+*-])\s*(-?\d{1,18})$/.exec(args)
  if (!match) return
  const [, left, op, right] = match
  const a = BigInt(left)
  const b = BigInt(right)
  const result = String(op === '+' ? a + b : op === '-' ? a - b : a * b)
  const action = op === '+' ? 'Adding ' + a + ' and ' + b
    : op === '-' ? 'Subtracting ' + b + ' from ' + a
    : 'Multiplying ' + a + ' by ' + b
  return {
    route: 'calc', content: left + ' ' + op + ' ' + right + ' = **' + result + '**',
    calculation: { result, explanation: action + ' gives ' + result + '.' },
  }
}

function calculationReply(question: string, calculation: BranchData['calculation']): LocalAnswer | undefined {
  if (!calculation) return
  if (/^(?:explain(?: (?:that|it|the (?:answer|result|calculation)))?(?: in (?:one|a) sentence)?|how did you get (?:that|the answer))$/.test(question)) {
    return { route: 'calc', content: calculation.explanation, calculation }
  }
  const match = /^(?:now )?(add|subtract|multiply(?: it)? by) (-?\d+)$/.exec(question)
  if (!match) return
  const op = match[1] === 'add' ? '+' : match[1] === 'subtract' ? '-' : '*'
  return calculate(calculation.result + op + match[2]) ?? clarify('Each input to a calculation can have up to 18 digits.')
}

export type Operation = {
  label: string
  example: string
  run: (args: string, context: LocalContext) => LocalAnswer
}

const operations = new Map<string, Operation>([
  ['##faq', { label: 'Find an answer', example: '###lan ###add ###page', run: faq }],
  ['##status', { label: 'Check device status', example: '###page ###model ###network', run: status }],
  ['##calc', {
    label: 'Calculate', example: '47 - 13',
    run: args => calculate(args) ?? clarify('Use two integers of up to 18 digits and one operator (+, - or *). Try `##calc 47 - 13`.'),
  }],
  ['##brief', { label: 'Describe an issue', example: '###vision Duplicate route ###control Add local page', run: brief }],
  ...Object.entries(wordOperations),
  ['##convert', convertOperation],
  ...Object.entries(textOperations),
  ...Object.entries(notebookOperations),
  ['##observe', { label: 'Observe this device', example: '###viewport ###language', run: observe }],
  ['##plan', { label: 'Preview a sequence', example: '##define durable >> ##synonym', run: plan }],
  ['##help', { label: 'Show command help', example: '', run: help }],
])

export const commandExamples = Array.from(operations, ([name, operation]) => (name + ' ' + operation.example).trim())
export const commandLabel = (name: string) => operations.get(name)?.label

function command(line: string, context: LocalContext): LocalAnswer {
  if (line.startsWith('###')) return faq(line)
  if (line === '##') return help()
  const opcode = line.split(/\s/, 1)[0]
  const operation = operations.get(opcode.toLowerCase())
  if (!operation) return clarify('Unknown command. Send `##help` to see the local commands.')
  const answer = operation.run(line.slice(opcode.length).trim(), context)
  if (answer.pending && answer.pending.type !== 'observe' && answer.pending.type !== 'plan') {
    const error = checkChange(answer.pending, context, reserved)
    if (error) return clarify(error)
  }
  return answer
}

const liveQuestions = new Map([
  ['what page am i on', '###page'],
  ['am i online', '###network'],
  ['am i offline', '###network'],
  ['is the model loaded', '###model'],
  ['is the local model ready', '###model'],
])

/** One local answer per operation. Only unrecognized ordinary prose goes to generation. */
export function routeHelpDesk(input: string, context: LocalContext): LocalAnswer[] | undefined {
  const text = input.trim()
  const exact = docs(findHelpDeskAnswer(text))
  if (exact) return [exact]
  if (text.startsWith('##')) {
    const lines = text.split(/\r?\n/).map(line => line.trim()).filter(Boolean)
    if (lines.length > 4 || lines.some(line => !line.startsWith('##'))) {
      return [clarify('Send up to four local commands with one ## command per line. Send other questions separately.')]
    }
    return lines.map(line => lines.length === 1 ? command(line, context) : { ...command(line, context), command: line })
  }
  if (text.includes('\n')) return
  const question = text.toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ')
  const live = liveQuestions.get(question)
  if (live) return [status(live, context)]
  const local = wordQuestion(text, context) ?? calculationReply(question, context.calculation) ?? shortcut(question) ??
    calculate(question.replace(/^(?:what is|calculate) /, '')) ?? learnedAnswer(text, context.notebook)
  if (local) return [local]
}

type Turn = BranchData & { role: 'user' | 'assistant'; content: string; parent?: number; command?: string }

// A new story after a calculation otherwise inherits arithmetic as story
// facts. Keep the calculation when the prompt explicitly refers back to it.
function startsNewStory(text: string) {
  return /^(?:please )?(?:write|tell|create|compose) (?:me )?a (?:short )?(?:story|tale) about .+/i.test(text) &&
    !/\b(?:it|that|this|those|these|above|earlier|previous|our|same|answer|result|calculation|equation|sum|difference|product|numbers?|math)\b/i.test(text)
}

/** Keep the batch visible in chat, but give the worker only the selected operation. */
export function modelThread(messages: readonly Turn[], question: Turn) {
  const context = [question]
  for (let index = question.parent; index !== undefined && context.length < 8; index = messages[index].parent) {
    const parent = messages[index]
    if (parent.calculation && startsNewStory(context[0].content)) break
    const selected = context[0].command
    context.unshift(selected && parent.role === 'user' ? { ...parent, content: selected } : parent)
  }
  return context.map(({ role, content }) => ({ role, content }))
}

function reserved(key: string) {
  // Check against the built-in routes with an empty notebook. A learned
  // example cannot change a curated answer or shadow an existing operation.
  return key.startsWith('#') || Boolean(routeHelpDesk(key, { pathname: '/', online: false, model: 'not loaded' }))
}

const observationFields = ['viewport', 'language', 'theme', 'motion', 'network']
function observe(args: string): LocalAnswer {
  const tags = args.toLowerCase().split(/\s+/)
  if (!tags.every(tag => tag.startsWith('###') && observationFields.includes(tag.slice(3)))) {
    return clarify('Choose fields to read once. Available fields are ' + observationFields.map(k => '###' + k).join(', ') + '.')
  }
  const fields = [...new Set(tags.map(tag => tag.slice(3)))]
  return {
    route: 'observe', pending: { type: 'observe', fields },
    content: 'Read these browser settings once for this reply?\n\n' + fields.join(', ') + '\n\nNo camera, microphone or device control.',
  }
}

// Plans are data pipelines. Only the typed fields on the preceding result
// can pass to the next operation. Returned strings are never run as commands.
const plannable = new Set(['##faq', '##status', '##calc', '##convert', ...Object.keys(textOperations), ...Object.keys(wordOperations)])
function plan(args: string): LocalAnswer {
  const steps = args.split('>>').map(step => step.trim())
  if (steps.length < 2 || steps.length > 4 || steps.some(step => !plannable.has(step.split(/\s/, 1)[0].toLowerCase()))) {
    return clarify('Choose 2–4 read-only steps separated by >>. Try `##plan ##define durable >> ##synonym`.')
  }
  return {
    route: 'plan', pending: { type: 'plan', steps },
    content: 'Review these local steps\n\n' + steps.map((step, index) => (index + 1) + '. ' + step).join('\n'),
  }
}

type Decision = { answer: LocalAnswer; notebook?: Notebook }

export function confirmAction(pending: NonNullable<LocalAnswer['pending']>, ctx: LocalContext, read: (key: string) => string): Decision {
  if (pending.type === 'observe') {
    const readings = pending.fields.map(field => '- **' + field + '** ' + read(field))
    return { answer: { route: 'observe', content: readings.join('\n') } }
  }
  if (pending.type !== 'plan') return approveChange(pending, ctx, reserved)
  const results: LocalAnswer[] = []
  for (const step of pending.steps) {
    const last = results.at(-1)
    const result = command(step, last ? {
      pathname: ctx.pathname, online: ctx.online, model: ctx.model, lexicon: ctx.lexicon,
      word: last.word, conversion: last.conversion, textInput: last.textInput,
    } : ctx)
    if (result.route === 'clarify' || result.pending) {
      return { answer: clarify('Stopped at step ' + (results.length + 1) + '. ' + result.content) }
    }
    results.push(result)
  }
  const links = results.flatMap(answer => answer.sources ?? [])
  return { answer: {
    ...results.at(-1), route: 'plan',
    content: results.map((answer, i) => '### ' + (i + 1) + '. ' + routeLabels[answer.route] + '\n\n' + answer.content).join('\n\n'),
    sources: [...new Map(links.map(source => [source.url, source])).values()],
  } }
}
