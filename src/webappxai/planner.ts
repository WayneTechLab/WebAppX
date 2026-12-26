import { unitSymbol } from './convert.ts'
import type { EnglishStep } from './language.ts'
import type { ProposalPlan } from './proposals.ts'
import type { LocalAnswer, LocalContext } from './router.ts'

type Slot = 'source' | 'word' | 'quantity' | 'unit'
type MissingInput = { kind: 'input'; slot: Slot; steps: EnglishStep[]; complete?: false }
export type PlanningState = ProposalPlan | MissingInput

const sourceQuestions = {
  report: 'Which notes should I use? I’ll extract key details, flag risks and next steps, then check the report against your text.',
  summarize: 'What text should I summarize? I’ll select complete sentences and check them against the original.',
  extract: 'Which notes should I scan for names, dates and quantities?',
  classify: 'What message should I categorize?',
  compare: 'Which two options should I compare? Separate them with “vs” or a vertical bar.',
}

// Only the unfinished, already parsed suffix survives a missing input. The first
// step must be a read-only operation. Consent for later steps stays separate.
export function missingInput(steps: EnglishStep[], ctx: LocalContext): LocalAnswer | undefined {
  const { op, args } = steps[0]
  const ask = (slot: Slot, question: string): LocalAnswer => ({
    route: 'clarify', planning: { kind: 'input', slot, steps },
    content: question,
  })
  if (!args && !ctx.textInput && Object.hasOwn(sourceQuestions, op)) {
    return ask('source', sourceQuestions[op as keyof typeof sourceQuestions])
  }
  if (!args && !ctx.word && (op === 'define' || op === 'synonym')) {
    return ask('word', op === 'define' ? 'Which word should I look up?' : 'Which word would you like alternatives for?')
  }
  if (op === 'convert') {
    if (args.startsWith('to ')) {
      if (!ctx.conversion) return ask('quantity', 'What quantity and unit should I convert ' + args + '?')
    } else if (!args.includes(' to ')) return ask('unit', 'Which unit should I convert ' + args + ' to?')
  }
}

// Fill the requested argument literally, even if it resembles a command, FAQ
// or a second plan. Keep the original phrase for the selected reply's history.
export function supplyInput(plan: MissingInput, value: string): EnglishStep[] | undefined {
  const [step, ...tail] = plan.steps
  let args = value
  if (plan.slot === 'quantity') args += ' ' + step.args
  if (plan.slot === 'unit') {
    const unit = unitSymbol(value.replace(/^to /i, '').replace(/[.!?]$/, ''))
    if (!unit) return
    args = step.args + ' to ' + unit
  }
  return [{ ...step, args, phrase: value }, ...tail]
}
