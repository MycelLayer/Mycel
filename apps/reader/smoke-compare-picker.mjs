import assert from 'node:assert/strict'
import { formatCompareRoute, parseCompareRoute } from './src/compare-links.ts'
import { checkCompareView } from './smoke-compare-view.mjs'

export async function checkComparePicker(browser, base, releases, json) {
  const context = await browser.newContext()
  const fresh = await browser.newContext()
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin })
    const page = await context.newPage()
    const doc = ['protocol', 'doc:mycel-protocol']
    const tuple = revision => [...doc, revision.id, 'blk:source']
    const fixed = revision => '#/read/' + tuple(revision).map(encodeURIComponent).join('/')
    const first = releases[0], second = releases[1], third = releases[2]
    const text = async revision => (await json(revision.view)).blocks[0].content
    const texts = async (p, left, right) => {
      await p.locator('[data-compare-side="left"][data-revision="' + left.id + '"] [data-original]').waitFor()
      await p.locator('[data-compare-side="right"][data-revision="' + right.id + '"] [data-original]').waitFor()
      assert.equal(await p.locator('[data-compare-side="left"] [data-original]').textContent(), await text(left))
      assert.equal(await p.locator('[data-compare-side="right"] [data-original]').textContent(), await text(right))
      assert.ok(await p.locator('[data-compare-side="left"]').textContent().then(s => s.includes(left.id)))
      assert.ok(await p.locator('[data-compare-side="right"]').textContent().then(s => s.includes(right.id)))
      assert.ok(await p.locator('[data-compare-side="left"]').textContent().then(s => s.includes(left.git_subject)))
      assert.ok(await p.locator('[data-compare-side="right"]').textContent().then(s => s.includes(right.git_subject)))
    }
    const route = p => parseCompareRoute(new URL(p.url()).hash)
    await page.goto(base.href + fixed(first))
    await page.getByRole('link', { name: '比較修訂版本' }).press('Enter')
    await texts(page, first, first)
    await page.locator('.compare-result').getByText('目前設定下沒有差異。').waitFor()
    assert.equal(await page.locator('.compare-result :is(ins, del, button)').count(), 0)
    const rightPicker = page.getByLabel('右側修訂版本')
    await rightPicker.focus()
    // Headless Chromium on macOS does not commit an option on ArrowDown.
    if (process.platform === 'darwin') await rightPicker.selectOption(second.id)
    else await rightPicker.press('ArrowDown')
    await texts(page, first, second)
    assert.deepEqual(route(page), { left: tuple(first), right: tuple(second), mode: 'split', punct: 'keep' })
    await page.waitForFunction(() => document.activeElement?.id === 'compare-right-revision')
    await page.getByLabel('左側修訂版本').selectOption(third.id)
    await texts(page, third, second)
    assert.deepEqual(route(page).right, tuple(second))
    await page.getByLabel('比較模式').selectOption('inline')
    await page.getByLabel('標點設定').selectOption('ignore')
    await texts(page, third, second)
    const expected = { left: tuple(third), right: tuple(second), mode: 'inline', punct: 'ignore' }
    assert.deepEqual(route(page), expected)
    await page.getByRole('button', { name: '複製比較連結' }).click()
    const shared = await page.evaluate(() => navigator.clipboard.readText())
    assert.equal(shared, base.href + formatCompareRoute(expected))
    const reopened = await fresh.newPage()
    await reopened.goto(shared)
    await texts(reopened, third, second)
    assert.deepEqual(route(reopened), expected)
    assert.equal(await reopened.getByLabel('比較模式').inputValue(), 'inline')
    assert.equal(await reopened.getByLabel('標點設定').inputValue(), 'ignore')
    await reopened.getByRole('button', { name: 'Switch to English' }).press('Enter')
    assert.equal(await reopened.getByLabel('Comparison mode').inputValue(), 'inline')
    assert.equal(await reopened.getByLabel('Punctuation').inputValue(), 'ignore')
    await texts(reopened, third, second)
    await reopened.setViewportSize({ width: 320, height: 760 })
    assert.ok(await reopened.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const missing = { ...expected, right: [...expected.right] }
    missing.right[2] = 'rev:' + '0'.repeat(64)
    await reopened.goto(base.href + formatCompareRoute(missing))
    await reopened.getByRole('alert').waitFor()
    assert.equal(await reopened.locator('[data-original]').count(), 0)
    assert.equal(await reopened.locator('.compare-result').count(), 0)
    assert.deepEqual(route(reopened), missing)
    await reopened.goBack()
    await texts(reopened, third, second)
    await reopened.getByRole('link', { name: 'Read left revision' }).click()
    await reopened.locator('.protocol [data-block="blk:source"]').waitFor()
    assert.equal(new URL(reopened.url()).hash, fixed(third))
    await reopened.goBack()
    await texts(reopened, third, second)
    assert.deepEqual(route(reopened), expected)

    // A direct link can compare different collections without conflating their IDs.
    const manifest = await json('v1/manifest.json')
    const chapter = manifest.collections.find(c => c.id === 'daodejing')
    const chapterDoc = chapter.documents[0]
    const edition = chapterDoc.revisions[1]
    const chapterIds = ['daodejing', chapterDoc.doc_id, edition.id, 'blk:source']
    const cross = { ...expected, right: chapterIds }
    await reopened.goto(base.href + formatCompareRoute(cross))
    await reopened.locator('[data-compare-side="right"][data-revision="' + edition.id + '"] [data-original]').waitFor()
    const right = reopened.locator('[data-compare-side="right"]')
    const source = chapter.sources.find(s => s.id === edition.source_id)
    assert.equal(await right.locator('[data-original]').textContent(), await text(edition))
    assert.ok((await right.textContent()).includes(source.label))
    assert.ok((await right.textContent()).includes(source.credit))
    assert.ok((await right.textContent()).includes(source.rights))
    assert.deepEqual(route(reopened), cross)
    await reopened.locator('.compare-result').waitFor()
    assert.deepEqual(await reopened.locator('.compare-split em').allTextContents(),
      ['No matching passage', 'No matching passage'])
    assert.deepEqual(await reopened.locator('.compare-split-text').allTextContents(),
      [await text(third), await text(edition)])
    assert.equal(await reopened.locator('.inline-diff').count(), 0)
    await reopened.getByLabel('Left revision').selectOption(first.id)
    await reopened.locator('[data-compare-side="left"][data-revision="' + first.id + '"]').waitFor()
    assert.deepEqual(route(reopened).right, chapterIds)
    assert.equal(await right.locator('[data-original]').textContent(), await text(edition))

    // A late comparison response cannot replace a more recent ordinary reading.
    let release
    const gate = new Promise(resolve => { release = resolve })
    let requested
    const waiting = new Promise(resolve => { requested = resolve })
    const delayed = base.href + second.view
    await reopened.route(delayed, async intercepted => {
      requested()
      await gate
      await intercepted.continue()
    })
    try {
      await reopened.evaluate(fragment => { location.hash = fragment }, formatCompareRoute(expected))
      let timer
      try {
        await Promise.race([waiting, new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Comparison lookup not requested')), 12000)
        })])
      } finally {
        clearTimeout(timer)
      }
      await reopened.evaluate(fragment => { location.hash = fragment }, fixed(first))
      await reopened.locator('.protocol [data-block="blk:source"]').waitFor()
      const finished = reopened.waitForResponse(delayed)
      release()
      await (await finished).finished()
      await reopened.evaluate(() => new Promise(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(resolve))
      }))
      assert.equal(new URL(reopened.url()).hash, fixed(first))
      assert.equal(await reopened.locator('[data-original]').count(), 0)
      assert.equal(await reopened.locator('.protocol [data-block="blk:source"]').textContent(), await text(first))
    } finally {
      release()
      await reopened.unroute(delayed)
    }

    // Returning via browser history also restores the original initial passage.
    await page.goBack()
    await texts(page, third, second)
    assert.equal(route(page).punct, 'keep')
    await page.goBack()
    await page.goBack()
    await page.goBack()
    await page.goBack()
    await page.locator('.protocol [data-block="blk:source"]').waitFor()
    assert.equal(new URL(page.url()).hash, fixed(first))
    console.log('Comparison picker: exact originals, ordered selections, shared settings, bilingual controls, error recovery and back navigation passed')
    console.log('Comparison fragment:', formatCompareRoute(expected))
  } finally {
    await fresh.close()
    await context.close()
  }
  await checkCompareView(browser, base, json)
}
