import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { build } from 'vite'

// Bundle only the comparison component. Reuse the same root between inputs
// so navigation state cannot be reset accidentally by reloading the page.
async function fixture(page) {
  const entry = 'virtual:compare-navigation'
  const { output } = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, rolldownOptions: { input: entry } },
    plugins: [{
      name: 'compare-navigation-fixture',
      resolveId(id) { if (id === entry) return id },
      load(id) {
        if (id === entry) return `
          import { createElement } from 'react'
          import { createRoot } from 'react-dom/client'
          import { flushSync } from 'react-dom'
          import { compareText } from '/src/compare-text.ts'
          import { InlineDiff } from '/src/inline-diff.tsx'
          const root = createRoot(document.querySelector('main'))
          window.compare = (left, right, mode) => flushSync(() => root.render(createElement(InlineDiff, {
            runs: compareText(left, right, mode),
            labels: { insert: '新增', delete: '刪除' },
            navigation: { previous: '上一處', next: '下一處', position: (i, n) => i + ' / ' + n },
          })))
        `
      },
    }],
  })
  await page.setContent('<main></main><button>After</button>')
  await page.addStyleTag({ content: output.find(file => file.fileName.endsWith('.css')).source })
  await page.addScriptTag({ type: 'module', content: output.find(file => file.isEntry).code })
}

test('keyboard navigation follows rendered edits and resets on new comparisons', async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage()
    await fixture(page)
    const previous = page.getByRole('button', { name: '上一處' })
    const next = page.getByRole('button', { name: '下一處' })
    const status = page.getByRole('status')
    const press = key => page.keyboard.press(key)

    async function compare(left, right, mode = 'keep') {
      await page.evaluate(args => window.compare(...args), [left, right, mode])
      const originals = await page.locator('[data-left]').evaluateAll(spans =>
        ['left', 'right'].map(side => spans.map(span => span.dataset[side]).join('')))
      assert.deepEqual(originals, [left, right])
    }

    async function checkEdit(tag, text, position) {
      const edit = page.locator('ins:focus, del:focus')
      assert.equal(await edit.count(), 1)
      assert.deepEqual(await edit.evaluate(el => [el.localName, el.lastChild.textContent]), [tag, text])
      assert.ok(await edit.evaluate(el => getComputedStyle(el).outlineStyle !== 'none'))
      assert.equal(await status.textContent(), position)
      assert.equal(await edit.getAttribute('aria-describedby'), await status.getAttribute('id'))
    }

    await compare('甲舊乙', '甲𠮷乙')
    assert.equal(await status.textContent(), '0 / 2')
    assert.equal(await status.getAttribute('aria-atomic'), 'true')
    await press('Tab')
    assert.ok(await previous.evaluate(el => el === document.activeElement))
    await press('Tab')
    assert.ok(await next.evaluate(el => el === document.activeElement))
    await press('Enter')
    await checkEdit('del', '舊', '1 / 2')
    await press('Shift+Tab')
    await press('Space')
    await checkEdit('ins', '𠮷', '2 / 2')
    await press('Shift+Tab')
    await press('Enter')
    await checkEdit('del', '舊', '1 / 2')
    await press('Shift+Tab')
    await press('Shift+Tab')
    await press('Space')
    await checkEdit('ins', '𠮷', '2 / 2')
    await press('Tab')
    assert.equal(await page.locator(':focus').textContent(), 'After')

    await compare('甲，舊和乙。', '甲！新和乙外？', 'ignore')
    assert.equal(await status.textContent(), '0 / 3')
    await previous.press('Enter')
    await checkEdit('ins', '外', '3 / 3')
    await next.press('Enter')
    await checkEdit('del', '舊', '1 / 3')
    await next.press('Space')
    await checkEdit('ins', '新', '2 / 3')

    await compare('甲，乙', '甲。乙')
    assert.equal(await status.textContent(), '0 / 2')
    await next.press('Enter')
    await checkEdit('del', '，', '1 / 2')
    await page.setViewportSize({ width: 320, height: 640 })
    const long = '甲\n'.repeat(100)
    await compare(long, long + '乙')
    await next.press('Enter')
    await checkEdit('ins', '乙', '1 / 1')
    const box = await page.locator('ins:focus').boundingBox()
    assert.ok(box.y >= 0 && box.y + box.height <= 640)
    await press('Shift+Tab')
    await press('Space')
    await checkEdit('ins', '乙', '1 / 1')

    for (const args of [['甲，乙', '甲。乙', 'ignore'], ['同文', '同文']]) {
      await compare(...args)
      assert.equal(await page.locator('main button, ins, del').count(), 0)
      assert.equal(await status.count(), 0)
    }
  } finally {
    await browser.close()
  }
})
