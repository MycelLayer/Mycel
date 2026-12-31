import assert from 'node:assert/strict'
import { atLine, fixedRoute, pastedRoute, shareText } from './src/links.ts'

const sample = atLine(fixedRoute('文集', 'doc:a/b', 'rev:ab', 'blk:%3F?#'), 2)
assert.equal(pastedRoute(sample), sample)
assert.equal(pastedRoute('file:///old/reader.html' + sample), sample)
assert.equal(shareText(sample, new URL('file:///private/reader.html')), sample)
assert.equal(shareText(sample, new URL('https://example.org/reader/?debug=1#/demo')),
  'https://example.org/reader/' + sample)
for (const invalid of ['#/demo', '#/read/a/b/c/', '#/read/a/b/c/%', 'data:text/plain,' + sample,
  sample + '&line=3', sample + '?line=3', sample + '00000000000000000000', sample.replace('=2', '=02')]) {
  assert.equal(pastedRoute(invalid), undefined)
}

export async function checkLinks(browser, base, latest, silk, north) {
  const protocol = atLine(fixedRoute('protocol', 'doc:mycel-protocol', latest.id, 'blk:source'), 758)
  const chapter = atLine(fixedRoute('daodejing', 'doc:daodejing-01', silk.id, 'blk:source'), 2)
  const sender = await browser.newPage()
  let copied
  try {
    await sender.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin })
    await sender.goto(base.href + '?preview=1' + protocol)
    await sender.getByRole('button', { name: '複製段落連結' }).click()
    await sender.getByRole('button', { name: '已複製連結' }).waitFor()
    copied = await sender.evaluate(() => navigator.clipboard.readText())
    assert.equal(copied, base.href + protocol)
  } finally {
    await sender.close()
  }

  const page = await browser.newPage({ viewport: { width: 320, height: 760 } })
  page.setDefaultTimeout(10000)
  const requests = []
  page.on('request', request => requests.push(request.url()))
  try {
    await page.goto(copied)
    const highlight = page.locator('.reading-text [aria-current] .stop-title')
    await highlight.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
    assert.equal(await page.locator('.revision-id').textContent(), latest.id)
    assert.deepEqual(requests.filter(url => url.includes('/v1/')),
      [base.href + 'v1/manifest.json', base.href + latest.view])
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await page.goto(base.href)
    const paste = async value => {
      const input = page.locator('#passage')
      if (!await input.isVisible()) await page.getByRole('button', { name: '開啟段落連結' }).click()
      await input.fill(value)
      await input.press('Enter')
    }
    await paste('#/profile/demo/doc%3Aplaces/north')
    await page.getByRole('alert').waitFor()
    assert.equal(page.url(), base.href)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await paste('https://example.org/other/' + chapter)
    await highlight.waitFor()
    assert.equal(page.url(), base.href + chapter)
    assert.equal(await page.locator('.revision-id').textContent(), silk.id)
    assert.match(await page.locator('option:checked').last().textContent(), /第 94 行/)
    await page.getByRole('button', { name: '複製段落連結' }).click()
    assert.equal(await page.locator('.manual-copy textarea').inputValue(), page.url())
    await page.getByRole('link', { name: '文集目錄' }).click()
    await paste(north)
    await page.locator('[data-block="blk:line"]').waitFor()
    assert.equal(await page.locator('[data-block="blk:line"]').textContent(), '𠮷野。')
    assert.equal(page.url(), base.href + north)
    assert.ok(requests.every(url => url.startsWith(base.href) && !url.endsWith('/north.json')))
    console.log('Fresh session fixed link, local-only paste, pinned group and manual copy passed')
  } finally {
    await page.close()
  }
}
