import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { alignBlocks } from './src/compare-blocks.ts'

const entry = (block_id, content) => ({ block: { block_id, content } })
const labels = { left: '初版', right: '修訂版', missing: '無對應段落' }
const original = '  甲，𠮷\n\t<b>乙 & 丙</b>  '
const long = 'word'.repeat(120)
const rows = alignBlocks(
  [entry('a', original), entry('b', long), entry('d', '')],
  [entry('a', '甲。乙'), entry('c', '只在右側'), entry('d', '末段')],
)

async function render() {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { CompareSplit } = await server.ssrLoadModule('/src/compare-split.tsx')
    const { default: css } = await server.ssrLoadModule('/src/compare-split.css?inline')
    const html = renderToStaticMarkup(createElement(CompareSplit, { rows, labels }))
    return { html, css }
  } finally {
    await server.close()
  }
}

test('aligned passages keep source labels, gaps and text at both widths', async () => {
  const before = structuredClone(rows)
  const { html, css } = await render()
  assert.deepEqual(rows, before)
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  try {
    const page = await browser.newPage()
    await page.setContent(html)
    await page.addStyleTag({ content: css })
    const pairs = page.getByRole('listitem')
    assert.equal(await pairs.count(), 4)
    assert.equal(await page.locator('b').count(), 0)
    assert.equal(await page.locator('.compare-split-text').first().innerText(), original)
    assert.equal(await page.getByText(labels.missing, { exact: true }).count(), 2)
    assert.deepEqual(await page.locator('figcaption').allTextContents(),
      rows.flatMap(() => [labels.left, labels.right]))
    assert.deepEqual(await page.locator('figure > :last-child').allTextContents(),
      [original, '甲。乙', long, labels.missing, labels.missing, '只在右側', '', '末段'])

    for (const width of [1280, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const fits = await page.evaluate(() =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('figure, figcaption, .compare-split-text')].every(el =>
          el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight))
      assert.ok(fits, `no scrolling or clipped text at ${width}px`)
      for (const pair of await pairs.all()) {
        const left = await pair.getByRole('figure', { name: labels.left }).boundingBox()
        const right = await pair.getByRole('figure', { name: labels.right }).boundingBox()
        assert.ok(left && right)
        if (width === 1280) {
          assert.equal(left.y, right.y)
          assert.ok(left.x + left.width <= right.x)
        } else {
          assert.equal(left.x, right.x)
          assert.ok(left.y + left.height <= right.y)
        }
      }
    }
  } finally {
    await browser.close()
  }
})
