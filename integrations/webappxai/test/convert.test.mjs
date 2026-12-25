import assert from 'node:assert/strict'
import test from 'node:test'
import { convertOperation } from '../../../src/webappxai/convert.ts'

const convert = (input, parent = {}) => convertOperation.run(input, parent)

test('converts named and abbreviated units with the correct dimension', () => {
  for (const [input, value, unit] of [
    ['.5 kilometres to METERS', 500, 'm'],
    ['1in to cm', 2.54, 'cm'],
    ['1 lb to ounces', 16, 'oz'],
    ['1 kilogram to g', 1000, 'g'],
    ['1 gallon to liters', 3.785411784, 'L'],
    ['128 fl oz to US gal', 1, 'US gal'],
    ['2.25 hours to min', 135, 'min'],
    ['36 km/h to m/s', 10, 'm/s'],
    ['1 mph to meters per second', 0.44704, 'm/s'],
  ]) {
    const reply = convert(input)
    assert.equal(reply.route, 'convert', input)
    assert.deepEqual(reply.conversion, { value, unit }, input)
  }
})

test('conversion follow-ups use the unrounded selected result and leave siblings unchanged', () => {
  const original = convert('10 km to mi')
  assert.equal(original.content, '10 km ≈ **6.21371192237 mi**')
  assert.equal(original.conversion.value, 10000 / 1609.344)
  assert.equal(convert('to m', original).conversion.value, 10000)
  assert.equal(convert('to cm', original).conversion.value, 1000000)
  assert.equal(convert('1 h to min', original).conversion.value, 60)
  assert.equal(convert('to s', original).route, 'clarify')
  assert.equal(convert('to m').route, 'clarify')
  assert.equal(convert('1 ft to in').content, '1 ft = **12 in**')
  assert.equal(convert('0.000000000000001 m to mm').conversion.value, 1e-12)
})

test('applies absolute temperature offsets and respects exact absolute zero in each scale', () => {
  for (const [input, value, unit] of [
    ['32°F to °C', 0, '°C'],
    ['−40 ° C to Fahrenheit', -40, '°F'],
    ['212 degrees fahrenheit to K', 373.15, 'K'],
    ['273.15 K to F', 32, '°F'],
    ['0 Kelvin to C', -273.15, '°C'],
    ['-273.15 C to F', -459.67, '°F'],
    ['-459.67 F to K', 0, 'K'],
  ]) {
    assert.deepEqual(convert(input).conversion, { value, unit }, input)
  }
  for (const input of ['-0.001 K to C', '-273.16 C to F', '-459.68 F to K']) {
    assert.equal(convert(input).route, 'clarify', input)
  }
  assert.equal(convert('to F', convert('0 F to K')).conversion.value, 0)
})

test('rejects incompatible or unknown units, malformed input, and implicit execution', () => {
  for (const input of ['', '12', 'km to mi', '2 L to g', '2 oz to fl oz', '2 kg to m',
    '100 USD to EUR', 'NaN ft to m', '1e999 m to km', '1.1.2 cm to m', '5 km to m and back',
    '10 km to mi ##status', '10 km to constructor', '1'.repeat(13) + ' mm to m']) {
    const reply = convert(input)
    assert.equal(reply.route, 'clarify', input)
    assert.equal(reply.conversion, undefined, input)
  }
})
