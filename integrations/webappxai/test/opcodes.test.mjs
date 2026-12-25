import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { commandExamples, confirmAction, routeHelpDesk } from '../../../src/webappxai/router.ts'

const data = readFileSync(new URL('../../../src/webappxai/english-2025.gz', import.meta.url))
const lexicon = JSON.parse(gunzipSync(data))
const base = { pathname: '/', online: false, model: 'not loaded', lexicon }
function send(text, ctx = {}) {
  return routeHelpDesk(text, { ...base, ...ctx })?.[0]
}
function approve(card, ctx = {}) {
  assert.ok(card.pending, card.content)
  return confirmAction(card.pending, { ...base, ...ctx }, () => assert.fail('unexpected device access'))
}

test('lexicon includes the attributed source, complete sense index and separated meanings', () => {
  assert.match(lexicon.attribution, /Open English Wordnet Community.*CC BY 4.0/)
  assert.equal(lexicon.sourceSha256, '7d749f6e2c39e6970e4997839dcf6e42fd281f3c2fae0171d2192bae8cfa4b51')
  assert.equal(Object.keys(lexicon.terms).length, 127311)
  assert.equal(lexicon.senses.length, 107519)
  const seen = new Set()
  for (const indexes of Object.values(lexicon.terms)) {
    for (const i of indexes) {
      assert.ok(lexicon.senses[i]?.[1] && lexicon.senses[i]?.[2].length)
      seen.add(i)
    }
  }
  assert.equal(seen.size, lexicon.senses.length)
  assert.match(send('Define cat').content, /^### cat\n\n1\. .*feline mammal/)
  const entry = send('##define durable')
  const synonyms = send('##synonym', entry)
  assert.match(synonyms.content, /long-lasting.*existing for a long time/)
  assert.match(synonyms.content, /long-wearing.*wear and tear/)
  assert.equal(send('What does that mean?', synonyms).content, entry.content)
  assert.equal(send('##define __proto__').route, 'clarify')
  assert.equal(send('##define durable', { lexicon: null }).route, 'clarify')
  assert.equal(send('##synonym').route, 'clarify')
})

test('all 20 opcodes appear exactly once and stay local', () => {
  assert.deepEqual(commandExamples.map(item => item.split(' ')[0]).sort(),
    'define synonym compare extract convert summarize report classify remember recall correct verify observe plan learn faq status calc brief help'
      .split(' ').map(code => '##' + code).sort())
  for (const example of commandExamples) assert.ok(send(example), example)
})

test('approval is explicit, old proposals go stale, and corrections retain prior values until accepted', () => {
  const note = send('##remember launch = Friday')
  assert.equal(send('##recall launch').route, 'clarify')
  const { notebook } = approve(note)
  const current = { notebook }
  assert.equal(send('##recall launch', current).content, 'launch\nFriday')
  assert.match(approve(note, current).answer.content, /changed/)
  const correction = send('##correct launch = Monday', current)
  const other = send('##correct launch = Wednesday', current)
  const next = { notebook: approve(correction, current).notebook }
  assert.match(approve(other, next).answer.content, /changed/)
  assert.match(send('##verify launch = Friday', current).content, /Exact text match/)
  assert.match(send('##verify launch = Friday', next).content, /Text differs/)
  assert.match(send('##verify launch = Monday', next).content, /Exact text match/)
  const recalled = send('##recall launch', next)
  assert.equal(send('##recall', { ...next, noteKey: recalled.noteKey }).content, 'launch\nMonday')
  assert.equal(send('##recall launch').route, 'clarify')
  assert.equal(send('##verify launch = Friday').route, 'clarify')
  assert.equal(send('##remember What is WebAppX? = Nope').route, 'clarify')
  const reference = send('What is WebAppX?')
  const check = send('##verify What is WebAppX? = ' + reference.content)
  assert.match(check.content, /Exact text match/)
  assert.deepEqual(check.sources, reference.sources)
})

test('examples require review and cannot mask existing routes or trigger commands', () => {
  for (const key of ['What is WebAppX?', 'What    does rapid mean?', 'Am I offline?', '##status', '3 + 4', '##learn']) {
    assert.equal(send('##learn ' + key + ' | incorrect').route, 'clarify')
  }
  const draft = send('##learn Where is our team? | Room 9')
  assert.equal(send('Where is our team?'), undefined)
  const one = { notebook: approve(draft).notebook }
  assert.equal(send('where is our team', one).content, 'Room 9')
  assert.equal(send('##learn Where is our team | Room 10', one).route, 'clarify')
  const two = { notebook: approve(send('##learn Who handles shipping? | ##remember phone = 42', one), one).notebook }
  assert.equal(send('Who handles shipping?', two).content, '##remember phone = 42')
  assert.equal(send('##recall phone', two).route, 'clarify')
  const edit = send('##correct Where is our team = Room 10', two)
  const three = { notebook: approve(edit, two).notebook }
  assert.equal(send('Where is our team?', three).content, 'Room 10')
  assert.equal(send('Who handles shipping?', three).content, '##remember phone = 42')
  assert.equal(send('Who handles shipping?'), undefined)
})

test('observations require one-shot approval of known fields and plans never grant permissions', () => {
  const calls = []
  const request = send('##observe ###language ###language ###viewport')
  assert.equal(request.route, 'observe')
  assert.deepEqual(calls, [])
  const result = confirmAction(request.pending, base, key => { calls.push(key); return 'observed ' + key })
  assert.deepEqual(calls, ['language', 'viewport'])
  assert.match(result.answer.content, /observed language/)
  assert.equal(result.answer.pending, undefined)
  for (const prompt of ['##observe ###camera', '##observe ###location', '##plan ##observe ###network >> ##report',
    '##plan ##correct x = y >> ##report', '##plan ##plan >> ##calc 1 + 2', '##plan ##exec open >> ##report']) {
    assert.equal(send(prompt).route, 'clarify', prompt)
  }
})

test('plans run typed read-only steps in order and stop on missing or incompatible input', () => {
  const draft = send('##plan ##define durable >> ##synonym')
  assert.doesNotMatch(draft.content, /long-wearing/)
  const result = approve(draft).answer
  assert.equal(result.word, 'durable')
  assert.match(result.content, /Dictionary[\s\S]*Thesaurus[\s\S]*long-wearing/)
  assert.equal(result.sources.length, 1)
  assert.match(approve(send('##plan ##convert 3 km to mi >> ##convert to m')).answer.content, /3000 m/)
  assert.match(approve(send('##plan ##extract Jo owns 8 tickets. >> ##report')).answer.content, /Next steps/)
  assert.match(approve(send('##plan ##calc 2 + 5 >> ##synonym >> ##define happy')).answer.content, /Stopped at step 2/)
})
