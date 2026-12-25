import { expect } from '@playwright/test'

// Use the same visible prompt and assertions for the guest build and the
// signed-in research checkpoint. The caller takes the browser offline first.
export async function checkEnglishChain(panel) {
  const turns = panel.getByRole('log').locator('article')
  const input = panel.getByLabel('Message', { exact: true })
  const steps = [
    ['Define durable', 'Dictionary', 'existing for a long time'],
    ['give me synonyms', 'Thesaurus', 'long-wearing'],
    ['calculate 52 minus 17', 'Calculation', '52 - 17 = 35'],
    ['convert 10 km to miles', 'Unit conversion', '6.21371'],
    ['compare Basic 10 seats vs Pro 25 seats', 'Comparison', 'Shared terms'],
    ['extract the details', 'Extracted details', '10 seats'],
    ['summarize them', 'Extractive summary', '25 seats'],
    ['prepare a report', 'Local report', '10 seats'],
    ['remember that launch is Friday', 'Chat note', 'Friday'],
    ['recall launch', 'Approved memory', 'Friday'],
    ['change launch to Monday', 'Correction', 'Monday'],
    ['verify launch is Monday', 'Evidence check', 'Exact text match'],
    ['learn that when I ask "Where is the review?" answer "Room 8"', 'Chat example', 'Room 8'],
    ['observe my viewport and network', 'Device observation', 'offline'],
    ['I saw Duplicate route', 'Local brief', 'Duplicate route'],
    ['show my status', 'Device status', 'offline'],
    ['show me the FAQ for adding a page in LAN', 'Docs FAQ', 'Add local page'],
    ['show help', 'Local commands', 'Join requests'],
    ['classify this: I was charged twice', 'Suggested category', 'Billing'],
  ]
  await expect(turns).toHaveCount(0)
  await input.fill('Plan to ' + steps.map(([phrase]) => phrase).join(' then '))
  await input.press('Enter')
  await expect(turns).toHaveCount(2)
  await expect(turns.last()).toContainText('Local plan')
  await expect(turns.last()).not.toContainText('long-wearing')
  const approve = async (name, count) => {
    await turns.last().getByRole('button', { name, exact: true }).click()
    await expect(turns).toHaveCount(count)
  }
  await approve('Run plan', 10)
  await approve('Approve for this chat', 12)
  await approve('Approve for this chat', 14)
  await approve('Approve for this chat', 15)
  await expect(turns.last()).not.toContainText('CSS pixels')
  await approve('Allow once', 20)
  for (const [index, [phrase, label, value]] of steps.entries()) {
    const card = turns.nth(index + 1)
    await expect(card.locator('p').first(), phrase).toHaveText(label)
    await expect(card, phrase).toContainText(value)
    await expect(card.getByRole('button', { name: 'Reply to answer' })).toBeVisible()
  }
  await turns.nth(3).getByRole('button', { name: 'Reply to answer' }).click()
  await input.fill('Add 4 then multiply by 2')
  await input.press('Enter')
  await expect(turns).toHaveCount(23)
  await expect(turns.nth(21)).toContainText('35 + 4 = 39')
  await expect(turns.nth(22)).toContainText('39 * 2 = 78')
  await panel.getByRole('button', { name: 'Clear chat' }).click()
  await expect(turns).toHaveCount(0)
}
