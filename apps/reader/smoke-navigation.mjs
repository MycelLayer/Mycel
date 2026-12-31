import assert from 'node:assert/strict'
import { outline } from './src/outline.ts'

const markdown = '# Main\r\n## One\r\n````text\n## Ignore\n```\n### Still hidden\n````\n~~~\n## Code\n~~~\n### Two'
assert.deepEqual(outline(markdown, 'git').map(s => [s.line, s.title]), [[2, 'One'], [11, 'Two']])

export async function checkSections(page, requests) {
  const chapters = page.getByLabel('選擇章節')
  const sections = page.getByLabel('選擇小節')
  const current = page.locator('.reading-text [aria-current] .stop-title')
  const original = await page.locator('.reading-text').textContent()
  const requestCount = requests.length
  const find = async (select, title) => {
    const value = await select.locator('option').filter({ hasText: title }).getAttribute('value')
    await select.selectOption(value)
  }
  const before = page.url()
  await find(chapters, '10. View and Acceptance')
  await current.filter({ hasText: '10. View and Acceptance' }).waitFor()
  await find(sections, '10.1.2 Eligible Heads')
  await current.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
  const line = original.split('\n').indexOf('#### 10.1.2 Eligible Heads') + 1
  const url = before + '?line=' + line
  assert.equal(page.url(), url)
  await page.getByRole('button', { name: '複製段落連結' }).click()
  await page.getByRole('button', { name: '已複製連結' }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), url)
  assert.ok(await page.locator('[data-state="passed"]').isVisible())
  assert.equal(await page.locator('.reading-text').textContent(), original)
  assert.ok(await current.evaluate(el => {
    const box = el.getBoundingClientRect()
    const parent = el.closest('pre').getBoundingClientRect()
    return box.top >= parent.top && box.bottom <= parent.bottom
  }))
  await page.getByRole('button', { name: '下一節' }).click()
  await current.filter({ hasText: '10.1.3 Maintainer Signals' }).waitFor()
  await page.getByRole('button', { name: '上一節' }).click()
  await current.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
  assert.equal(requests.length, requestCount)
  await page.goBack()
  await current.filter({ hasText: '10.1.3 Maintainer Signals' }).waitFor()
  await page.goForward()
  await current.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
  await page.setViewportSize({ width: 360, height: 760 })
  await page.reload()
  await current.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
  assert.equal(await page.locator('.actions a').getAttribute('href'), new URL(url).hash)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.locator('.verify').click()
  await page.locator('[data-state="passed"]').waitFor()
  if (process.env.OUTLINE_SCREENSHOT) await page.screenshot({ path: process.env.OUTLINE_SCREENSHOT })
  await find(chapters, 'Appendix A.')
  await find(sections, 'A.11 Canonical Envelope Serialization')
  await current.filter({ hasText: 'A.11' }).waitFor()
  assert.ok(await page.getByRole('button', { name: '下一節' }).isDisabled())
  await page.getByRole('button', { name: '回到開頭' }).click()
  await page.waitForURL(before)
  await page.setViewportSize({ width: 1280, height: 720 })
  console.log('Protocol chapter, subsection, history, replay and appendix navigation passed')
}

export async function checkChapter(page, index, text) {
  const picker = page.getByLabel('選擇段落')
  const lines = text.split('\n')
  assert.equal(await picker.locator('option').count(), lines.length + 1)
  await picker.selectOption({ index: lines.length })
  const current = page.locator('.reading-text [aria-current] .stop-title')
  await current.waitFor()
  assert.equal(await current.textContent(), lines.at(-1))
  if (index === 2) assert.match(await picker.locator('option:checked').textContent(), /第 94 行/)
  assert.ok(page.url().endsWith('?line=' + lines.length))
  assert.ok(await page.getByRole('button', { name: '下一段' }).isDisabled())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
}
