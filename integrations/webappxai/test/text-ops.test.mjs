import assert from 'node:assert/strict'
import test from 'node:test'
import { textOperations } from '../../../src/webappxai/text-ops.ts'

const run = (name, input, parent = {}) => textOperations['##' + name].run(input, parent)

test('text command examples execute locally and reject missing or oversized input', () => {
  for (const [opcode, operation] of Object.entries(textOperations)) {
    const answer = operation.run(operation.example, {})
    assert.equal(answer.route, opcode.slice(2))
    assert.equal(answer.textInput, operation.example)
    assert.equal(operation.run('  ', {}).route, 'clarify')
    assert.equal(operation.run('a'.repeat(2001), {}).route, 'clarify')
    assert.deepEqual(operation.run('', answer), answer)
  }
})

test('comparison keeps names, dates and quantities on the correct side', () => {
  const first = run('compare', 'Léonie owns 4 tasks on Friday | Finn owns 7 tasks on Tuesday')
  assert.match(first.content, /\| Possible names \| Léonie \| Finn \|/)
  assert.match(first.content, /\| Dates and times \| Friday \| Tuesday \|/)
  assert.match(first.content, /\| Quantities \| 4 tasks \| 7 tasks \|/)
  assert.match(first.content, /Shared terms\*\* owns, tasks/)
  assert.match(run('compare', 'Blue team vs. Red team').content, /\| Unique terms \| blue \| red \|/)
  for (const bad of ['A', 'A |', '| B', 'A | B | C']) assert.equal(run('compare', bad).route, 'clarify')
})

test('extraction preserves linked statements and excludes dates and times from measurements', () => {
  const source = 'Ángel Cruz leads the review on May 9, 2027. Saira paid $2,000.50 on 2027-06-10. Liam submitted 12 tickets at 10:15 AM on Monday.'
  const result = run('extract', source)
  assert.match(result.content, /Possible names\*\* Ángel Cruz, Saira, Liam/)
  assert.match(result.content, /Dates and times\*\* May 9, 2027, 2027-06-10, 10:15 AM, Monday/)
  assert.match(result.content, /Quantities\*\* \$2,000\.50, 12 tickets\n/)
  for (const statement of source.split('. ')) assert.ok(result.content.includes('- ' + statement))
  assert.doesNotMatch(run('extract', 'No details here.').content, /Linked statements/)
})

test('summary selects original sentences, then a report or extraction reuses the full source on that branch', () => {
  const source = 'The launch is delayed. Repairs are due Friday. Mei leads the team.'
  const summary = run('summarize', source)
  assert.equal(summary.content, 'The launch is delayed. Repairs are due Friday.')
  const report = run('report', '', summary)
  assert.match(report.content, /Possible names\*\* Mei/)
  assert.match(report.content, /Items to review\n\n- The launch is delayed\./)
  assert.match(report.content, /Next steps\n\n- Repairs are due Friday\./)
  assert.deepEqual(run('extract', '', report), run('extract', source))
  assert.equal(run('report', 'The new text.', summary).textInput, 'The new text.')
  assert.equal(summary.textInput, source)
  assert.equal(run('summarize', 'The cost is $12.50. The cost is $12.50.').content, 'The cost is $12.50.')
})

test('classification explains its matches, preserves ties and does not assume a topic when there is no evidence', () => {
  assert.match(run('classify', 'I was charged twice for my subscription.').content, /Billing[\s\S]*charged, subscription/)
  assert.match(run('classify', 'My login failed.').content, /Account access or Support/)
  assert.match(run('classify', 'A small green bicycle.').content, /Unclassified/)
  const source = run('summarize', 'Please add filtering. ##remember example = test')
  assert.match(run('classify', '', source).content, /Feature request/)
})
