import assert from 'node:assert/strict'
import { fixedRoute } from './src/links.ts'
import { checkId } from './smoke-revision.mjs'

export async function checkRecovery(browser, base, revisions) {
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  try {
    const id = revisions[0].id
    const missing = id.slice(0, -1) + (id.endsWith('0') ? '1' : '0')
    assert.ok(!revisions.some(r => r.id === missing))
    const route = (rid, block = 'blk:source') =>
      fixedRoute('daodejing', 'doc:daodejing-01', rid, block)
    const bad = base.href + route(missing)
    const alert = page.getByRole('alert')
    const zh = '這個文集沒有你指定的版本。'
    const en = 'The requested revision is unavailable in this collection.'
    async function unavailable(message) {
      await alert.filter({ hasText: message }).waitFor()
      assert.equal(page.url(), bad)
      assert.equal(await page.locator('.reading-text, .revision-id, [data-state="passed"]').count(), 0)
    }
    async function recover(back, heading, open) {
      await alert.getByRole('link', { name: back, exact: true }).press('Enter')
      await page.getByRole('heading', { name: heading, exact: true }).waitFor()
      await page.getByRole('link', { name: open, exact: true }).press('Enter')
      await checkId(page, id)
      assert.equal(page.url(), base.href + route(id))
      await page.locator('[data-state="idle"]').waitFor()
    }

    await page.goto(bad)
    const documentBefore = await page.evaluateHandle(() => document)
    await unavailable(zh)
    await recover('返回文集目錄', '文集目錄', '閱讀第一章')
    await page.locator('.verify').click()
    await page.locator('[data-state="passed"]').waitFor()
    await page.evaluate(hash => { location.hash = hash }, route(missing))
    await unavailable(zh)
    await page.getByRole('button', { name: 'Switch to English' }).press('Enter')
    await unavailable(en)
    await recover('Back to collections', 'Collections', 'Read chapter 1')
    assert.ok(await page.evaluate(before => before === document, documentBefore))
    await page.goto(base.href + route(id, 'blk:missing'))
    await alert.filter({ hasText: 'No unique revision or passage found.' }).waitFor()
    console.log('Unavailable revisions recover by keyboard in both languages without stale verification or reload')
  } finally {
    await page.close()
  }
}
