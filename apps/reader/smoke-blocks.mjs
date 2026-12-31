import assert from 'node:assert/strict'

export async function checkBlocks(page, fixed, native, requests) {
  const read = () => page.locator('[data-block]').evaluateAll(nodes =>
    nodes.map(el => [el.dataset.block, el.textContent]))
  const original = [['blk:ch', '地名'], ['blk:line', '古𠮷野。']]
  const heading = fixed.replace('blk%3Aline', 'blk%3Ach')
  const current = page.locator('.block-link[aria-current="location"]')
  const expectTarget = async url => {
    const hash = new URL(url).hash
    await page.locator('.block-link[aria-current][href="' + hash + '"]').waitFor()
    assert.equal(await current.count(), 1)
    assert.equal(await page.locator('.actions a').getAttribute('href'), hash)
    assert.equal(page.url(), url)
  }
  await expectTarget(fixed)
  assert.deepEqual(await read(), original)
  assert.equal(await page.getByRole('heading', { level: 1, name: '地名' }).count(), 1)
  const count = requests.length
  await page.locator('.block-link').first().click()
  await expectTarget(heading)
  await page.getByRole('button', { name: '複製段落連結' }).click()
  await page.getByRole('button', { name: '已複製連結' }).waitFor()
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), heading)
  await page.goBack()
  await expectTarget(fixed)
  assert.equal(requests.length, count)
  assert.ok(await page.locator('[data-state="passed"]').isVisible())
  await page.goForward()
  await expectTarget(heading)
  await page.reload()
  await expectTarget(heading)
  assert.deepEqual(await read(), original)
  await page.locator('.verify').click()
  await page.locator('[data-state="passed"]').waitFor()

  // A synthetic view tests sibling order and literal text without changing the signed fixture.
  const block = (name, kind, content, children = []) =>
    ({ block_id: 'blk:' + name, block_type: kind, content, children })
  const annotation = '  <em>原文</em> & 「𠮷」\r\n\r\n\t注。  '
  const verse = '春，夏；\n\n秋、冬。\n'
  const view = structuredClone(native)
  view.blocks[0].children[0].children.push(block('note', 'annotation', annotation))
  view.blocks[0].children.push(block('verse', 'verse', verse), block('empty', 'paragraph', ''))
  view.blocks.push(block('last', 'quote', '「語」'))
  await page.route('**/view.json', route => route.fulfill({ json: view }))
  try {
    await page.setViewportSize({ width: 320, height: 760 })
    await page.reload()
    await expectTarget(heading)
    assert.deepEqual(await read(), [...original, ['blk:note', annotation], ['blk:verse', verse],
      ['blk:empty', ''], ['blk:last', '「語」']])
    assert.equal(await page.locator('[data-block] em').count(), 0)
    assert.ok(await page.locator('[data-block]').evaluateAll(nodes =>
      nodes.every(el => getComputedStyle(el).whiteSpace === 'pre-wrap' && el.offsetHeight > 0)))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('.verify').click()
    await page.locator('[data-state="failed"]').waitFor()
    // Repetition outside the linked heading must also invalidate the whole view.
    view.blocks.at(-1).block_id = 'blk:note'
    await page.reload()
    await page.getByRole('alert').filter({ hasText: '重複的區塊識別碼' }).waitFor()
    assert.deepEqual(await read(), [])
  } finally {
    await page.unroute('**/view.json')
  }
  await page.goto(fixed)
  await expectTarget(fixed)
  console.log('Block order, nested links, literal text, replay and duplicate ID checks passed')
}
