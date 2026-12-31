import assert from 'node:assert/strict'

export async function checkId(page, id) {
  await page.locator('.revision-id').filter({ hasText: id }).waitFor()
  assert.equal(await page.locator('.revision-id').textContent(), id)
  const fixed = await page.locator('.actions a').getAttribute('href')
  assert.equal(decodeURIComponent(fixed.split('/')[4]), id)
}

export async function checkRevisions(page, releases, otherId, json) {
  const latest = releases.at(-1)
  const button = name => page.getByRole('button', { name, exact: true })
  await checkId(page, latest.id)
  assert.ok(await button('下一版').isDisabled())
  await button('複製識別碼').click()
  await button('已複製識別碼').waitFor()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  assert.equal(copied, latest.id)
  await button('上一版').click()
  await checkId(page, releases.at(-2).id)
  assert.ok(await page.locator('[data-state="idle"]').isVisible())
  await button('下一版').click()
  await checkId(page, latest.id)
  const select = page.locator('#version')
  assert.equal(await select.locator('option').count(), releases.length)
  for (const [index, entry] of releases.slice().reverse().entries()) {
    if (index) await select.selectOption({ index })
    await checkId(page, entry.id)
    assert.ok((await select.locator('option:checked').textContent()).startsWith(entry.id.slice(0, 12)))
    assert.equal(await page.locator('.reading-text').textContent(), (await json(entry.view)).blocks[0].content)
    assert.equal(await select.inputValue(), new URL(page.url()).hash)
  }
  assert.ok(await button('上一版').isDisabled())
  await page.setViewportSize({ width: 320, height: 760 })
  await button('查找版本').click()
  const search = page.getByLabel('輸入本文件的完整修訂識別碼')
  const before = page.url()
  for (const invalid of [otherId, latest.git_commit, copied.slice(0, 12)]) {
    await search.fill(invalid)
    await search.press('Enter')
    await page.getByRole('alert').waitFor()
    assert.equal(page.url(), before)
    await checkId(page, releases[0].id)
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await search.fill(' ' + copied + ' ')
  await button('開啟').click()
  await checkId(page, copied)
  await page.goBack()
  await checkId(page, releases[0].id)
  await page.goForward()
  await checkId(page, copied)
  await page.setViewportSize({ width: 1280, height: 720 })
  console.log('All protocol selections, revision ID lookup, clipboard and browser history passed')
}
