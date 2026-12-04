import { readFile, writeFile } from 'node:fs/promises'
import { chromium, expect } from '@playwright/test'

const [out, url = 'http://127.0.0.1:55733/contact'] = process.argv.slice(2)
if (!out) throw new Error('Usage: node integrations/webappxai/benchmark/run.mjs OUTPUT_JSON [CONTACT_URL]')
const data = JSON.parse(await readFile(new URL('./cases.json', import.meta.url)))
const cases = Object.entries(data).filter(([, rows]) => Array.isArray(rows))
  .flatMap(([group, rows]) => rows.map(row => ({ ...row, group })))
const results = []
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
try {
  const lanes = await Promise.all(Array.from({ length: 2 }, async () => {
    const context = await browser.newContext({ serviceWorkers: 'block' })
    const page = await context.newPage()
    await page.goto(url)
    await page.getByRole('button', { name: 'Open help desk' }).click()
    const panel = page.getByRole('region', { name: 'Self-service help desk' })
    await panel.getByRole('button', { name: 'Load model', exact: true }).click()
    await expect(panel.getByText('Local model ready', { exact: true })).toBeVisible({ timeout: 60000 })
    await context.setOffline(true)
    const requests = []
    page.on('request', request => requests.push(new URL(request.url()).pathname))
    return { page, panel, requests }
  }))
  let index = 0
  await Promise.allSettled(lanes.map(async ({ panel, requests }) => {
    const input = panel.getByRole('textbox', { name: 'Message' })
    const log = panel.getByRole('log')
    async function send(prompt) {
      const messages = log.locator('article')
      const before = await messages.count()
      await input.fill(prompt)
      await input.press('Enter')
      await expect(messages.nth(before)).toContainText(prompt)
      const status = panel.getByRole('status')
      try {
        await expect(status).toHaveText(/^(FAQ answer\.|Reply complete\.|The local model did not finish.*|Reply stopped\.|The local model stopped.*)$/, { timeout: 35000 })
      } catch (error) {
        const stop = panel.getByRole('button', { name: 'Stop', exact: true })
        if (!await stop.isEnabled()) throw error
        await stop.click()
        await expect(status).toHaveText('Reply stopped.', { timeout: 10000 })
        return { status: 'Generation timed out', reply: '', sourceCount: 0 }
      }
      const answered = await messages.count() > before + 1
      const answer = answered ? messages.nth(before + 1) : undefined
      return {
        status: await status.innerText(),
        reply: answer ? (await answer.locator('p, li, h4, th, td, pre').allTextContents()).slice(1).join('\n') : '',
        sourceCount: answer ? await answer.getByRole('link', { name: /^Source/ }).count() : 0,
      }
    }
    while (index < cases.length) {
      const order = index++
      const { id, group, prompt, followup } = cases[order]
      const start = requests.length
      try {
        const first = await send(prompt)
        let next
        if (followup) {
          const reply = log.getByRole('button', { name: 'Reply to answer' }).last()
          if (await reply.count()) {
            await reply.click()
            next = await send(followup)
          } else next = { status: 'No assistant answer to reply to' }
        }
        results.push({ order, id, group, prompt, first, followup, next, requests: requests.slice(start) })
        const clear = panel.getByRole('button', { name: 'Clear chat' })
        if (await clear.isEnabled()) await clear.click()
        console.log(id, first.status, next?.status ?? '')
      } catch (error) {
        results.push({ order, id, group, prompt, error: error.message, requests: requests.slice(start) })
        throw error
      }
    }
  }))
} finally {
  await browser.close()
  results.sort((a,b) => a.order-b.order)
  await writeFile(out, JSON.stringify({ version: data.version, cases: results }, null, 2) + '\n')
  if (results.length !== cases.length || results.some(row => row.error || row.requests.length)) process.exitCode = 1
}
