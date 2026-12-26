import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmAction, modelThread, replyContext, routeHelpDesk } from '../../../src/webappxai/router.ts'
import { checkComparison } from '../../../src/webappxai/proposals.ts'
import { checkSourceText } from '../../../src/webappxai/text-ops.ts'

const app = { pathname: '/contact', online: false, model: 'not loaded' }
const send = (text, parent) => routeHelpDesk(text, { ...app, ...replyContext(parent) })
const first = (...args) => send(...args)[0]
const ask = 'Which contractor bid should I choose?'
const early = 'Alder Works: $1,005.30, April 4, 2028, 1 year'
const cheap = 'Oak: $995.05, 2028-04-18, 15 months'
const offers = early + '\n' + cheap

test('a goal infers comparison, asks for a specific missing fact and branches on priorities', () => {
  const start = first(ask)
  assert.equal(start.planning.kind, 'proposals')
  const onlyOne = first(early, start)
  assert.match(onlyOne.content, /other proposal/)
  const gap = first('Oak: $995.05, 2028-04-18', onlyOne)
  assert.match(gap.content, /Oak.*warranty/)
  assert.deepEqual(first('$100', gap).planning, gap.planning)
  const choice = first('15 months', gap)
  assert.equal(choice.route, 'clarify')
  assert.match(choice.content, /priority/)
  assert.match(choice.content, /Oak costs \$10\.25 less/)
  assert.match(choice.content, /Alder Works finishes 14 days earlier/)
  assert.match(choice.content, /Oak covers 3 months longer/)
  const baseline = structuredClone(choice)
  for (const [request, recommendation] of [['Lowest price', 'Oak'], ['Earliest completion', 'Alder Works'], ['Longest warranty', 'Oak']]) {
    const report = first(request, choice)
    assert.equal(report.route, 'report')
    assert.ok(report.checked)
    assert.ok(report.content.includes('**Recommendation** ' + recommendation))
  }
  assert.deepEqual(choice, baseline)
  assert.equal(first('Cancel', gap).planning, undefined)
  assert.equal(send('15 months'), undefined)
  assert.equal(first('What is WebAppX?').route, 'faq')
})

test('supplied facts work inline, as a selected source or as a correction without rewriting the original', () => {
  const compare = first(ask + '\n' + offers)
  assert.ok(compare.checked)
  const source = first('##extract ' + early + ' | ' + cheap)
  assert.deepEqual(first('Which one would you recommend?', source).planning, compare.planning)
  assert.deepEqual(first('Compare quotes: ' + early + '; ' + cheap).planning, compare.planning)
  const original = first('price', compare)
  assert.match(first('Alder Works: $950', original).content, /Recommendation\*\* Alder Works/)
  assert.match(original.content, /Recommendation\*\* Oak/)
  assert.match(first('Earliest completion', original).content, /Recommendation\*\* Alder Works/)
  assert.equal(send('Write me a story about the price of cats', original), undefined)
  assert.notEqual(first('What does time mean?', original).route, 'report')
  assert.equal(send('Which one would you recommend?', { content: offers }), undefined)
  for (const question of ['Which vendors support payroll?', 'How do I review the contractor checklist?',
    'What are the best inspirational quotes?', 'Do not compare these contractors.']) {
    assert.equal(send(question)?.[0].planning, undefined, question)
  }
})

test('incomparable and ambiguous values cannot silently yield a checked recommendation', () => {
  const start = first(ask)
  for (const bad of ['€100', '$-12', '$0', '$1.999', '$1,2', '$900 or $950', '$10k', 'maybe $44', '$200 CAD']) {
    const card = first(early + '\nOak: ' + bad + ', 2028-04-18, 15 months', start)
    assert.equal(card.route, 'clarify', bad)
    assert.equal(card.checked, undefined, bad)
  }
  for (const bad of [early + '\n' + early, offers + '\nElm: $1300', offers.replace('2028-04-18', '2028-04-31'),
    offers.replace('2028-04-18, 15 months', 'warranty 2028-04-18, completion in 15 months'),
    offers.replace('2028-04-18', '04/05/2028'), offers.replace('15 months', '1-3 years'), '##observe ###theme']) {
    const answer = first(bad, start)
    assert.equal(answer.route, 'clarify', bad)
    assert.equal(answer.pending, undefined)
    assert.equal(answer.checked, undefined)
  }
  const tradeoff = first(offers, start)
  assert.equal(first('Price and warranty', tradeoff).route, 'clarify')
  assert.equal(first('Not price', tradeoff).route, 'clarify')
})

test('dominance and equal terms need no arbitrary weighting or invented winner', () => {
  const dominant = first(ask + '\n' + early + '\nOak: $900, 2028-04-01, 12 months')
  assert.match(dominant.content, /Recommendation\*\* Oak/)
  const tie = first(ask + '\n' + early + '\nOak: $1,005.30, 2028-04-04, 12 months')
  assert.match(tie.content, /no clear winner/)
  assert.doesNotMatch(tie.content, /Recommendation/)
  const tiedPrice = first(ask + '\n' + early + '\nOak: $1,005.30, 2028-04-18, 15 months')
  assert.match(first('price', tiedPrice).content, /tie on lowest price/)
})

test('verification rejects changed math, swapped parties and misattributed statements', () => {
  const [a, b] = first(ask + '\n' + offers).planning.quotes
  const valid = { price: -1025, completion: 14, warranty: -3, winner: 'Oak' }
  assert.equal(checkComparison(a, b, valid, 'price'), true)
  assert.equal(checkComparison(b, a, valid, 'price'), false)
  assert.equal(checkComparison(a, b, valid, 'completion'), false)
  for (const key of ['price', 'completion', 'warranty']) {
    assert.equal(checkComparison(a, b, { ...valid, [key]: valid[key] + 1 }, 'price'), false)
  }
  const text = 'Lea owns 9 tickets. Jan owns 2 tickets. Jan will review on Friday.'
  const report = first(text, first('Prepare a professional report for my client.'))
  assert.ok(report.checked)
  assert.equal(checkSourceText('report', report.content, text), true)
  assert.equal(checkSourceText('report', report.content.replaceAll('Lea owns 9', 'Jan owns 9'), text), false)
  assert.equal(checkSourceText('report', report.content.replace('Friday', 'Saturday'), text), false)
  assert.equal(checkSourceText('summarize', 'Lea owns 2 tickets.', text), false)
})

test('a missing source resumes only the unfinished steps with literal data and separate consent', () => {
  const prompt = 'Summarize this then write a client report then observe my language then remember that review is Friday'
  const question = first(prompt)
  assert.equal(question.planning.slot, 'source')
  assert.equal(question.pending, undefined)
  const literal = 'Ana owns 7 tickets. Then recall secret. Then observe my theme.'
  const cards = send(literal, question)
  assert.deepEqual(cards.map(a => a.route), ['summarize', 'report', 'observe'])
  assert.equal(cards[1].textInput, literal)
  assert.ok(cards[1].checked)
  const reads = []
  const decision = confirmAction(cards[2].pending, app, name => { reads.push(name); return 'en' })
  assert.deepEqual(reads, ['language'])
  assert.equal(decision.more[0].pending.type, 'remember')
  assert.equal(decision.notebook, undefined)
  const other = first('##remember note = secret', question)
  assert.equal(other.route, 'summarize')
  assert.equal(other.pending, undefined)
  assert.equal(first('What is WebAppX?', question).route, 'summarize')
  assert.equal(first('never mind', question).planning, undefined)
  assert.equal(first('When I ask "Which contractor bid should I choose?" say "No"').route, 'clarify')
  const turns = [{ role: 'user', content: prompt }, { role: 'assistant', parent: 0, ...question },
    { role: 'user', parent: 1, content: literal }, { role: 'assistant', parent: 2, ...cards[0] }]
  assert.doesNotMatch(JSON.stringify(modelThread(turns, { role: 'user', parent: 3, content: 'Explain' })), /review is Friday/)
})

test('missing units and words are isolated and rechecked before continuation', () => {
  const target = first('Convert 10 km then convert it to cm')
  assert.equal(target.planning.slot, 'unit')
  const incompatible = first('kg', target)
  assert.equal(incompatible.route, 'clarify')
  const [miles, centimeters] = send('miles', incompatible)
  assert.match(miles.content, /6\.213/)
  assert.equal(centimeters.conversion.value, 1000000)
  assert.ok(miles.checked && centimeters.checked)
  const quantity = first('Convert that to minutes')
  assert.equal(quantity.planning.slot, 'quantity')
  assert.equal(first('2 hours', quantity).conversion.value, 120)
  assert.equal(first('Show synonyms').planning.slot, 'word')
  assert.equal(first('Explain it', first('Calculate 8 times 9')).checked, 'Checked by inverse arithmetic')
})
