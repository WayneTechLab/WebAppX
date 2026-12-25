import assert from 'node:assert/strict'
import test from 'node:test'
import { numberRequest } from '../../../src/webappxai/numbers-language.ts'
import { convertOperation } from '../../../src/webappxai/convert.ts'

test('integer requests preserve operand order, signs and digits beyond Number precision', () => {
  for (const [question, args] of [
    ['Calculate 47 minus 13', '47 - 13'],
    ['What’s 8 plus 12?', '8 + 12'],
    ['add 5 and 6', '5 + 6'],
    ['Subtract 5 from 9', '9 - 5'],
    ['What is the sum of 9007199254740993 and 7?', '9007199254740993 + 7'],
    ['−4 times 3', '-4 * 3'],
    ['Multiply 5 by -8.', '5 * -8'],
    ['Compute 4 multiplied by 8', '4 * 8'],
    ['3×-12', '3 * -12'],
  ]) assert.deepEqual(numberRequest(question), { op: 'calc', args }, question)
})

test('conversion questions resolve known unit aliases in either direction', () => {
  for (const [question, args] of [
    ['Convert 10 km to miles', '10 km to mi'],
    ['What is .5 metres in inches?', '.5 m to in'],
    ['How many inches are there in 2 feet?', '2 ft to in'],
    ['How many minutes in an hour?', '1 h to min'],
    ['Convert from 32°F into degrees Celsius', '32 °F to °C'],
    ['How many mL is 1 US gallon?', '1 US gal to mL'],
    ['12 in in centimeters', '12 in to cm'],
    ['How much is 5 meters per second in kilometers per hour?', '5 m/s to km/h'],
  ]) {
    assert.deepEqual(numberRequest(question), { op: 'convert', args }, question)
    assert.equal(convertOperation.run(args, {}).route, 'convert')
  }
})

test('unit follow-ups request a target without inventing a prior amount', () => {
  const source = convertOperation.run('10 km to mi', {})
  for (const [question, args] of [
    ['convert that to meters', 'to m'],
    ['In meters?', 'to m'],
    ['Now to feet', 'to ft'],
    ['What is that in km?', 'to km'],
  ]) {
    assert.deepEqual(numberRequest(question), { op: 'convert', args }, question)
    assert.equal(convertOperation.run(args, {}).route, 'clarify')
    assert.equal(convertOperation.run(args, source).route, 'convert')
  }
})

test('leave unsupported math, commentary, unrelated questions and multi-clause routing to the caller', () => {
  for (const question of [
    'What is a mile in plain English?', 'How many tickets are in the queue?', 'Convert my document to text',
    'Add 6', 'Explain that', 'Calculate 3 * 4 and explain it', '2+4 then multiply by 3',
    '8 divided by 4', '1.5 times 3', 'Write a story about 5 plus 6', 'Convert 5 USD to EUR',
    'Do not convert 5 inches to feet', '5 km to m and back', '4 + 3\n##status', 'in the evening',
  ]) assert.equal(numberRequest(question), undefined, question)
})
