import catalog from './helpdesk-faq.json'

function normalize(question: string) {
  return question.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'")
    .trim().replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ')
}

const answers = new Map<string, typeof catalog.entries[number]>()
for (const entry of catalog.entries) {
  for (const question of entry.questions) {
    const key = normalize(question)
    if (answers.has(key)) throw new Error('Duplicate Help desk question: ' + question)
    answers.set(key, entry)
  }
}

export function findHelpDeskAnswer(question: string) {
  const entry = answers.get(normalize(question))
  if (!entry) return
  return {
    content: entry.answer,
    sources: entry.sources.map(path => ({
      path,
      url: `https://github.com/WayneTechLab/WebAppX/blob/${"revision" in entry ? entry.revision : catalog.revision}/${path}`,
    })),
  }
}
