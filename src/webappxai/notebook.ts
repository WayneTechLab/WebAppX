import { findHelpDeskAnswer } from './faq.ts'
import type { LocalAnswer, LocalContext, Operation } from './router.ts'

type Entry = { key: string; value: string; kind: 'note' | 'example' }
export type Notebook = ReadonlyMap<string, Entry>
export type Change = {
  type: 'remember' | 'correct' | 'learn'
  entry: Entry
  before?: Entry
}

const problem = (content: string): LocalAnswer => ({ route: 'clarify', content })
const normalized = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.?!]+$/, '')
const capacity = 50

function change(type: Change['type'], args: string, ctx: LocalContext): LocalAnswer {
  const example = type === 'learn'
  const separator = example ? '|' : '='
  const split = args.indexOf(separator)
  const key = split < 0 && type === 'correct' ? ctx.noteKey : args.slice(0, Math.max(split, 0)).trim()
  const value = args.slice(split + 1).trim()
  if (!key || !normalized(key) || normalized(key).startsWith('#') || key.length > 160 || !value || value.length > 600 || /[=|]/.test(key)) {
    return problem(example ? 'Use ##learn question | answer. Limit the question to 160 characters and the answer to 600.'
      : 'Use ##' + type + ' name = value. Limit the name to 160 characters and the value to 600.')
  }
  const before = ctx.notebook?.get(normalized(key))
  if (type === 'correct' && !before) return problem('No approved entry for that name. Use ##remember first.')
  if (type !== 'correct' && before) return problem('Already approved. Use ##correct to review a replacement.')
  if (before?.value === value) return problem('This is already the approved value.')
  if (!before && (ctx.notebook?.size ?? 0) >= capacity) return problem('This chat already has 50 entries. Clear chat to start over.')
  const entry: Entry = { key, value, kind: before?.kind ?? (example ? 'example' : 'note') }
  const preview = before ? 'Current value\n' + before.value + '\n\nReplacement\n' : 'Proposed ' + (example ? 'answer' : 'value') + '\n'
  return {
    route: type, pending: { type, entry, before },
    content: key + '\n\n' + preview + value + '\n\nOnly for this chat. Clearing or closing Help removes it.',
  }
}

export function learnedAnswer(question: string, notebook?: Notebook): LocalAnswer | undefined {
  const entry = notebook?.get(normalized(question))
  if (entry?.kind === 'example') return { route: 'learn', noteKey: entry.key, content: entry.value }
}

export function checkChange(proposal: Change, ctx: LocalContext, reserved: (key: string) => boolean) {
  const { entry, before } = proposal
  const key = normalized(entry.key)
  if (ctx.notebook?.get(key) !== before) return 'This entry changed. Review its current value before trying again.'
  if (!before && (ctx.notebook?.size ?? 0) >= capacity) return 'This chat already has 50 entries.'
  if (findHelpDeskAnswer(entry.key) || (entry.kind === 'example' && reserved(key))) return 'This question already has a built-in answer or operation. Choose a different question.'
}

export function approveChange(proposal: Change, ctx: LocalContext, reserved: (key: string) => boolean) {
  const refusal = checkChange(proposal, ctx, reserved)
  if (refusal) return { answer: problem(refusal) }
  const { entry, type } = proposal
  const next = new Map(ctx.notebook)
  next.set(normalized(entry.key), entry)
  // Replay the candidate and retained examples before exposing the new map.
  for (const item of next.values()) {
    if (item.kind === 'example' && (reserved(normalized(item.key)) || learnedAnswer(item.key, next)?.content !== item.value)) {
      return { answer: problem('An approved example no longer matches. The change was discarded.') }
    }
  }
  const answer: LocalAnswer = {
    route: type, noteKey: entry.key,
    content: 'Approved for this chat only.\n\n' + entry.key + '\n' + entry.value,
  }
  return { answer, notebook: next }
}

function recall(args: string, ctx: LocalContext): LocalAnswer {
  const key = args || ctx.noteKey
  if (!key) {
    const entries = [...(ctx.notebook?.values() ?? [])]
    return entries.length ? { route: 'recall', content: entries.map(item => '- ' + item.key + ' (' + item.kind + ')').join('\n') }
      : problem('No entries approved in this chat.')
  }
  const entry = ctx.notebook?.get(normalized(key))
  return entry ? { route: 'recall', noteKey: entry.key, content: entry.key + '\n' + entry.value }
    : problem('No approved entry for that name in this chat.')
}

function verify(args: string, ctx: LocalContext): LocalAnswer {
  const split = args.indexOf('=')
  const key = split < 0 ? ctx.noteKey : args.slice(0, split).trim()
  const claim = args.slice(split + 1).trim()
  if (!key || !claim) return problem('Use ##verify name = value or ##verify FAQ question = exact answer.')
  const faq = findHelpDeskAnswer(key)
  const fact = ctx.notebook?.get(normalized(key))
  const expected = faq?.content ?? fact?.value
  if (!expected) return problem('No FAQ or approved entry to check this against. The claim is unverified.')
  const source = faq ? 'the cited FAQ' : 'your approved entry'
  const matches = expected.trim().replace(/\s+/g, ' ') === claim.replace(/\s+/g, ' ')
  return {
    route: 'verify', noteKey: key, sources: faq?.sources,
    content: (matches ? 'Exact text match with ' : 'Text differs from ') + source + '.\n\n' + expected,
  }
}

export const notebookOperations: Record<string, Operation> = {
  '##remember': { label: 'Propose a note', example: 'launch = Friday', run: (args, ctx) => change('remember', args, ctx) },
  '##recall': { label: 'Read a note', example: 'launch', run: recall },
  '##correct': { label: 'Revise a note', example: 'launch = Monday', run: (args, ctx) => change('correct', args, ctx) },
  '##verify': { label: 'Check a claim', example: 'launch = Friday', run: verify },
  '##learn': { label: 'Propose an example', example: 'Where is the review? | Room 8', run: (args, ctx) => change('learn', args, ctx) },
}
