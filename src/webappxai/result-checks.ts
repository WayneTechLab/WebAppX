import type { LocalAnswer } from './router.ts'

function checkedArithmetic({ calculation, content }: LocalAnswer) {
  if (!calculation) return false
  const sentence = /^(Adding|Subtracting|Multiplying) (-?\d{1,18}) (and|from|by) (-?\d{1,18}) gives (-?\d{1,36})\.$/.exec(calculation.explanation)
  if (!sentence || sentence[5] !== calculation.result) return false
  const [, verb, first, join, second, result] = sentence
  const op = verb === 'Adding' ? '+' : verb === 'Subtracting' ? '-' : '*'
  if (join !== (op === '+' ? 'and' : op === '-' ? 'from' : 'by')) return false
  const a = BigInt(op === '-' ? second : first)
  const b = BigInt(op === '-' ? first : second)
  const value = BigInt(result)
  if (value.toString() !== result) return false
  if (content !== calculation.explanation) {
    const expression = /^(-?\d{1,18}) ([+*-]) (-?\d{1,18}) = \*\*(-?\d{1,36})\*\*$/.exec(content)
    if (!expression || expression[4] !== result || expression[2] !== op ||
        BigInt(expression[1]) !== a || BigInt(expression[3]) !== b) return false
  }
  if (op === '+') return value - b === a
  if (op === '-') return value + b === a
  return b === 0n ? value === 0n : value % b === 0n && value / b === a
}

// Separate reference scales for the inverse check, using mm, mg, mL,
// ms, metres per hour and fifths of a Fahrenheit degree.
const temperatures = { '°C': 9, '°F': 5, K: 9 }
const absoluteZero: Record<string, number> = { '°C': -273.15, '°F': -459.67, K: 0 }
const scales: Record<string, number>[] = [
  { mm: 1, cm: 10, m: 1000, km: 1e6, in: 25.4, ft: 304.8, yd: 914.4, mi: 1609344 },
  { mg: 1, g: 1000, kg: 1e6, lb: 453592.37, oz: 28349.523125 },
  { mL: 1, L: 1000, 'US gal': 3785.411784, 'US fl oz': 29.5735295625 },
  { ms: 1, s: 1000, min: 60000, h: 3600000, d: 86400000 },
  { 'm/s': 3600, 'km/h': 1000, mph: 1609.344 },
  temperatures,
]

function checkedConversion({ conversion, content }: LocalAnswer) {
  if (!conversion || !Number.isFinite(conversion.value)) return false
  const line = /^(\S+) ([a-zA-Z°/ ]+) (=|≈) \*\*(\S+) ([a-zA-Z°/ ]+)\*\*$/.exec(content)
  if (!line) return false
  const [, amount, from, relation, shown, to] = line
  const source = Number(amount)
  const { value, unit } = conversion
  const scale = scales.find(row => Object.hasOwn(row, from) && Object.hasOwn(row, to))
  if (!scale || unit !== to || !Number.isFinite(source) || String(Number(source.toPrecision(12))) !== amount ||
      String(Number(value.toPrecision(12))) !== shown) return false
  const zeroFrom = absoluteZero[from] ?? 0
  const zeroTo = absoluteZero[to] ?? 0
  if (scale === temperatures && (source < zeroFrom || value < zeroTo)) return false
  const back = (value - zeroTo) * scale[to] / scale[from] + zeroFrom
  // A chain can feed an unrounded result into a 12-significant-digit card.
  // Allow half its last printed place, plus floating-point error in the offsets.
  const rounding = source && relation === '≈' ? 0.5 * 10 ** (Math.floor(Math.log10(Math.abs(source))) - 11) : 0
  const noise = 8 * Number.EPSILON * Math.max(Math.abs(source), Math.abs(zeroFrom), Math.abs(zeroTo))
  if (relation === '=' && Math.abs(value - Number(shown)) > Number.EPSILON * Math.abs(value)) return false
  return Math.abs(back - source) <= rounding + noise
}

export function checkNumericResult(answer: LocalAnswer): string | undefined {
  if (answer.pending || answer.content.length > 160) return
  if (answer.route === 'calc' && checkedArithmetic(answer)) return 'Checked by inverse arithmetic'
  if (answer.route === 'convert' && checkedConversion(answer)) return 'Checked by reverse conversion'
}
