import type { Operation } from './router.ts'

// Use one base unit per dimension. Temperature offsets are expressed in the
// source scale, so the same formula works for both directions.
type Unit = { symbol: string; dimension: string; scale: number; origin: number }
const units = new Map<string, Unit>()

export function unitSymbol(name: string) {
  return units.get(name.toLowerCase())?.symbol
}

function unit(dimension: string, symbol: string, scale: number, names: string[], origin = 0) {
  const spec = { symbol, dimension, scale, origin }
  for (const name of [symbol, ...names]) units.set(name.toLowerCase(), spec)
}

unit('length', 'mm', 0.001, ['millimeter', 'millimeters', 'millimetre', 'millimetres'])
unit('length', 'cm', 0.01, ['centimeter', 'centimeters', 'centimetre', 'centimetres'])
unit('length', 'm', 1, ['meter', 'meters', 'metre', 'metres'])
unit('length', 'km', 1000, ['kilometer', 'kilometers', 'kilometre', 'kilometres'])
unit('length', 'in', 0.0254, ['inch', 'inches'])
unit('length', 'ft', 0.3048, ['foot', 'feet'])
unit('length', 'yd', 0.9144, ['yard', 'yards'])
unit('length', 'mi', 1609.344, ['mile', 'miles'])

unit('mass', 'mg', 0.001, ['milligram', 'milligrams'])
unit('mass', 'g', 1, ['gram', 'grams'])
unit('mass', 'kg', 1000, ['kilogram', 'kilograms'])
unit('mass', 'lb', 453.59237, ['lbs', 'pound', 'pounds'])
unit('mass', 'oz', 453.59237 / 16, ['ounce', 'ounces'])

unit('volume', 'mL', 0.001, ['milliliter', 'milliliters', 'millilitre', 'millilitres'])
unit('volume', 'L', 1, ['liter', 'liters', 'litre', 'litres'])
unit('volume', 'US gal', 3.785411784, ['us gallon', 'us gallons', 'gal', 'gallon', 'gallons'])
unit('volume', 'US fl oz', 3.785411784 / 128, ['fl oz', 'fluid ounce', 'fluid ounces'])

unit('duration', 'ms', 0.001, ['millisecond', 'milliseconds'])
unit('duration', 's', 1, ['sec', 'secs', 'second', 'seconds'])
unit('duration', 'min', 60, ['mins', 'minute', 'minutes'])
unit('duration', 'h', 3600, ['hr', 'hrs', 'hour', 'hours'])
unit('duration', 'd', 86400, ['day', 'days'])

unit('speed', 'm/s', 1, ['mps', 'meters per second', 'metres per second'])
unit('speed', 'km/h', 1 / 3.6, ['kph', 'kmh', 'kilometers per hour', 'kilometres per hour'])
unit('speed', 'mph', 0.44704, ['mi/h', 'miles per hour'])

unit('temperature', '°C', 1, ['c', 'celsius', 'degrees celsius'])
unit('temperature', '°F', 5 / 9, ['f', 'fahrenheit', 'degrees fahrenheit'], 32)
unit('temperature', 'K', 1, ['kelvin'], 273.15)

// Check the source directly so roundoff at the exact boundary cannot cause a rejection.
const absoluteZero = new Map([['°C', -273.15], ['°F', -459.67], ['K', 0]])

const usage = 'Try ##convert 10 km to mi or reply to a conversion with ##convert to m.'

export const convertOperation: Operation = {
  label: 'Convert units',
  example: '10 km to mi',
  run(args, { conversion }) {
    if (args.length > 128) return { route: 'clarify', content: usage }
    const input = args.trim().replace(/\s+/g, ' ').replace(/° /g, '°').replace(/^−/, '-').toLowerCase()
    const follow = /^to (.+)$/.exec(input)
    const match = /^([+-]?(?:\d+\.?\d*|\.\d+)) *([a-z°/ ]+) to ([a-z°/ ]+)$/.exec(input)
    const operand = match ? { value: Number(match[1]), unit: match[2] } : conversion
    const target = match?.[3] ?? follow?.[1]
    if (!operand || !target) return { route: 'clarify', content: usage }
    const from = units.get(operand.unit.toLowerCase())
    const to = units.get(target)
    if (!from || !to) {
      return { route: 'clarify', content: 'Choose known units of length, mass, volume, duration, speed or temperature. ' + usage }
    }
    if (from.dimension !== to.dimension) {
      return { route: 'clarify', content: 'Choose two units of the same kind. ' + from.symbol + ' measures ' +
        from.dimension + ' and ' + to.symbol + ' measures ' + to.dimension + '.' }
    }
    if (match && match[1].replace(/[+.-]/g, '').replace(/^0+/, '').length > 12) {
      return { route: 'clarify', content: 'Use at most 12 significant digits for one conversion.' }
    }
    const { value } = operand
    const minimum = absoluteZero.get(from.symbol)
    if (minimum !== undefined && value < minimum) {
      return { route: 'clarify', content: 'Enter a temperature at or above absolute zero (0 K, −273.15 °C or −459.67 °F).' }
    }
    const base = (value - from.origin) * from.scale
    let result = from === to ? value : base / to.scale + to.origin
    if (minimum !== undefined && from !== to) {
      // Cancelling temperature offsets (e.g. 0 °F → K → °F) can leave a
      // tiny residual at zero. Preserve small readings in linear dimensions.
      const noise = Number.EPSILON * Math.max(Math.abs(from.origin * from.scale / to.scale), Math.abs(to.origin))
      if (value === minimum) result = absoluteZero.get(to.symbol)!
      else if (Math.abs(result) <= noise) result = 0
    }
    if (!Number.isFinite(result)) return { route: 'clarify', content: usage }
    const shown = Number(result.toPrecision(12))
    const source = Number(value.toPrecision(12))
    const rounded = (a: number, b: number) => Math.abs(a - b) > Number.EPSILON * Math.abs(a)
    const relation = rounded(result, shown) || rounded(value, source) ? ' ≈ ' : ' = '
    return {
      route: 'convert',
      content: source + ' ' + from.symbol + relation + '**' + shown + ' ' + to.symbol + '**',
      conversion: { value: result, unit: to.symbol },
    }
  },
}
