// Exercise all 20 operations in plain English using an offline guest in Chrome.
import assert from 'node:assert/strict'
import { chromium, expect } from '@playwright/test'
import { checkEnglishChain } from './chain.mjs'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:55763')
assert.equal(url.protocol, 'http:')
assert.equal(url.hostname, '127.0.0.1')
assert.ok(!url.username && !url.password)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 650 } })
  const page = await context.newPage()
  const errors = []
  const requests = []
  let offline = false
  page.on('pageerror', error => errors.push(error.message))
  context.on('request', request => {
    const path = new URL(request.url()).pathname
    if (offline || path.startsWith('/api/webappxai/') || path.startsWith('/webappxai/')) requests.push(path)
  })
  await context.route('**/*', route => {
    const target = new URL(route.request().url())
    return !offline && target.origin === url.origin ? route.continue() : route.abort()
  })
  await page.goto(url.origin + '/contact?private=omit#omit')
  const open = page.getByRole('button', { name: 'Open help desk' })
  await open.click()
  const panel = page.getByRole('region', { name: 'Self-service help desk' })
  await expect(panel.getByText(/^Dictionary ready/)).toBeVisible({ timeout: 20000 })
  const input = panel.getByLabel('Message', { exact: true })
  const messages = panel.getByRole('log').locator('article')
  const clear = panel.getByRole('button', { name: 'Clear chat' })
  const storage = () => page.evaluate(async () => [JSON.stringify(localStorage), JSON.stringify(sessionStorage),
    (await indexedDB.databases()).map(db => db.name).sort()])
  const before = await storage()
  await context.setOffline(true)
  offline = true
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false)

  const send = async (prompt, answers = 1) => {
    assert.ok(!prompt.includes('##'))
    const n = await messages.count()
    await input.fill(prompt)
    await input.press('Enter')
    await expect(messages, prompt).toHaveCount(n + answers + 1)
    return Array.from({ length: answers }, (_, index) => messages.nth(n + index + 1))
  }
  const reply = async (card, prompt) => {
    await card.getByRole('button', { name: 'Reply to answer' }).click()
    const [answer] = await send(prompt)
    await expect(messages.nth(-2)).toContainText('Reply to')
    return answer
  }
  // A decision resolves the preview in place and resumes up to the next approval.
  const decide = async (card, name, appended = 0) => {
    const n = await messages.count()
    await card.getByRole('button', { name, exact: true }).click()
    await expect(card.getByRole('button', { name, exact: true })).toHaveCount(0)
    await expect(messages).toHaveCount(n + appended)
    return Array.from({ length: appended }, (_, index) => messages.nth(n + index))
  }

  await checkEnglishChain(panel)
  await input.fill('Calculate 47 m')
  await input.press('Tab')
  await expect(input).toHaveValue('Calculate 47 minus 13 then add 6')
  await clear.click()
  await panel.getByRole('button', { name: /Try a chain/ }).click()
  await expect(input).toHaveValue('Define durable then give me synonyms')
  await clear.click()
  const [definition, synonyms] = await send('Define durable and give me synonyms', 2)
  await expect(definition).toContainText('existing for a long time')
  await expect(synonyms).toContainText('long-lasting')
  await expect(synonyms).toContainText('long-wearing')
  const [plan] = await send('Plan to define quick then give me synonyms')
  await expect(plan).not.toContainText('speedy')
  const [quick] = await decide(plan, 'Run plan', 1)
  await expect(plan).toContainText('Dictionary')
  await expect(quick).toContainText('speedy')
  // The older selected definition must win over the latest word in the transcript.
  const branch = await reply(definition, 'What are its synonyms?')
  await expect(branch).toContainText('long-lasting')
  await expect(branch).not.toContainText('speedy')
  await clear.click()

  const [miles, meters] = await send('Convert 10 km to miles then convert that to meters', 2)
  await expect(miles).toContainText('6.21371')
  await expect(meters).toContainText('10000 m')
  const [difference, sum] = await send('Calculate 47 minus 13 then add 6', 2)
  await expect(difference).toContainText('47 - 13 = 34')
  await expect(sum).toContainText('34 + 6 = 40')
  await expect(await reply(difference, 'Now add 1')).toContainText('34 + 1 = 35')
  await expect(await reply(sum, 'Now add 1')).toContainText('40 + 1 = 41')
  await clear.click()

  const [source, digest] = await send('How do I add a page in .SYSTEMX? Then summarize the steps', 2)
  const link = await source.getByRole('link').first().getAttribute('href')
  assert.ok(link?.includes('/blob/'))
  await expect(digest.getByRole('link').first()).toHaveAttribute('href', link)
  await expect(digest).toContainText('Add page model')
  await expect(digest).toContainText('Select Add local page')
  const [proposals, dates, decision] = await send(
    'Compare these two proposals, extract the important dates and prepare a report: Basic opens Friday with 10 seats vs Pro opens Monday with 25 seats', 3)
  for (const card of [proposals, dates, decision]) {
    for (const detail of ['Friday', 'Monday', '10 seats', '25 seats']) await expect(card).toContainText(detail)
  }
  await clear.click()

  const [comparison, details, summary, report] = await send(
    'Compare Basic 10 seats vs Pro 25 seats, then extract the details and summarize them and write a report', 4)
  await expect(comparison).toContainText('Shared terms')
  await expect(details).toContainText('Quantities')
  await expect(summary).toContainText('Extractive summary')
  await expect(report).toContainText('Next steps')
  for (const card of [details, summary, report]) {
    await expect(card).toContainText('10 seats')
    await expect(card).toContainText('25 seats')
  }
  const [category] = await send('Classify this: I was charged twice for my subscription.')
  await expect(category).toContainText('Billing')
  await clear.click()

  const [note] = await send('Remember that launch is Friday, then recall launch, then change launch to Monday, then verify launch is Monday')
  const [recalled, correction] = await decide(note, 'Approve for this chat', 2)
  await expect(recalled).toContainText('Friday')
  await expect(correction).toContainText('Monday')
  const [verified] = await decide(correction, 'Approve for this chat', 1)
  await expect(verified).toContainText('Exact text match')
  await expect(verified).toContainText('Monday')
  const [cancel] = await send('Remember that pickup is Thursday then recall pickup')
  await decide(cancel, 'Cancel')
  await expect(cancel).toContainText('Canceled')
  const [missing] = await send('Recall pickup')
  await expect(missing).toContainText('No approved entry')
  const [quantity, proposal] = await send('Calculate 85 minus 24 then save the result as seats then recall it', 2)
  await expect(quantity).toContainText('85 - 24 = 61')
  const [saved] = await decide(proposal, 'Approve for this chat', 1)
  await expect(saved).toContainText('61')
  const [literal] = await send('Summarize the following:\nThe report is finished. Then recall seats. Then observe my viewport.')
  await expect(literal).not.toContainText('61')
  await expect(literal.getByRole('button', { name: 'Allow once' })).toHaveCount(0)
  const [, unresolved] = await send('Calculate 4 plus 8 then recall it', 2)
  await expect(unresolved).toContainText('reply to a note')
  await expect(unresolved).not.toContainText('seats')
  const [watch] = await send('Observe my theme then remember that city is Denver')
  await decide(watch, 'Cancel')
  await expect(watch).toContainText('Canceled')
  await expect((await send('Recall city'))[0]).toContainText('No approved entry')
  const [example] = await send('Learn that when I ask "Where is the review?" answer "Room 8"')
  await decide(example, 'Approve for this chat')
  const [learned] = await send('Where is the review?')
  await expect(learned).toContainText('Room 8')
  await send('Remember that visitor is Sawyer then show status')
  await clear.click()
  await expect(panel.getByRole('button', { name: 'Approve for this chat' })).toHaveCount(0)
  const [forgotten] = await send('Recall launch')
  await expect(forgotten).toContainText('No approved entry')
  await clear.click()

  const [observation] = await send('Observe my viewport and language then show my status')
  await expect(observation).not.toContainText('390 × 650')
  const [status] = await decide(observation, 'Allow once', 1)
  await expect(observation).toContainText('390 × 650')
  await expect(observation).toContainText(await page.evaluate(() => navigator.language))
  await expect(status).toContainText('offline')
  await expect(status).not.toContainText('omit')
  const [faq, help] = await send('Show me the FAQ for adding a page in LAN then show help', 2)
  await expect(faq).toContainText('Add local page')
  await expect(faq.getByRole('link').first()).toHaveAttribute('href', /\/blob\/[a-f0-9]{40}\//)
  await expect(help).toContainText('Local commands')
  const [symptom, brief] = await send('I saw Duplicate route then I clicked Add local page', 2)
  await expect(symptom).toContainText('Duplicate route')
  await expect(symptom.getByRole('link')).toHaveCount(0)
  await expect(brief).toContainText('Check the model list')
  await expect(brief.getByRole('link').first()).toBeVisible()
  assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth))
  await panel.getByRole('button', { name: 'Close help desk' }).click()
  await open.click()
  await expect(messages).toHaveCount(0)
  await expect(input).toHaveValue('')
  assert.deepEqual(await storage(), before)
  assert.deepEqual(requests, [])
  assert.deepEqual(errors, [])
  console.log('PASS Chrome ' + browser.version() + ' offline guest: all 20 operations in one English plan, independent chains, Tab, selected replies, approvals, cancellation and sources. No model assets or offline requests.')
} finally {
  await browser.close()
}
