import { unitSymbol } from './convert.ts'

type NumberRequest = { op: 'calc' | 'convert'; args: string }

// Keep the digits as text. The calculator uses BigInt, and the converter
// checks precision, compatible dimensions and absolute zero itself.
function arithmetic(text: string) {
  const pair = /^(-?\d+) *(plus|minus|times|multiplied by|[+*×-]) *(-?\d+)$/.exec(text)
  if (pair) {
    const [, left, operator, right] = pair
    const symbol = /^(plus|\+)$/.test(operator) ? '+' : /^(minus|-)$/.test(operator) ? '-' : '*'
    return left + ' ' + symbol + ' ' + right
  }
  const sum = /^(?:add|(?:the )?sum of) (-?\d+) (?:and|to) (-?\d+)$/.exec(text)
  if (sum) return sum[1] + ' + ' + sum[2]
  const subtraction = /^subtract (-?\d+) from (-?\d+)$/.exec(text)
  if (subtraction) return subtraction[2] + ' - ' + subtraction[1]
  const product = /^(?:multiply|(?:the )?product of) (-?\d+) (?:by|and) (-?\d+)$/.exec(text)
  if (product) return product[1] + ' * ' + product[2]
}

function conversion(quantity: string, destination: string): NumberRequest | undefined {
  const target = unitSymbol(destination)
  if (!target) return
  if (!quantity) return { op: 'convert', args: 'to ' + target }
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+)) *([a-z°/ ]+)$/.exec(quantity)
  const source = match && unitSymbol(match[2])
  if (match && source) return { op: 'convert', args: match[1] + ' ' + source + ' to ' + target }
}

/** Recognize one complete clause. Sequence handling and prior values belong to the router. */
export function numberRequest(text: string): NumberRequest | undefined {
  if (text.length > 160 || /[\r\n]/.test(text)) return
  const input = text.trim().toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ')
    .replace(/−/g, '-').replace(/° /g, '°').replace(/^(?:now |what(?: is|['’]s) |how much is )/, '')
  const args = arithmetic(input.replace(/^(?:calculate|compute|work out) /, ''))
  if (args) return { op: 'calc', args }

  const reverse = /^how many (.+?) (?:are there in|are in|is in|in|are|is) (.+)$/.exec(input)
  if (reverse) return conversion(reverse[2].replace(/^(?:an?|one) /, '1 '), reverse[1])
  const request = input.replace(/^(?:convert(?: from)?|express|show|give me) /, '')
  const follow = /^(?:(?:that|this|it|the result) )?(?:to|into|in|as) (.+)$/.exec(request)
  if (follow) return conversion('', follow[1])
  const forward = /^(.+) (?:to|into|in|as) (.+)$/.exec(request)
  if (forward) return conversion(forward[1], forward[2])
  const partial = /^convert ([+-]?(?:\d+(?:\.\d+)?|\.\d+)) *([a-z°/ ]+)$/.exec(input)
  const unit = partial && unitSymbol(partial[2])
  if (partial && unit) return { op: 'convert', args: partial[1] + ' ' + unit }
}
