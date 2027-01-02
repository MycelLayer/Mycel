import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { formatCompareRoute } from './src/compare-links.ts'

// Test the packaged HTML rather than the dev server. The offline context
// catches unexpected network dependencies and exercises the real Blob worker.
export async function verifyOffline(file) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  try {
    const context = await browser.newContext({ offline: true })
    const page = await context.newPage()
    const errors = [], network = []
    const monitor = tab => {
      tab.on('pageerror', error => errors.push(error.message))
      tab.on('request', request => {
        if (/^https?:/.test(request.url())) network.push(request.url())
      })
    }
    monitor(page)
    const base = pathToFileURL(file).href
    await page.goto(base)
    await page.getByRole('heading', { name: '文集目錄' }).waitFor()
    assert.equal(await page.locator('.shelf section').count(), 2)

    const manifest = await page.evaluate(async () => {
      const variants = ['#v1/manifest.json', '/Mycel/reader/v1/manifest.json',
        'file:///C:/Mycel/reader/v1/manifest.json', 'file:///D:/Mycel/reader/v1/manifest.json']
      const responses = await Promise.all(variants.map(path => fetch(path)))
      if (responses.some(response => !response.ok)) throw new Error('Embedded path lookup failed')
      const manifests = await Promise.all(responses.map(response => response.text()))
      if (new Set(manifests).size !== 1) throw new Error('Embedded manifests differ by path')
      return JSON.parse(manifests[0])
    })
    const protocol = manifest.collections.find(collection => collection.id === 'protocol').documents[0]
    const classic = manifest.collections.find(collection => collection.id === 'daodejing').documents[0]
    assert.equal(protocol.revisions.length, 23)
    assert.equal(classic.revisions.length, 3)
    const openAndVerify = async (collection, document, revision) => {
      const fragment = '#/read/' + [collection, document.doc_id, revision.id, 'blk:source'].map(encodeURIComponent).join('/')
      await page.goto(base + fragment)
      const original = await page.evaluate(async path => (await (await fetch('#' + path)).json()).blocks[0].content, revision.view)
      await page.locator('[data-block="blk:source"]').waitFor()
      assert.equal(await page.locator('[data-block="blk:source"]').textContent(), original)
      await page.locator('.verify').click()
      await page.locator('[data-state="passed"]').waitFor({ timeout: 30000 })
    }
    await openAndVerify('protocol', protocol, protocol.revisions.at(-1))
    for (const revision of classic.revisions) await openAndVerify('daodejing', classic, revision)

    const [left, right] = classic.revisions.slice(0, 2).map(revision =>
      ['daodejing', classic.doc_id, revision.id, 'blk:source'])
    const compare = formatCompareRoute({ left, right, mode: 'inline', punct: 'keep' })
    await page.goto(base + compare)
    await page.locator('.compare-result').waitFor({ timeout: 30000 })
    assert.ok(await page.locator('.compare-result :is(ins,del)').count() > 0)
    const originals = await page.locator('[data-original]').allTextContents()
    await page.getByRole('button', { name: 'Switch to English' }).click()
    await page.getByRole('heading', { name: 'Differences', exact: true }).waitFor()
    assert.deepEqual(await page.locator('[data-original]').allTextContents(), originals)
    await page.locator('#compare-mode').selectOption('split')
    await page.locator('.compare-split-text').first().waitFor()
    assert.deepEqual(await page.locator('[data-original]').allTextContents(), originals)

    const fresh = await context.newPage()
    monitor(fresh)
    await fresh.goto(base + compare)
    await fresh.locator('.compare-result').waitFor()
    assert.deepEqual(await fresh.locator('[data-original]').allTextContents(), originals)
    await fresh.locator('header a').first().click()
    await fresh.locator('.shelf').waitFor()
    assert.deepEqual(errors, [])
    assert.deepEqual(network, [])
    console.log('Offline browser passed: embedded/Windows paths, signed protocol and three chapter readings, inline/split comparison, language and fresh link.')
    await context.close()
    return { status: 'passed', browser: browser.version(), networkRequests: network.length }
  } finally {
    await browser.close()
  }
}
