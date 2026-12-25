import catalog from './helpdesk-faq.json' with { type: 'json' }

function normalize(question: string) {
  return question.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'")
    .trim().replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ')
}

const completionText = (value: string) => value.normalize('NFKC').toLowerCase()
  .replace(/[‘’]/g, "'").trimStart().replace(/\s+/g, ' ')

const completions: { question: string; key: string; id: string }[] = []
const clientTopics = [
  "systemx-lan-add-page",
  "webappx-overview",
  "setup-guide",
  "systemx-overview",
  "restore-point-limit",
  "cms-editor-recovery-support-helpdesk-backup-buffer",
  "crm-contact-merge-opportunities",
  "payroll-period-length",
  "hr-contractor-navigation-management-checklist",
  "portal-persistence-first-read-fails",
  "helpdesk-chat-control-suggestion-draft",
  "webappxai-local-model-gateway-relative-path",
  "lan-local-page-fixture-helpdesk-route-format",
  "lan-local-page-fixture-helpdesk-duplicate-route",
  "lan-source-editor-controls-helpdesk-page-model-save",
  "cms-workflow-missing",
  "webappxai-lookup-helpdesk-smart-apostrophe",
  "webappxai-packaging-weight-pin",
  "webappx-help-panel-faq-contact-route",
  "helpdesk-faq-access"
]
type Entry = typeof catalog.entries[number]
const answers = new Map<string, Entry>()
const topics = new Map<string, Entry>()
for (const entry of catalog.entries) {
  if (topics.has(entry.id)) throw new Error('Duplicate Help desk topic: ' + entry.id)
  topics.set(entry.id, entry)
  for (const question of entry.questions) {
    const key = normalize(question)
    if (answers.has(key)) throw new Error('Duplicate Help desk question: ' + question)
    answers.set(key, entry)
    if (question.endsWith('?')) completions.push({ question, key: completionText(question), id: entry.id })
  }
}

const topicRank = new Map(clientTopics.map((id, rank) => [id, rank]))
completions.sort((a, b) => (topicRank.get(a.id) ?? Infinity) - (topicRank.get(b.id) ?? Infinity))

export function suggestHelpDeskQuestions(draft: string): string[] {
  if (draft.includes('\n') || draft.trim().length < 5 || answers.has(normalize(draft))) return []
  const prefix = completionText(draft)
  const matches: string[] = []
  const topics = new Set<string>()
  for (const { id, key, question } of completions) {
    if (topics.has(id) || key.length <= prefix.length || !key.startsWith(prefix)) continue
    topics.add(id)
    matches.push(question)
    if (matches.length === 3) break
  }
  return matches
}

export function suggestHelpDeskQuestion(draft: string) {
  return suggestHelpDeskQuestions(draft)[0]
}

function formatAnswer(entry?: Entry) {
  if (!entry) return
  return {
    content: entry.answer,
    sources: entry.sources.map(path => ({
      path,
      url: `https://github.com/WayneTechLab/WebAppX/blob/${"revision" in entry ? entry.revision : catalog.revision}/${path}`,
    })),
  }
}

export function findHelpDeskAnswer(question: string) {
  return formatAnswer(answers.get(normalize(question)))
}

export function findHelpDeskTopic(id: string) {
  return formatAnswer(topics.get(id))
}

// Index unordered tags only when requested. Opposite meanings can share all
// the same words, so preserve every candidate and let the caller disambiguate.
const signatures = new Map<string, string[]>()
const signature = (words: string[]) => words.slice().sort().join(' ')

export function helpDeskTopicIds(words: string[]) {
  if (!signatures.size) {
    for (const id of topics.keys()) {
      const key = signature(id.split(/[-_]/))
      const matches = signatures.get(key)
      if (matches) matches.push(id)
      else signatures.set(key, [id])
    }
  }
  return signatures.get(signature(words)) ?? []
}

function isPilotAcknowledgment(text: string) {
  return /^(?:i (?:have|noted|remember) (?:the )?(?:character and (?:setting|place)|setting and (?:the )?important object|two (?:briefings|schedules)|trial (?:notes|results)|both (?:entries|appointments|pickups))|i (?:updated|noted) the (?:named entry|briefing|appointment))$/.test(normalize(text))
}

export function isIncompletePilotReply(text: string, prompt: string) {
  const reply = normalize(text)
  const question = normalize(prompt)
  if (!reply || isPilotAcknowledgment(reply) || /<fact[0-9]{2}>/i.test(text)) return true
  if (question.length >= 20) {
    const first = reply.indexOf(question)
    if (first !== -1 && (reply === question || reply.indexOf(question, first + question.length) !== -1)) return true
  }
  // A story about a named character should at least mention that character.
  const character = /\b(?:story|tale)\s+about\s+([A-Z][a-z]+)\s+the\s+(?:cat|dog|rabbit|fox|bird)\b/.exec(prompt)?.[1]
  return Boolean(character && !new RegExp('\\b' + character + '\\b', 'i').test(text))
}
