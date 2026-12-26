import type { LocalAnswer } from './router.ts'

// Two comparable USD quotes. Store canonical values, never the rendered table.
// A branch is a snapshot. Editing one field cannot mutate an earlier decision.
const fields = ['price', 'completion', 'warranty'] as const
type Field = typeof fields[number]
type Quote = { name: string; price: number; completion: number; warranty: number }
type Draft = Pick<Quote, 'name'> & Partial<Quote>
export type ProposalPlan = {
  kind: 'proposals'
  quotes: readonly Draft[]
  priority?: Field
  complete?: boolean
}

const labels = { price: 'USD price', completion: 'completion date (YYYY-MM-DD)', warranty: 'warranty in years or months' }
const preferences = { price: 'lowest price', completion: 'earliest completion', warranty: 'longest warranty' }
const normalize = (s: string) => s.trim().toLowerCase()
const same = (a: string, b: string) => normalize(a) === normalize(b)
const day = 86400000
const date = (n: number) => new Date(n * day).toISOString().slice(0, 10)
const money = (n: number) => '$' + (n / 100).toLocaleString('en-US', { minimumFractionDigits: n % 100 ? 2 : 0 })
const duration = (n: number) => n && n % 12 === 0 ? n / 12 + (n === 12 ? ' year' : ' years') : n + (n === 1 ? ' month' : ' months')
const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ')

function calendarDay(s: string) {
  const named = /^([a-z]+) (\d{1,2}),? (\d{4})$/i.exec(s)
  if (named) {
    const month = months.indexOf(named[1].slice(0, 3).toLowerCase()) + 1
    s = named[3] + '-' + String(month).padStart(2, '0') + '-' + named[2].padStart(2, '0')
  }
  const n = Date.parse(s + 'T00:00:00Z') / day
  return Number.isInteger(n) && date(n) === s ? n : undefined
}

const decision = /\b(?:compare|recommend(?:ation|ed)?|choose|which|best|evaluate|decide|pick|assess|review|weigh|report|better|select)\b/i
const priorityWords = /\b(?:prefer|prioriti[sz]e|priority|matters? (?:most|more)|most important|first|cheapest|lowest|earliest|fastest|soonest|longest)\b/i
const criteria = [/\b(?:price|cost|cheapest|lowest|budget)\b/i, /\b(?:completion|date|finish|earliest|fastest|soonest|schedule|speed|time)\b/i, /\b(?:warranty|coverage|longest)\b/i]

function preference(text: string, answering: boolean) {
  if (/\b(?:not|never|don't|except|ignore|avoid)\b/i.test(text) || (!answering && !priorityWords.test(text))) return
  if (answering && !/^(?:(?:please |i |my |the |prioriti[sz]e |prefer |choose |pick |go with |priority is |use |based on |lowest |lower |earliest |longest |fastest |soonest |best )*)(?:price|cost|budget|cheapest|completion(?: date)?|finish(?: date)?|date|schedule|speed|warranty|coverage)(?: matters? (?:most|more)| first| is (?:my |the )?(?:priority|most important))?[!.]?$/i.test(text)) return
  const matches = fields.filter((_, i) => criteria[i].test(text))
  if (matches.length === 1) return matches[0]
}

export function proposalRequest(text: string) {
  if (!decision.test(text) || /^(?:do not|don't|define|summari[sz]e|extract|classify|remember|learn|plan to|how (?:can|do) I)\b/i.test(text)) return false
  if (/\b(?:which|what) (?:contractor |vendor )?(?:proposal|bid|quote)\b.*\b(?:recommend|choose|pick|better|best|select)\b/i.test(text)) return true
  const subject = /\b(?:proposals|quotes|bids|contractors|vendors|contractor bid|contractor proposal|vendor quote)\b/i
  if (!subject.test(text)) return false
  return /\b(?:warranty|contractor bid|contractor proposal|vendor quote|two contractors|two vendors|two (?:contractor |vendor )?(?:bids|quotes|proposals))\b|\$\d/i.test(text) ||
    /^(?:(?:can|could|would) you )?(?:please )?compare (?:these |my |the )?(?:two )?(?:proposals|quotes|bids|contractors|vendors)[?.!]*$/i.test(text)
}

const prompt = 'Please send two proposals with a name, USD price, completion date and warranty for each. Use one line per contractor, for example `Name: $12000, 2027-04-15, 2 years`.'
function ask(plan: ProposalPlan, question: string): LocalAnswer {
  return { route: 'clarify', planning: { ...plan, complete: false }, content: question }
}

// Extract only fully delimited values. Reject extra numbers, ranges, conflicting
// fields and unsupported conditions instead of attaching them to the wrong bid.
function readFields(value: string, missing?: Field) {
  const patch: Partial<Quote> = {}
  let invalid = false
  const put = (field: Field, n?: number) => {
    if (n === undefined || !Number.isSafeInteger(n) || patch[field] !== undefined) invalid = true
    else patch[field] = n
    return ' '
  }
  if (missing === 'price' && /^\d[\d,.]*$/.test(value)) value = '$' + value
  const rest = value.toLowerCase()
    .replace(/\b(?:(?:completion(?: date)?|completes?|finish(?:es)?(?: date)?)\s*(?:is|=|:)?\s*)?(?:(?:by|on) )?(\d{4}-\d{2}-\d{2}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?) \d{1,2},? \d{4})\b/g,
      (_, match) => put('completion', calendarDay(match)))
    .replace(/\bno warranty\b/g, () => put('warranty', 0))
    .replace(/\b(?:(?:warranty|coverage)\s*(?:is|of|:|=)?\s*)?(\d{1,3})[ -]?(years?|yrs?|months?|mos?)\b(?: (?:warranty|coverage))?/g,
      (_, n, unit) => put('warranty', Number(n) * (unit.startsWith('y') ? 12 : 1)))
    .replace(/(?:(?:price|costs?)\s*(?:is|=|:)?\s*(?:\$|usd\s*)?|\$|usd\s*)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?!\d|[.,]\d)/g,
      (_, whole: string, fraction = '') => {
        const cents = Number(whole.replaceAll(',', '')) * 100 + Number(fraction.padEnd(2, '0'))
        return put('price', cents > 0 && cents <= 1e12 ? cents : undefined)
      })
    .replace(/\b(?:usd|is|with|a|and|at|for|offers?|quoted?|has|to|now|change|update)\b/g, '')
    .replace(/[\s.,:=]+/g, '')
  if (!rest && !invalid && Object.keys(patch).length) return patch
}

function gaps(quotes: readonly Draft[]) {
  return quotes.flatMap(q => fields.filter(field => q[field] === undefined).map(field => ({ name: q.name, field })))
}

function update(plan: ProposalPlan, source: string): Draft[] | undefined {
  const quotes = plan.quotes.map(item => ({ ...item }))
  const missing = gaps(quotes)
  const lone = quotes.length === 2 && missing.length === 1 ? missing[0] : undefined
  const seen: string[] = []
  const rows = source.split(/(?:\r?\n|[;|]|\s+(?:vs\.?|versus)\s+|[.,]\s+(?=\p{L}[\p{L}\d &'’-]{0,48}:))/iu)
  for (const raw of rows) {
    const row = raw.trim().replace(/^[-•] /, '')
    if (!row) continue
    const previous = quotes.find(q => normalize(row).startsWith(normalize(q.name) + ' '))
    const named = previous ? undefined : /^([\p{L}][\p{L}\d &.'’-]{0,48}?)\s*(?::\s*|\s+(?=\$))(.+)$/u.exec(row)
    const name = named?.[1].trim() ?? previous?.name ?? lone?.name
    if (!name || seen.some(s => same(name, s))) return
    seen.push(name)
    const value = named?.[2] ?? (previous ? row.slice(previous.name.length).trim() : row)
    const patch = readFields(value, lone && same(name, lone.name) ? lone.field : undefined)
    if (!patch) return
    if (!named && !previous && lone && (patch[lone.field] === undefined || Object.keys(patch).length !== 1)) return
    const existing = quotes.find(q => same(q.name, name))
    if (existing) Object.assign(existing, patch)
    else if (quotes.length < 2) quotes.push({ name, ...patch })
    else return
  }
  return seen.length ? quotes : undefined
}

type Comparison = { price: number; completion: number; warranty: number; winner?: string }
function compare(a: Quote, b: Quote, priority?: Field): Comparison {
  const delta = { price: b.price - a.price, completion: b.completion - a.completion, warranty: a.warranty - b.warranty }
  const scores = priority ? [delta[priority]] : Object.values(delta)
  const winner = Math.min(...scores) >= 0 && Math.max(...scores) > 0 ? a.name
    : Math.max(...scores) <= 0 && Math.min(...scores) < 0 ? b.name : undefined
  return { ...delta, winner }
}

// Cross-check the signed deltas by reconstruction. Independently test the
// proposed choice against the original values, including ties and tradeoffs.
export function checkComparison(a: Quote, b: Quote, result: Comparison, priority?: Field) {
  if (same(a.name, b.name) || a.price + result.price !== b.price || a.completion + result.completion !== b.completion ||
    b.warranty + result.warranty !== a.warranty) return false
  const keys = priority ? [priority] : fields
  const better = (x: Quote, y: Quote) => keys.some(k => k === 'warranty' ? x[k] > y[k] : x[k] < y[k])
  const left = better(a, b)
  const right = better(b, a)
  return result.winner === (left === right ? undefined : left ? a.name : b.name)
}

function present(plan: ProposalPlan): LocalAnswer {
  const missing = gaps(plan.quotes)
  if (!plan.quotes.length) return ask(plan, 'I’ll compare the terms, check the differences and draft a client report.\n\n' + prompt)
  if (plan.quotes.length === 1) return ask(plan, 'I have ' + plan.quotes[0].name + '. Please send the other proposal with its name, USD price, completion date and warranty.')
  if (missing.length) {
    return ask(plan, 'Could you supply the missing terms?\n\n' + missing.map(({ name, field }) => '- **' + name + '** ' + labels[field]).join('\n') +
      (missing.length === 1 ? '\n\nReply with just that value.' : '\n\nStart each line with the contractor’s name and a colon.'))
  }
  const [a, b] = plan.quotes as readonly Quote[]
  const result = compare(a, b, plan.priority)
  if (!checkComparison(a, b, result, plan.priority)) return ask(plan, 'I couldn’t verify the comparison. Please check both proposals.')
  const { price, completion, warranty, winner } = result
  const difference = (n: number, label: string) => n ? (n > 0 ? a : b).name + ' ' + label : 'Equal'
  const details = [
    '| Term | ' + a.name + ' | ' + b.name + ' |',
    '| --- | --- | --- |',
    '| Price | ' + money(a.price) + ' | ' + money(b.price) + ' |',
    '| Completion | ' + date(a.completion) + ' | ' + date(b.completion) + ' |',
    '| Warranty | ' + duration(a.warranty) + ' | ' + duration(b.warranty) + ' |',
    '', '### Differences', '',
    '- Price · ' + difference(price, 'costs ' + money(Math.abs(price)) + ' less'),
    '- Completion · ' + difference(completion, 'finishes ' + Math.abs(completion) + (Math.abs(completion) === 1 ? ' day' : ' days') + ' earlier'),
    '- Warranty · ' + difference(warranty, 'covers ' + duration(Math.abs(warranty)) + ' longer'),
  ].join('\n')
  const checked = 'Checked price, calendar days, warranty months and ranking against the supplied terms'
  const tied = !price && !completion && !warranty
  if (!winner && !tied) {
    const question = (plan.priority ? 'The proposals tie on ' + preferences[plan.priority] + '. ' : '') +
      'Which priority matters most? Choose ' + fields.filter(k => result[k]).map(k => preferences[k]).join(' or ') + '.'
    return { ...ask(plan, question + '\n\n' + details), checked }
  }
  const reason = plan.priority ? 'Your priority is ' + preferences[plan.priority] + '.' : 'This offer leads on at least one term and matches or beats the other on the rest.'
  return {
    route: 'report', planning: { ...plan, complete: true }, checked,
    content: '### Client report\n\n' + (winner ? '**Recommendation** ' + winner + '. ' + reason : 'The offers tie on all three terms. There is no clear winner.') +
      '\n\n' + details + '\n\n### Before approval\n\nConfirm both quotes cover the same work, fees and warranty exclusions.',
  }
}

export function planProposals(text: string, previous?: ProposalPlan, notes?: string): LocalAnswer | undefined {
  if (previous) {
    const priority = preference(text, previous.quotes.length === 2 && !gaps(previous.quotes).length)
    if (priority && !/[:$\d]/.test(text)) return present({ ...previous, priority })
    if (previous.complete && /^(?:please )?(?:write|prepare|draft|show|generate|make|create) (?:a |the )?(?:client )?report[.!?]*$/i.test(text)) return present(previous)
    const quotes = update(previous, text)
    if (quotes) return present({ ...previous, quotes })
    if (previous.complete && !previous.quotes.some(q => normalize(text).startsWith(normalize(q.name) + ':'))) return
    if (previous.quotes.length === 2) {
      const unanswered = gaps(previous.quotes)
      const retry = unanswered.length
        ? 'I couldn’t match that value. ' + present(previous).content
        : 'Choose one priority (lowest price, earliest completion or longest warranty) or correct a named value.'
      return ask(previous, retry)
    }
    return ask(previous, 'I couldn’t read those terms. ' + prompt)
  }
  // Only a selected user source can supply facts for a new decision.
  const selected = notes && /\$/.test(notes) && /\b(?:warranty|years?|months?)\b/i.test(notes) &&
    /\b(?:recommend|choose|pick|which (?:one|offer|bid|proposal|quote))\b/i.test(text)
  if (!proposalRequest(text) && !selected) return
  const parts = text.split(/(?:\r?\n|:\s+(?=[\p{L}][\p{L}\d &.'’-]{0,48}:))/iu)
  const request = parts.shift()!
  const plan: ProposalPlan = { kind: 'proposals', quotes: [], priority: preference(request, false) }
  const source = parts.join('\n').trim() || (selected ? notes : '')
  return present({ ...plan, quotes: (source && update(plan, source)) || [] })
}
