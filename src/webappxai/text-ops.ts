import type { Operation } from './router.ts'

// Only the user's source text travels across a selected reply. Never parse
// the rendered report or another answer as a new instruction.
function textOperation(
  route: 'compare' | 'extract' | 'summarize' | 'report' | 'classify',
  label: string,
  example: string,
  render: (source: string) => string | undefined,
): Operation {
  return {
    label, example,
    run(args, context) {
      const textInput = args.trim() || context.textInput?.trim()
      const content = textInput && textInput.length <= 2000 && render(textInput)
      if (content && textInput) {
        const answer = { route, content, textInput, ...(!args && context.textSources ? { sources: context.textSources } : {}) }
        if (route !== 'report' && route !== 'summarize') return answer
        return checkSourceText(route, content, textInput)
          ? { ...answer, checked: 'Checked wording against the supplied text' }
          : { route: 'clarify', content: 'I couldn’t trace the statements to your text. Please send the notes as plain sentences.' }
      }
      const hint = route === 'compare' ? 'Separate two texts with | or vs.' : 'Supply text or reply to a text answer.'
      return { route: 'clarify', content: hint + ' Try ##' + route + ' ' + example }
    },
  }
}

const unique = (items: string[]) => [...new Set(items)]
const words = (s: string) => unique(s.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [])
const list = (items: string[]) => items.length ? items.join(', ') : '—'
const bullets = (items: string[]) => items.map(item => '- ' + item).join('\n')

function sentences(source: string) {
  // Preserve whole list items and avoid treating headings or step numbers
  // in a source-linked FAQ as independent summary sentences.
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('en', { granularity: 'sentence' }) : undefined
  const lines = source.split(/\r?\n/).flatMap(line => {
    if (/^#{1,6} /.test(line)) return []
    if (/^(?:\d+\.|[-*]) /.test(line)) return [line.replace(/^(?:\d+\.|[-*]) /, '')]
    return segmenter ? Array.from(segmenter.segment(line), s => s.segment) : line.split(/(?<=[.!?])\s+/)
  })
  return unique(lines.map(line => line.trim()).filter(Boolean))
}

// Keep dates and times intact. Removing them before counting prevents the day,
// year or minutes from being misreported as separate measurements.
const when = /\b(?:\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|yesterday|\d{1,2}:\d{2}(?:\s?[ap]\.?m)?|\d{1,2}\s?[ap]\.?m)\b/gi
const month = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
const day = '\\d{1,2}(?:st|nd|rd|th)?'
const datesAndTimes = new RegExp('\\b(?:' + day + ' ' + month + '|' + month + ' ' + day + ')(?:,? \\d{4})?\\b|' + when.source, 'gi')
const amount = /(?<![\p{L}\d])[-+]?[$€£]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:%|\s+(?!(?:of|on|at|in|to|from|by|for|and|or|are|were|was|is|will|with|than|more|less|vs)\b)\p{Ll}[\p{L}-]*)?/gu
const relationship = /\b(?:leads?|owns?|assigned|manages?|reports? to|responsible for|reviews?|chairs?|heads?|completed|handled|paid|shipped|delivered|closed|submitted|scheduled|sent|will)\b/i
const action = /\b(?:must|needs? to|will|due|next steps?|action|follow up|to do|please|should|plans? to)\b/i
const concern = /\b(?:risk|blocked|blocking|delay(?:ed)?|error|failed|overdue|issue|unresolved)\b/i

function facts(source: string) {
  const quantities = unique(source.replace(datesAndTimes, ' ').match(amount) ?? [])
  const dates = unique(source.match(datesAndTimes) ?? [])
  // Capitalization alone is weak evidence. Only list single names when an
  // action or an explicit role provides context. Preserve the full statement.
  const names: string[] = []
  const linked = sentences(source).filter(line => {
    const clean = line.replace(datesAndTimes, ' ')
    const roles = relationship.test(line) || /\b(?:owner|manager|name|assignee|contact)\s*[:=]/i.test(line)
    const candidates = clean.match(/(?<![\p{L}\d])\p{Lu}[\p{L}’'-]+(?:\s+\p{Lu}[\p{L}’'-]+){0,3}/gu) ?? []
    for (const name of candidates) {
      if (/^(The|This|That|We|He|She|They|On|At|Next|Please|Owner|Manager|Assignee|Name|Contact|Team|Project|Review|Action)\b/.test(name)) continue
      if (roles || name.includes(' ')) names.push(name)
    }
    return roles || (clean !== line && Boolean(clean.match(amount)))
  })
  const fields = [
    { label: 'Possible names', values: unique(names) },
    { label: 'Dates and times', values: dates },
    { label: 'Quantities', values: quantities },
  ]
  const details = bullets(fields.map(({ label, values }) => '**' + label + '** ' + list(values)))
  return { fields, details, linked }
}

function extract(source: string) {
  const { details, linked } = facts(source)
  return details + (linked.length ? '\n\n### Linked statements\n\n' + bullets(linked) : '')
}

// Select up to two whole sentences, keeping the original order and wording.
function summarize(source: string) {
  const lines = sentences(source)
  if (lines.length === 1) return lines[0]
  const tokens = lines.map(line => words(line).filter(word => word.length > 3))
  const frequency = new Map<string, number>()
  for (const word of tokens.flat()) frequency.set(word, (frequency.get(word) ?? 0) + 1)
  const ranked = lines.map((line, i) => {
    const repeated = tokens[i].filter(word => (frequency.get(word) ?? 0) > 1).length
    const score = Math.min(repeated, 3) + Number(i === 0) + Number(/\d/.test(line)) +
      2 * Number(action.test(line)) + 2 * Number(concern.test(line))
    return { i, score }
  })
  return ranked.sort((a, b) => b.score - a.score).slice(0, lines.length === 2 ? 1 : 2)
    .sort((a, b) => a.i - b.i).map(({ i }) => lines[i]).join(' ')
}

function report(source: string) {
  const lines = sentences(source)
  if (!lines.length) return
  const risks = lines.filter(line => concern.test(line))
  const next = lines.filter(line => action.test(line))
  const { details, linked } = facts(source)
  return [
    '### Summary', summarize(source),
    '### Details from your notes', details,
    ...(linked.length ? ['### Linked statements', bullets(linked)] : []),
    ...(risks.length ? ['### Items to review', bullets(risks)] : []),
    '### Next steps', next.length ? bullets(next) : 'No explicit next step found. Confirm the action, owner and deadline.',
  ].join('\n\n')
}

// Check the actual rendered text. A number appearing somewhere in the notes
// is insufficient evidence for an attribution to a different person.
export function checkSourceText(route: 'report' | 'summarize', content: string, source: string) {
  const lines = sentences(source)
  const blocks = content.split('\n\n')
  if (route === 'report' && blocks.shift() !== '### Summary') return false
  const summary = blocks.shift()
  if (!summary || !lines.some((line, i) => summary === line ||
    (summary.startsWith(line + ' ') && lines.indexOf(summary.slice(line.length + 1)) > i))) return false
  if (route === 'summarize') return !blocks.length
  if (blocks.shift() !== '### Details from your notes' || blocks.shift() !== facts(source).details) return false
  while (blocks.length) {
    const heading = blocks.shift()
    const body = blocks.shift()
    if (!body || !['### Linked statements', '### Items to review', '### Next steps'].includes(heading!)) return false
    const last = heading === '### Next steps'
    if (last && blocks.length) return false
    if (last && body === 'No explicit next step found. Confirm the action, owner and deadline.') return !lines.some(line => action.test(line))
    if (!body.split('\n').every(row => row.startsWith('- ') && lines.includes(row.slice(2)))) return false
    if (last) return true
  }
  return false
}

function compare(source: string) {
  const sides = source.split(/\||\s+(?:vs\.?|versus)\s+/i).map(side => side.trim())
  if (sides.length !== 2 || sides.some(side => !side)) return
  const [left, right] = sides
  const a = words(left)
  const b = words(right)
  const shared = a.filter(word => b.includes(word))
  const only = (terms: string[]) => list(terms.filter(word => !shared.includes(word)))
  const [first, second] = sides.map(side => facts(side).fields)
  const rows = [
    ['Detail', 'First', 'Second'], ['---', '---', '---'],
    ['Input', left, right], ['Unique terms', only(a), only(b)],
  ]
  first.forEach(({ label, values }, i) => {
    const other = second[i].values
    if (values.length || other.length) rows.push([label, list(values), list(other)])
  })
  return rows.map(row => '| ' + row.join(' | ') + ' |').join('\n') + '\n\n**Shared terms** ' + list(shared)
}

const categories: [string, RegExp][] = [
  ['Billing', /\b(?:bill(?:ing)?|payments?|charg(?:e|ed|es)|refunds?|invoices?|subscriptions?)\b/gi],
  ['Account access', /\b(?:log ?in|sign ?in|password|locked out|verification code)\b/gi],
  ['Support', /\b(?:bugs?|issues?|errors?|crashes|crash|broken|fails?|failed|help|not working)\b/gi],
  ['Feature request', /\b(?:please add|would like|feature request|could you add|wish|suggestion)\b/gi],
  ['Feedback', /\b(?:thanks|thank you|feedback|love|great|happy|disappointed)\b/gi],
  ['Sales', /\b(?:pricing|quote|demo|purchase|buy|sales)\b/gi],
  ['HR', /\b(?:payroll|onboarding|employees?|benefits?|time off|hiring)\b/gi],
]

function classify(source: string) {
  const hits = categories.map(([name, rule]) => ({ name, terms: unique(source.toLowerCase().match(rule) ?? []) }))
    .filter(item => item.terms.length).sort((a, b) => b.terms.length - a.terms.length)
  if (!hits.length) return '**Unclassified** No matching Help Desk keywords. Review the message manually.'
  const best = hits.filter(item => item.terms.length === hits[0].terms.length)
  return (best.length > 1 ? '**Possible categories** ' : '**Suggested category** ') +
    best.map(item => item.name).join(' or ') + '\n\n**Matched keywords** ' + list(best.flatMap(item => item.terms))
}

const notes = 'Ana Reyes leads the review on Friday. Ben owns 12 tickets.'
export const textOperations: Record<string, Operation> = {
  '##compare': textOperation('compare', 'Compare two texts', 'Basic plan 10 seats | Pro plan 25 seats', compare),
  '##extract': textOperation('extract', 'Extract details', notes, extract),
  '##summarize': textOperation('summarize', 'Summarize text', 'The launch is delayed. Repairs are due Friday. The team met today.', summarize),
  '##report': textOperation('report', 'Draft a report', 'Testing is blocked. Ana will review 8 issues on Friday.', report),
  '##classify': textOperation('classify', 'Classify a request', 'I was charged twice for my subscription.', classify),
}
