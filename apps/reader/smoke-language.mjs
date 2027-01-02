import assert from 'node:assert/strict'
import { atLine, fixedRoute } from './src/links.ts'

export async function checkLanguage(browser, base, latest, silk) {
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  try {
    for (const [cid, doc, revision, line, width] of [
      ['protocol', 'doc:mycel-protocol', latest, 758, 1280],
      ['daodejing', 'doc:daodejing-01', silk, 2, 360],
    ]) {
      await page.setViewportSize({ width, height: 720 })
      const hash = atLine(fixedRoute(cid, doc, revision.id, 'blk:source'), line)
      await page.goto(base.href + hash)
      const current = page.locator('.reading-text [aria-current="location"][data-line="' + line + '"]')
      await current.waitFor()
      await page.locator('.verify').click()
      await page.locator('[data-state="passed"]').waitFor()
      const body = page.locator('.reading-text')
      if (cid === 'protocol') await body.evaluate(el => { el.scrollTop -= 120 })
      const snapshot = () => body.evaluate(el => ({
        text: el.textContent, top: el.scrollTop, block: el.dataset.block,
        id: document.querySelector('.revision-id').textContent,
        source: document.querySelector('aside dd').textContent,
        link: document.querySelector('.actions a').hash,
        line: el.querySelector('[aria-current]').dataset.line,
      }))
      const before = await snapshot()
      assert.equal(before.link, hash)
      assert.equal(before.id, revision.id)
      if (cid === 'protocol') assert.ok(before.top > 0)
      for (const [button, lang, verify] of [
        ['Switch to English', 'en', 'Verify again'], ['切換至繁體中文', 'zh-TW', '重新驗證'],
      ]) {
        await page.getByRole('button', { name: button }).press('Enter')
        await page.getByRole('button', { name: verify, exact: true }).waitFor()
        assert.equal(await page.locator('html').getAttribute('lang'), lang)
        assert.equal(await page.locator('html').getAttribute('dir'), 'ltr')
        assert.equal(await page.evaluate(() => localStorage.getItem('mycel.reader.language')), lang)
        assert.equal(await page.locator('[role=status]').getAttribute('data-state'), 'passed')
        assert.equal(page.url(), base.href + hash)
        assert.deepEqual(await snapshot(), before)
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      }
    }
    console.log('Keyboard language switches preserve pinned readings, scroll and verification')
  } finally {
    await page.close()
  }
}
