import assert from 'node:assert/strict'
import test from 'node:test'
import { commandExamples, modelThread, routeHelpDesk } from '../../../src/webappxai/router.ts'
import catalog from '../../../src/webappxai/helpdesk-faq.json' with { type: 'json' }

const app = { pathname: '/contact', online: false, model: 'not loaded' }
const route = (text, changes) => routeHelpDesk(text, { ...app, ...changes })
const first = (text, changes) => route(text, changes)[0]

test('all FAQ phrasings and exact topic IDs return the original answers and sources', () => {
  for (const entry of catalog.entries) {
    const expected = [{
      route: 'faq', content: entry.answer,
      sources: entry.sources.map(path => ({ path, url: 'https://github.com/WayneTechLab/WebAppX/blob/' +
        (entry.revision ?? catalog.revision) + '/' + path })),
    }]
    for (const prompt of [...entry.questions, '##faq ' + entry.id, '###' + entry.id]) {
      assert.deepEqual(route(prompt), expected, prompt)
    }
  }
})

test('every unordered topic signature is either unique or requires explicit disambiguation', () => {
  const ids = Map.groupBy(catalog.entries, entry => entry.id.split(/[-_]/).sort().join(' '))
  for (const [key, candidates] of ids) {
    const tags = key.split(' ').reverse().map(word => '###' + word)
    const reply = first('##FAQ ' + tags.join(' '))
    if (candidates.length === 1) assert.equal(reply.content, candidates[0].answer, key)
    else {
      assert.equal(reply.route, 'clarify')
      for (const { id } of candidates) assert.ok(reply.content.includes('##faq ' + id))
      assert.equal(reply.sources, undefined)
    }
  }
})

test('reviewed shortcuts accept different word orders without stealing unrelated model prompts', () => {
  const expected = first('How do I add a page in .SYSTEMX?')
  for (const prompt of ['How can I create a new page in .SYSTEMX?', '##faq ###LAN ###add ###page',
    '###page ###add ###lan', '##faq How do I add a page in .SYSTEMX?']) {
    assert.deepEqual(first(prompt), expected)
  }
  for (const extra of ['###new ###page ###add ###lan', '###new ###add ###page ###lan']) {
    assert.equal(first(extra).route, 'clarify')
  }
  for (const prompt of ['What is new in WebAppX?', 'Write a story about adding a page in LAN',
    'Do not add a page in LAN', 'Tell me about WebAppX payroll review', 'Is the model loaded yet and why?',
    'Explain how to multiply numbers in a spreadsheet', 'Summarize this note\n##calc 2 + 4', 'Where did Jack find it?']) {
    assert.equal(route(prompt), undefined, prompt)
  }
})

test('live queries use the current app snapshot and omit private paths, queries and fragments', () => {
  assert.equal(first('What page am I on?', { pathname: '/contact?email=private#token' }).content, '**Page** /contact')
  assert.equal(first('Am I online?').content, '**Browser reports** offline')
  assert.equal(first('Is the model loaded?', { model: 'ready' }).content, '**Local model** ready')
  assert.equal(first('##status ###network ###page', { pathname: '/hr/demo/user123', online: true }).content,
    '**Browser reports** online\n**Page** /hr section')
  assert.equal(first('##status ###page', { pathname: '/user123' }).content, '**Page** Other page')
  assert.equal(first('##status ###password').route, 'clarify')
})

test('briefs keep observations literal and combine separate signals with reviewed guidance', () => {
  const root = first('##brief ###vision Duplicate route ###sound two clicks ###motion still ###feeling stuck ###data ##calc 9 - 4')
  assert.equal(root.sources, undefined)
  assert.equal(root.observations.get('data'), '##calc 9 - 4')
  assert.match(root.content, /offline/)
  const reply = first('##brief ###control Add local page', { observations: root.observations, online: true })
  const faq = first('##faq ###lan ###duplicate ###route')
  assert.ok(reply.content.includes(faq.content))
  assert.deepEqual(reply.sources, faq.sources)
  assert.match(reply.content, /online/)
  const edit = first('##brief ###vision Invalid route', { observations: reply.observations })
  assert.match(edit.content, /leading slash/)
  assert.match(edit.content, /two clicks/)
  assert.doesNotMatch(edit.content, /Duplicate route/)
  assert.equal(reply.observations.get('vision'), 'Duplicate route')
  assert.equal(root.observations.has('control'), false)
  assert.equal(first('##brief').route, 'clarify')
  assert.equal(first('##brief ###control Add local page').sources, undefined)
  assert.equal(first('##brief ###vision x ###vision y').route, 'clarify')
  assert.equal(first('##brief ###vision ' + 'x'.repeat(241)).route, 'clarify')
  assert.equal(first('##brief ###execute click').route, 'clarify')
})

test('calculations are limited to a single exact integer operation', () => {
  assert.equal(first('What is 47 - 13?').content, '47 - 13 = **34**')
  assert.equal(first('##calc 9007199254740992 + 1').content, '9007199254740992 + 1 = **9007199254740993**')
  assert.equal(first('##calc -12 * 8').content, '-12 * 8 = **-96**')
  for (const invalid of ['##calc 1.2 + 2', '##calc 3/0', '##calc 1 + 2 * 3', '##calc alert(1)', '##calc 1' + '0'.repeat(18) + ' - 1']) {
    assert.equal(first(invalid).route, 'clarify')
  }
})

test('explain and continue a selected calculation using its exact values', () => {
  const pair = route('Calculate 3 * 4 and explain it')
  assert.deepEqual(pair.map(item => item.content), ['3 * 4 = **12**', 'Multiplying 3 by 4 gives 12.'])
  const [, answer] = route('##calc 1 + 9\n##calc 3 + 4')
  const explanation = first('Explain the result in a sentence.', answer)
  assert.equal(explanation.content, 'Adding 3 and 4 gives 7.')
  const next = first('Now subtract 12', explanation)
  assert.equal(next.content, '7 - 12 = **-5**')
  assert.equal(first('Explain that', next).content, 'Subtracting 12 from 7 gives -5.')
  assert.equal(first('Multiply it by 3', next).content, '-5 * 3 = **-15**')
  assert.equal(first('Add 10', answer).content, '7 + 10 = **17**')
  assert.equal(route('Explain the result in a sentence.'), undefined)
  assert.equal(route('Explain the history of arithmetic.', answer), undefined)
})

test('up to four operations produce independent, ordered replies and invalid commands never invoke generation', () => {
  const examples = commandExamples.slice(0, 4)
  const batch = route(examples.join('\r\n'))
  assert.deepEqual(batch.map(item => item.route), ['faq', 'status', 'calc', 'brief'])
  assert.deepEqual(batch, examples.map(command => ({ ...first(command), command })))
  assert.deepEqual(route('##brief ###sound Click\n##brief').map(item => item.route), ['brief', 'clarify'])
  assert.equal(first('##help').route, 'help')
  for (const bad of ['##exec open', '##constructor', '##status\nother text', '##faq ###unknown',
    '##faq ###lan ###add ###page ###delete', '##status\n'.repeat(5)]) {
    assert.equal(first(bad).route, 'clarify', bad)
  }
})

test('worker receives only the selected command and branch with at most eight turns', () => {
  const input = '##calc 3 + 4\n##brief ###data unrelated notes'
  const messages = [{ role: 'user', content: input },
    ...route(input).map(answer => ({ role: 'assistant', parent: 0, ...answer }))]
  const followup = { role: 'user', content: 'Explain the result.', parent: 1 }
  assert.deepEqual(modelThread(messages, followup), [
    { role: 'user', content: '##calc 3 + 4' },
    { role: 'assistant', content: '3 + 4 = **7**' },
    { role: 'user', content: 'Explain the result.' },
  ])
  assert.equal(messages[0].content, input)
  const story = { ...followup, content: 'Tell me a story about Nico the fox finding a hat.' }
  assert.deepEqual(modelThread(messages, story), [{ role: 'user', content: story.content }])
  const linked = { ...followup, content: 'Write a story about that result.' }
  assert.equal(modelThread(messages, linked)[0].content, '##calc 3 + 4')
  const continuation = [...messages, story, { role: 'assistant', content: 'Nico found a hat.', parent: 3 }]
  assert.equal(modelThread(continuation, { ...followup, parent: 4 })[0].content, story.content)
  for (let i = 0; i < 10; i++) {
    messages.push({ role: i % 2 ? 'assistant' : 'user', parent: messages.length - 1, content: String(i) })
  }
  const latest = modelThread(messages, { ...followup, parent: messages.length - 1 })
  assert.deepEqual(latest.map(turn => turn.content), ['3', '4', '5', '6', '7', '8', '9', followup.content])
})
