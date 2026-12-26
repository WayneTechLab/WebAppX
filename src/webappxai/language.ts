import { numberRequest } from './numbers-language.ts'
import type { LocalAnswer } from './router.ts'

type Op = Exclude<LocalAnswer['route'], 'clarify'>
type Request = {
  op: Op
  args: string
  value?: string
  capture?: boolean
  target?: 'selected' | 'all'
}
export type EnglishStep = Request & { phrase: string }
type Parse = EnglishStep[] | { error: string } | undefined

export const examples = {
  define: 'Define durable',
  synonym: 'Give me synonyms for quick',
  calc: 'Calculate 47 minus 13 then add 6',
  convert: 'Convert 10 km to miles then convert that to meters',
  compare: 'Compare Basic 10 seats vs Pro 25 seats',
  extract: 'Extract the details from Ana owns 12 tickets. Ben will review them on Friday.',
  summarize: 'Summarize this: The launch is delayed. Repairs are due Friday.',
  report: 'Write a report from these notes: Testing is blocked. Ana will review 8 issues on Friday.',
  classify: 'Classify this: I was charged twice for my subscription.',
  remember: 'Remember that launch is Friday',
  recall: 'Recall launch',
  correct: 'Change launch to Monday',
  verify: 'Verify that launch is Monday',
  learn: 'Learn that when I ask "Where is the review?" answer "Room 8"',
  observe: 'Observe my viewport and language',
  plan: 'Plan to define durable then give me synonyms',
  brief: 'I saw Duplicate route then I clicked Add local page',
  status: 'Show my status',
  faq: 'How do I add a page in .SYSTEMX?',
  help: 'Show help',
} satisfies Record<Op, string>

const request = (op: Op, args = ''): Request => ({ op, args })
const unquote = (s: string) => s.trim().replace(/^(?:"([^"]*)"|“([^”]*)”|'([^']*)')$/, '$1$2$3')
const polite = (s: string) => s.trim().replace(/^(?:(?:can|could|would) you )?(?:please )?/i, '').trim()
const reference = /^(?:it|that|this|them|those|the result|the same word)$/i

function vocabulary(text: string) {
  if (/^(?:what does (?:that|it) mean|definition|define(?: (?:that|it))?)$/i.test(text)) return request('define')
  const definition = /^(?:define (.+)|what does (.+) mean|(?:what is |what['’]s |give me |show me |tell me )?(?:the )?(?:meaning|definition) of (.+))$/i.exec(text)
  if (definition) return request('define', unquote(definition[1] || definition[2] || definition[3]))
  const synonyms = /^(?:(?:give(?: me)?|show(?: me)?|list|find|suggest|what are|what is|what['’]s) )?(?:(?:its|some|a|the) )?(?:synonyms?|another word|alternatives)(?: for (.+))?$/i.exec(text)
  if (synonyms && !/\b(?:when|in the context of|to describe)\b/i.test(synonyms[1] ?? '')) {
    return request('synonym', synonyms[1] && !reference.test(synonyms[1]) ? unquote(synonyms[1]) : '')
  }
}

function memory(text: string): Request | undefined {
  const example = /^(?:learn(?: that)? )?when I (?:ask|say) ["“](.+?)["”],? (?:please )?(?:answer|say|respond(?: with)?|reply(?: with)?) (.+)$/i.exec(text)
  if (example) return { op: 'learn', args: example[1], value: unquote(example[2]) }
  const capture = /^(?:remember|save) (?:this|that|it|the result|the answer) as (.+)$/i.exec(text)
  if (capture) return { op: 'remember', args: unquote(capture[1]), capture: true }
  const fact = /^(remember|save|verify|check)(?: that)? (.+?) (?:is|equals|=) (.+)$/i.exec(text)
  if (fact) {
    const op = /remember|save/i.test(fact[1]) ? 'remember' : 'verify'
    const target = op === 'verify' && reference.test(fact[2]) ? 'selected' : undefined
    return { op, args: unquote(fact[2]), value: unquote(fact[3]), target }
  }
  const change = /^(?:correct|change|update) (.+?) (?:to|=) (.+)$/i.exec(text)
  if (change && !/^(?:(?:my|the) )?(?:grammar|spelling|sentence|text|password|settings?)\b/i.test(change[1])) {
    return { op: 'correct', args: unquote(change[1]), value: unquote(change[2]),
      target: reference.test(change[1]) ? 'selected' : undefined }
  }
  const recall = /^(?:recall|remind me (?:of|about)|what (?:did I (?:save|tell you)|do you remember) about)(?: (.+))?$/i.exec(text)
  if (recall) return { op: 'recall', args: unquote(recall[1] ?? ''), target: reference.test(recall[1]) ? 'selected' : undefined }
  if (/^(?:what do you remember|(?:list|show)(?: me)? (?:my |the )?(?:saved |approved )?(?:notes|memories))$/i.test(text)) {
    return { op: 'recall', args: '', target: 'all' }
  }
}

const settings = new Map([
  ['viewport', 'viewport'], ['window size', 'viewport'], ['screen size', 'viewport'],
  ['language', 'language'], ['browser language', 'language'], ['theme', 'theme'],
  ['color scheme', 'theme'], ['motion', 'motion'], ['reduced motion', 'motion'],
  ['network', 'network'], ['connection', 'network'],
])
const observations = new Map([
  ['saw', 'vision'], ['see', 'vision'], ['heard', 'sound'], ['hear', 'sound'],
  ['clicked', 'control'], ['pressed', 'control'], ['feel', 'feeling'], ['felt', 'feeling'],
  ['noticed movement', 'motion'], ['recorded', 'data'],
])

function device(text: string) {
  if (/^(?:show|check|tell)(?: me)? (?:my |the )?(?:app |device |local |current )?status$/i.test(text)) return request('status')
  if (/^what page am I on$/i.test(text)) return request('status', '###page')
  if (/^am I (?:on|off)line$/i.test(text)) return request('status', '###network')
  if (/^is the (?:local )?model (?:loaded|ready)$/i.test(text)) return request('status', '###model')
  const observe = /^(?:observe|read|check|show)(?: me)? (.+)$/i.exec(text)
  if (observe) {
    const fields = observe[1].toLowerCase().split(/, (?:and )?| and /).map(s => settings.get(s.replace(/^(?:my |the )/, '')))
    if (fields.every(Boolean)) return request('observe', fields.map(field => '###' + field).join(' '))
    if (/^observe /i.test(text)) return request('observe')
  }
  const note = /^(?:I (saw|see|heard|hear|clicked|pressed|feel|felt|noticed movement|recorded) |(?:describe|report) (?:an? )?(?:issue|problem):\s*)(.+)$/i.exec(text)
  if (note) return request('brief', '###' + (observations.get(note[1]?.toLowerCase()) ?? 'vision') + ' ' + unquote(note[2]))
}

function textWork(text: string) {
  const compare = /^compare (?:(?:these|the following)(?: two)? (?:proposals|plans|options|texts): )?(.+)$/i.exec(text)
  if (compare) {
    const sides = /^(.+?) (?:vs\.?|versus|with|and) (.+)$/i.exec(compare[1])
    if (sides && !/\b(?:for|in terms of|to decide|and explain) /i.test(sides[2])) {
      return request('compare', unquote(sides[1]) + ' | ' + unquote(sides[2]))
    }
    if (/^(?:these|those|them|the two)(?: (?:two )?(?:proposals|plans|options|texts))?$/i.test(compare[1])) return request('compare')
    return
  }
  // Only complete instructions and supplied source text belong here. Requests
  // with additional constraints (e.g. "in one sentence") stay with the model.
  const extract = /^(?:extract|pull out)(?: (?:the )?(?:important |key )?(?:details|dates|facts|information|names(?: and dates)?|quantities))?(?: (?:from )?(?:this(?: text)?|it|that|them|these notes|the text|the following))?(?:(?: from |:\s*)(.+))?$/i.exec(text)
  if (extract) return request('extract', unquote(extract[1] ?? ''))
  const summarize = /^(?:summari[sz]e|give me a summary of)(?: (?:it|that|this|them|these notes|the (?:results|details|text|steps|following)))?(?:\s*:\s*(.+))?$/i.exec(text)
  if (summarize) return request('summarize', unquote(summarize[1] ?? ''))
  const report = /^(?:(?:write|create|prepare|draft|make|generate) (?:me )?(?:a |the )?(?:short |professional )?(?:client |project |status )?report|turn (?:that|this|it|them|these notes) into a (?:client )?report)(?: for (?:the |my |a )?client)?(?: (?:from|on|using) (?:it|that|this|them|(?:these |my )?notes|the results))?(?:\s*:\s*(.+))?$/i.exec(text)
  if (report) return request('report', unquote(report[1] ?? ''))
  const classify = /^(?:classify|categorize)(?: (?:this|that|it|them)(?: (?:message|request|ticket))?)?(?:\s*:\s*(.+))?$/i.exec(text)
  if (classify) return request('classify', unquote(classify[1] ?? ''))
}

function clause(phrase: string, knownFAQ: (query: string) => boolean): Request | undefined {
  const raw = polite(phrase).replace(/^show me how to /i, 'How do I ')
  if (knownFAQ(raw)) return request('faq', raw)
  const text = raw.replace(/[.?!]+$/, '').trim()
  if (/^(?:(?:show|list|give)(?: me)? (?:the |available )?)?(?:help|local commands|commands|examples|what can you do)$/i.test(text)) return request('help')
  const faq = /^(?:show|search|find|look up|check)(?: me)? (?:the )?(?:faq|docs|documentation)(?: for| about| on|:)? (.+)$/i.exec(text)
  if (faq) return request('faq', unquote(faq[1]).replace(/^(?:adding|creating) /i, 'add '))
  const math = numberRequest(text)
  if (math) return math
  if (/^(?:now )?(?:add|subtract|multiply(?: it)? by) -?\d+$/i.test(text)) return request('calc', text.toLowerCase())
  if (/^(?:explain(?: (?:that|it|the (?:answer|result|calculation)))?(?: in (?:one|a) sentence)?|how did you get (?:that|the answer))$/i.test(text)) {
    return request('calc', text.toLowerCase())
  }
  return vocabulary(text) ?? textWork(raw) ?? textWork(text) ?? device(text) ?? memory(text)
}

// Delimiters inside quoted values are data. Strong boundaries are explicit
// sequencing words. A comma or "and" needs a recognizable next verb.
const boundary = /(?:[,;.]?\s+(?:and )?then |;\s*|(?:, (?:and )?| and )(?=(?:please |now )?(?:define|give|show|list|find|what are|calculate|convert|add|subtract|multiply|explain|compare|extract|pull out|summari[sz]e|write|create|prepare|draft|make|generate|turn|classify|categorize|remember|save|recall|correct|change|verify|learn|observe|check|plan|I (?:saw|heard|clicked|pressed|felt))\b))/gi
const quoted = /"[^"]*"|“[^”]*”|(?<!\w)'[^'\n]*'(?!\w)/g
function splitSteps(text: string) {
  const masked = text.replace(quoted, match => 'x'.repeat(match.length))
  const steps: string[] = []
  let start = 0
  for (const separator of masked.matchAll(boundary)) {
    steps.push(text.slice(start, separator.index).trim())
    start = separator.index + separator[0].length
  }
  steps.push(text.slice(start).trim())
  return steps
}

export function parseEnglish(input: string, knownFAQ: (query: string) => boolean): Parse {
  if (input.length > 2000 || input.includes('##')) return
  if (input.includes('\n') && !/:\s*\n/.test(input)) return
  let text = polite(input.replace(/\s+/g, ' '))
  const plan = /^(?:(?:make|create|show me|build) a )?plan(?: to| for|:)\s+/i.exec(text)
  if (plan) text = text.slice(plan[0].length)
  // A list of actions can share one block of source text after the colon.
  // In that form the entire block is literal, even when it contains "then".
  const colon = text.replace(quoted, match => 'x'.repeat(match.length)).search(/(?<!\d):/)
  const phrases = splitSteps(colon > 0 ? text.slice(0, colon) : text)
  let sourceIndex = phrases.length
  if (colon > 0) {
    // Attach the source to the first consecutive text action lacking input.
    // A colon in another request (e.g. "report an issue: ...") also shields
    // its entire payload from step parsing.
    while (sourceIndex > 0 && textWork(phrases[sourceIndex - 1])?.args === '') sourceIndex--
    if (sourceIndex === phrases.length) phrases[sourceIndex - 1] += text.slice(colon)
  }
  const result: EnglishStep[] = []
  if (plan) result.push({ op: 'plan', args: '', phrase: plan[0].trim() })
  for (const [index, phrase] of phrases.entries()) {
    const part = clause(phrase, knownFAQ)
    if (!part) {
      if (index === 0) return
      return { error: 'I could not match step ' + (index + 1) + '. Try a shorter request, or put quoted text in double quotes. No steps ran.' }
    }
    if (index === sourceIndex) {
      part.args = unquote(text.slice(colon + 1))
      result.push({ ...part, phrase: phrase + text.slice(colon) })
    } else result.push({ ...part, phrase })
  }
  if (result.length > 20) return { error: 'Use up to 20 local steps per request. No steps ran.' }
  return result
}
