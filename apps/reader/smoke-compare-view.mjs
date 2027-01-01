import assert from 'node:assert/strict'
import { formatCompareRoute, parseCompareRoute } from './src/compare-links.ts'
import { compareText } from './src/compare-text.ts'

async function checkPage(page, route, originals, sources) {
  const result = page.locator('.compare-result')
  await result.waitFor()
  assert.deepEqual(parseCompareRoute(new URL(page.url()).hash), route)
  assert.equal(await page.locator('#compare-mode').inputValue(), route.mode)
  assert.equal(await page.locator('#compare-punct').inputValue(), route.punct)
  assert.deepEqual(await page.locator('[data-original]').allTextContents(), originals)
  const inline = route.mode === 'inline'
  const labels = await result.locator(inline ? 'p' : 'figcaption').allTextContents()
  sources.forEach((source, i) => assert.ok(labels[inline ? 0 : i].includes(source)))
  if (inline) {
    assert.deepEqual(await result.locator('[data-left]').evaluateAll(spans =>
      ['left', 'right'].map(side => spans.map(s => s.dataset[side]).join(''))), originals)
  } else {
    assert.deepEqual(await result.locator('.compare-split-text').allTextContents(), originals)
  }
  const edits = await result.locator('del, ins').evaluateAll(nodes =>
    nodes.map(n => [n.localName, n.lastChild.textContent]))
  assert.ok(edits.length > 0)
  assert.ok(await result.locator('ins, del').evaluateAll(nodes => nodes.every(node =>
    node.getBoundingClientRect().width > 0 && node.getBoundingClientRect().height > 0)))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  return { labels, edits }
}

async function checkNavigation(page, total) {
  const controls = page.locator('.inline-diff-controls')
  const status = controls.getByRole('status')
  assert.equal(await status.textContent(), `Difference 0 of ${total}`)
  await controls.getByRole('button', { name: 'Next difference' }).press('Enter')
  await page.locator('.inline-diff :focus').waitFor()
  assert.equal(await status.textContent(), `Difference 1 of ${total}`)
  await controls.getByRole('button', { name: 'Previous difference' }).press('Space')
  assert.equal(await status.textContent(), `Difference ${total} of ${total}`)
}

// Hold the first comparison before it can run. The picker must already be
// usable, and replacing the pair must not wait for the old worker.
async function checkPendingComparison(browser, base, a, b) {
  const page = await browser.newPage()
  let release
  const gate = new Promise(resolve => { release = resolve })
  const worker = /\/assets\/compare-view-[^/]+\.js$/
  try {
    await page.route(worker, async route => {
      await gate
      await route.continue()
    }, { times: 1 })
    const request = page.waitForRequest(worker)
    const url = formatCompareRoute({ left: a.ids, right: b.ids, mode: 'inline', punct: 'keep' })
    await page.goto(base.href + url)
    await request
    await page.getByText('正在比較段落…').waitFor()
    assert.deepEqual(await page.locator('[data-original]').allTextContents(), [a.text, b.text])
    await page.getByLabel('右側修訂版本').selectOption(a.ids[2])
    await page.getByText('目前設定下沒有差異。').waitFor()
    assert.equal(await page.locator('.compare-result :is(ins, del)').count(), 0)
  } finally {
    release()
    await page.unrouteAll({ behavior: 'wait' })
    await page.close()
  }
}

export async function checkCompareView(browser, base, json) {
  const manifest = await json('v1/manifest.json')
  const pair = async id => {
    const collection = manifest.collections.find(c => c.id === id)
    const doc = collection.documents[0]
    return Promise.all(doc.revisions.slice(0, 2).map(async revision => ({
      ids: [id, doc.doc_id, revision.id, 'blk:source'],
      source: revision.git_subject ?? collection.sources.find(s => s.id === revision.source_id).label,
      text: (await json(revision.view)).blocks.find(b => b.block_id === 'blk:source').content,
    })))
  }
  const [wang, fu] = await pair('daodejing')
  await checkPendingComparison(browser, base, wang, fu)
  for (const [a, b] of [[wang, fu], [fu, wang], await pair('protocol')]) {
    const originals = [a.text, b.text], sources = [a.source, b.source]
    for (const punct of ['keep', 'ignore']) {
      const changes = compareText(...originals, punct).filter(r => r.kind !== 'equal')
      const edits = changes.map(r => r.kind === 'delete' ? ['del', r.left.text] : ['ins', r.right.text])
      assert.equal(edits.some(([, text]) => /^\p{P}+$/u.test(text)), punct === 'keep')
      for (const mode of ['inline', 'split']) {
        const route = { left: a.ids, right: b.ids, mode, punct }
        const url = base.href + formatCompareRoute(route)
        const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
        let copy, before
        try {
          await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin })
          await page.goto(url)
          before = await checkPage(page, route, originals, sources)
          assert.deepEqual(before.edits, mode === 'inline' ? edits : [
            ...edits.filter(([tag]) => tag === 'del'), ...edits.filter(([tag]) => tag === 'ins'),
          ])
          await page.getByRole('button', { name: '複製比較連結' }).click()
          await page.getByRole('button', { name: '已複製連結' }).waitFor()
          copy = await page.evaluate(() => navigator.clipboard.readText())
          assert.equal(copy, url)
        } finally {
          await page.close()
        }

        // browser.newPage creates a separate context with no saved preferences.
        const fresh = await browser.newPage({ viewport: { width: 320, height: 760 } })
        try {
          await fresh.goto(copy)
          assert.deepEqual(await checkPage(fresh, route, originals, sources), before)
          await fresh.getByRole('button', { name: 'Switch to English' }).press('Enter')
          await fresh.getByRole('heading', { name: 'Differences', exact: true }).waitFor()
          assert.deepEqual((await checkPage(fresh, route, originals, sources)).edits, before.edits)
          await fresh.setViewportSize({ width: 1280, height: 800 })
          assert.ok(await fresh.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
          if (mode === 'inline') await checkNavigation(fresh, edits.length)
          if (a === wang && mode === 'inline' && punct === 'keep') {
            await fresh.getByLabel('Punctuation').focus()
            await fresh.getByLabel('Punctuation').selectOption('ignore')
            await fresh.getByText(/^Difference 0 of /).waitFor()
            assert.equal(await fresh.evaluate(() => document.activeElement.id), 'compare-punct')
            await fresh.getByLabel('Right revision').selectOption(a.ids[2])
            await fresh.getByText('No differences with these settings.').waitFor()
            assert.equal(await fresh.locator('.compare-result :is(ins, del, button)').count(), 0)
            for (const invalid of [copy.replace('mode=inline', 'mode=unknown'), copy.replace('doc%3A', '%ZZ')]) {
              await fresh.goto(copy)
              await fresh.locator('.inline-diff').waitFor()
              await fresh.goto(invalid)
              await fresh.getByRole('alert').waitFor()
              assert.equal(await fresh.locator('.compare-result').count(), 0)
            }
          }
        } finally {
          await fresh.close()
        }
      }
    }
  }
  console.log('Comparison view: 12 fresh links, both languages, edits, navigation and invalid routes passed')
}
