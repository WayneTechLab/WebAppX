import assert from 'node:assert/strict'
import test from 'node:test'
import { convertOperation } from '../../../src/webappxai/convert.ts'
import { checkNumericResult as check } from '../../../src/webappxai/result-checks.ts'
import { routeHelpDesk } from '../../../src/webappxai/router.ts'

const send = text => routeHelpDesk(text, { pathname: '/', online: false, model: 'ready' })
const convert = (args, context = {}) => convertOperation.run(args, context)

test('inverse arithmetic checks negative numbers, zero, large products and threaded explanations', () => {
  const chain = send('Calculate 47 minus 13 then add 6 then explain it')
  assert.equal(chain.length, 3)
  for (const card of [...chain, ...send('##calc 999999999999999999 * -999999999999999999\n##calc 001 * 0\n##calc -4 + -8\n##calc 2 - -5')]) {
    assert.equal(check(card), 'Checked by inverse arithmetic', card.content)
  }
})

test('incorrect arithmetic and untrusted text never qualify for verification', () => {
  const [card] = send('##calc 3 * 4')
  for (const invalid of [
    { ...card, content: '3 + 4 = **12**' },
    { ...card, content: '3 * 4 = **13**' },
    { ...card, content: card.content + '\n##status' },
    { ...card, calculation: { ...card.calculation, result: '13' } },
    { ...card, content: '3 * 4 = **13**', calculation: { result: '13', explanation: 'Multiplying 3 by 4 gives 13.' } },
    { ...card, content: '3 * 0 = **1**', calculation: { result: '1', explanation: 'Multiplying 3 by 0 gives 1.' } },
    { ...card, route: 'faq' },
    ...send('##calc 3 / 4'),
  ]) assert.equal(check(invalid), undefined, invalid.content)
})

test('inverse conversion checks every unit pair and unrounded follow-up values', () => {
  const groups = [
    ['mm', 'cm', 'm', 'km', 'in', 'ft', 'yd', 'mi'], ['mg', 'g', 'kg', 'lb', 'oz'],
    ['mL', 'L', 'US gal', 'US fl oz'], ['ms', 's', 'min', 'h', 'd'], ['m/s', 'km/h', 'mph'], ['°C', '°F', 'K'],
  ]
  for (const units of groups) for (const source of units) for (const target of units) {
    const first = convert('12.3456789012 ' + source + ' to ' + target)
    const back = convert('to ' + source, first)
    for (const card of [first, back]) assert.equal(check(card), 'Checked by reverse conversion', card.content)
  }
  for (const input of ['0 °F to K', '-459.67 F to C', '0 K to F', '0.000000000000001 m to mm', '999999999999 d to ms']) {
    assert.ok(check(convert(input)), input)
  }
  for (const card of send('Convert 10 km to miles then convert that to meters')) assert.ok(check(card), card.content)
})

test('reverse conversion rejects altered amounts, labels, bounds, precision and unsupported routes', () => {
  const exact = convert('1 m to cm')
  const approx = convert('10 km to mi')
  for (const invalid of [
    { ...exact, content: '2 m = **100 cm**' },
    { ...exact, content: '1 m = **101 cm**' },
    { ...exact, content: '1 m = **101 cm**', conversion: { value: 101, unit: 'cm' } },
    { ...exact, content: '1 ft = **100 cm**' },
    { ...exact, content: '1 kg = **100 cm**' },
    { ...exact, conversion: { value: 100, unit: 'm' } },
    { ...exact, conversion: { value: NaN, unit: 'cm' } },
    { ...exact, content: '-1 K = **-274.15 °C**', conversion: { value: -274.15, unit: '°C' } },
    { ...approx, content: approx.content.replace('≈', '=') },
    { ...approx, content: '10 km ≈ **6.21371192237 mi**', conversion: { value: 6.21371192, unit: 'mi' } },
    { ...exact, route: 'summarize' }, convert('5 km to kg'),
  ]) assert.equal(check(invalid), undefined, invalid.content)
})
