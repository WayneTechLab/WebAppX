import type { LocalAnswer, LocalContext, Operation } from './router.ts'

// Each row represents one sense. Terms share the same definition and synonym
// list by index, keeping homonyms separate without duplicating definitions.
type Sense = [id: string, definition: string, members: string[]]
export type Lexicon = { terms: Record<string, number[]>; senses: Sense[] }

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/’/g, "'")
const parts = new Map([['n', 'noun'], ['v', 'verb'], ['a', 'adjective'], ['s', 'adjective'], ['r', 'adverb']])

function lookup(route: 'define' | 'synonym', args: string, context: LocalContext): LocalAnswer {
  const word = (args || context.word || '').replace(/^[“"]|[”"]$/g, '').trim()
  const key = normalize(word)
  if (!key || key.length > 160) return { route: 'clarify', content: 'Enter a word or phrase, or reply to a dictionary entry.' }
  const { lexicon } = context
  if (!lexicon) return { route: 'clarify', content: 'The English dictionary is unavailable. Open Help while connected and wait for Dictionary ready.' }
  if (!Object.hasOwn(lexicon.terms, key)) return { route: 'clarify', content: 'No entry in the offline dictionary. Check the spelling or try the base form.' }
  const matches = lexicon.terms[key].map(i => lexicon.senses[i])
  // Prefer the user's capitalization (cat before CAT) and retain sense order.
  matches.sort((a, b) => Number(b[2].includes(word)) - Number(a[2].includes(word)))
  const rows: string[] = []
  for (const [id, definition, members] of matches) {
    const alternatives = members.filter(term => normalize(term) !== key)
    if (route === 'synonym' && !alternatives.length) continue
    const part = parts.get(id.slice(-1)) ?? 'word'
    rows.push(route === 'define'
      ? '**' + part + '** · ' + definition
      : '**' + alternatives.join(', ') + '** · ' + part + ' · ' + definition)
    if (rows.length === 4) break
  }
  const body = rows.length ? rows.map((row, n) => (n + 1) + '. ' + row).join('\n')
    : 'No same-sense alternatives listed. Reply with `##define` to see the meanings.'
  return {
    route, word, content: '### ' + word + '\n\n' + body,
    sources: [{ path: 'Open English Wordnet 2025', url: 'https://en-word.net/' }],
  }
}

export const wordOperations: Record<string, Operation> = {
  '##define': { label: 'Look up a meaning', example: 'durable', run: (args, context) => lookup('define', args, context) },
  '##synonym': { label: 'Find synonyms', example: 'quick', run: (args, context) => lookup('synonym', args, context) },
}

export function wordQuestion(text: string, context: LocalContext) {
  const question = text.normalize('NFKC').replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trim()
  if (context.word && /^(?:synonyms?|another word|definition|what does that mean)$/i.test(question)) {
    return lookup(/^(definition|what)/i.test(question) ? 'define' : 'synonym', '', context)
  }
  const match = /^(?:define (.+)|what does (.+) mean|(?:synonyms? for|give me (?:a synonym|another word) for) (.+))$/i.exec(question)
  if (match) return lookup(match[3] ? 'synonym' : 'define', match[1] || match[2] || match[3], context)
}
