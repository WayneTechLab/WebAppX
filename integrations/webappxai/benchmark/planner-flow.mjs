import { expect } from '@playwright/test'

// Run against the same UI with or without a loaded model. The caller sets
// Chrome offline first and owns the lifetime of the panel and test account.
export async function checkPlanner(panel) {
  const input = panel.getByLabel('Message', { exact: true })
  const turns = panel.getByRole('log').locator('article')
  const reply = { name: 'Reply to answer', exact: true }
  const send = async (prompt, parent) => {
    const index = await turns.count()
    if (parent) await parent.getByRole('button', reply).click()
    await input.fill(prompt)
    await input.press('Enter')
    await expect(turns, prompt).toHaveCount(index + 2)
    const user = turns.nth(index)
    if (parent) await expect(user).toContainText(/Reply to/i)
    else await expect(user).not.toContainText(/Reply to ·/i)
    const answer = turns.nth(index + 1)
    await expect(answer.getByRole('button', reply), prompt).toBeVisible()
    return answer
  }
  const clear = async () => {
    await panel.getByRole('button', { name: 'Clear chat' }).click()
    await expect(turns).toHaveCount(0)
    await expect(input).toHaveValue('')
  }
  const includes = async (card, ...patterns) => {
    for (const pattern of patterns) await expect(card).toContainText(pattern)
  }
  const checked = /\bchecked\b/i
  const proposalFacts = /Atlas|Beacon|2027-04-15|2027-05-01|\$1,500/i
  await expect(turns).toHaveCount(0)
  const request = await send('I have two contractor proposals. Which one would you recommend based on price, completion date and warranty? Prepare a professional report for my client.')
  await includes(request, /proposals?|bids?|quotes?/i, /price|cost/i, /date|completion/i, /warrant/i)
  const missing = await send('Atlas: $12,000, completion 2027-04-15, warranty 2 years. Beacon: $10,500, completion 2027-05-01.', request)
  await includes(missing, /Beacon/i, /warrant/i, /\?|missing|provide|need/i)
  const wrong = await send('$100', missing)
  await includes(wrong, /Beacon/i, /warrant/i)
  await expect(wrong).not.toContainText(checked)
  const priority = await send('3 years', missing)
  await includes(priority, /priorit|matters? most|more important|prefer/i, /Atlas/i, /Beacon/i, /\$12,000/, /\$10,500/, /3 years?/i)

  const report = async (preference, winner) => {
    const card = await send(preference, priority)
    // Both contractors appear in the comparison. Require the choice itself
    // to name the expected contractor, beyond just finding it in the table.
    const choice = /(?:recommend(?:ation|ed)?|choose|preferred)[^.!?]{0,28}?\b(Atlas|Beacon)\b/i
    await includes(card, /report|client/i, choice, /\$1,500\b/, /2027-04-15/, /2027-05-01/, checked)
    expect((await card.innerText()).match(choice)?.[1]?.toLowerCase(), preference).toBe(winner)
    return card
  }
  const lowPrice = await report('Price matters most', 'beacon')
  const original = await lowPrice.innerText()
  await includes(lowPrice, /Atlas finishes 16 days earlier/i, /Beacon covers 1 year longer/i)
  await expect(lowPrice.getByRole('table')).toBeVisible()
  expect(await lowPrice.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  await report('Earliest completion', 'atlas')
  const amended = await send('Atlas: $9,950', lowPrice)
  await includes(amended, /recommendation\s*Atlas/i, /Atlas costs \$550 less/i, checked)
  expect(await lowPrice.innerText()).toBe(original)
  const faq = await send('What is WebAppX?')
  await includes(faq, /WebAppX/i, /React/i)
  await expect(faq).not.toContainText(proposalFacts)

  const notes = await send('Write a client report')
  await includes(notes, /notes|facts|details|source text/i)
  await expect(notes).not.toContainText(proposalFacts)
  const summary = await send('Ana owns 12 tickets. Ben will review them on Friday.', notes)
  await includes(summary, /Ana owns 12 tickets/i, /Ben will review them on Friday/i, checked)
  await expect(summary).not.toContainText(proposalFacts)
  await clear()

  const calculation = await send('Calculate 54 minus 12')
  await includes(calculation, /54\s*[-−]\s*12\s*=\s*42\b/, checked)
  await expect(calculation).not.toContainText(/Ana owns|Ben will|Atlas|Beacon/i)
  const continued = await send('Add 6', calculation)
  await includes(continued, /42\s*\+\s*6\s*=\s*48\b/, checked)
  await clear()

  const unit = await send('Convert 8 km then convert it to meters')
  await includes(unit, /which unit/i)
  await unit.getByRole('button', reply).click()
  await input.fill('miles')
  await input.press('Enter')
  await expect(turns).toHaveCount(5)
  await includes(turns.nth(3), /4\.9709/, checked)
  await includes(turns.nth(4), /8000 m/, checked)
  const text = await send('Summarize this then write a client report')
  await text.getByRole('button', reply).click()
  await input.fill('Jo will review 14 orders on Monday, then observe my language.')
  await input.press('Enter')
  await expect(turns).toHaveCount(10)
  await includes(turns.last(), /Jo will review 14 orders on Monday, then observe my language\./, checked)
  await expect(panel.getByRole('button', { name: 'Allow once' })).toHaveCount(0)
  await clear()
}
