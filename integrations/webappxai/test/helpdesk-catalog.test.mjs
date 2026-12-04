import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const root = new URL('../../../', import.meta.url)

test('every catalog question resolves to its answer and pinned source links', async () => {
  const [catalogText, source] = await Promise.all([
    readFile(new URL('src/webappxai/helpdesk-faq.json', root), 'utf8'),
    readFile(new URL('src/webappxai/faq.ts', root), 'utf8'),
  ])
  const catalog = JSON.parse(catalogText)
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const exports = {}
  const requireCatalog = path => {
    assert.equal(path, './helpdesk-faq.json')
    return catalog
  }
  new Function('require', 'exports', outputText)(requireCatalog, exports)
  const { findHelpDeskAnswer } = exports

  const ids = new Set()
  const answers = new Set()
  for (const entry of catalog.entries) {
    assert.ok(entry.id && !ids.has(entry.id), entry.id)
    const answerKey = entry.answer.normalize('NFKC').toLowerCase().trim()
      .replace(/[.!?]+$/, '').trim().replace(/\s+/g, ' ')
    assert.ok(answerKey && !answers.has(answerKey), entry.id)
    ids.add(entry.id)
    answers.add(answerKey)
    assert.ok(entry.questions.length > 0 && entry.sources.length > 0, entry.id)
    const revision = entry.revision ?? catalog.revision
    assert.match(revision, /^[a-f0-9]{40}$/, entry.id)
    const sources = entry.sources.map(path => ({
      path,
      url: 'https://github.com/WayneTechLab/WebAppX/blob/' + revision + '/' + path,
    }))
    for (const question of entry.questions) {
      assert.ok(question.trim(), entry.id)
      assert.deepEqual(findHelpDeskAnswer(question), { content: entry.answer, sources }, question)
    }
  }

  const canonical = 'Will a phone keyboard’s curly apostrophe stop a WebAppXai FAQ from matching?'
  const answer = findHelpDeskAnswer(canonical)
  assert.ok(answer)
  assert.deepEqual(findHelpDeskAnswer("  WILL A PHONE KEYBOARD'S CURLY APOSTROPHE STOP A WEBAPPXAI FAQ\nFROM MATCHING?!  "), answer)
  assert.equal(findHelpDeskAnswer('Will a phone keyboard’s curly apostrophe, stop a WebAppXai FAQ from matching?'), undefined)
  assert.equal(findHelpDeskAnswer('Can the moon renew my library card?'), undefined)
})
