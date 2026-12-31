import assert from 'node:assert/strict'
import { fixedRoute } from './src/links.ts'

const settle = page => page.evaluate(() => new Promise(resolve =>
  requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))

const widths = [320, 336, 360, 390, 540, 741, 768, 781, 820, 821, 1024, 1280, 1440]

async function checkWidths(page, name) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 820 ? 360 : 800 })
    // Allow ResizeObserver and the browser's scrolling and font layout to settle.
    await settle(page)
    const failures = await page.evaluate(() => {
      const problems = []
      const all = selector => [...document.querySelectorAll(selector)]
      const describe = el => el.className || el.id || el.tagName
      if (document.documentElement.scrollWidth > innerWidth) problems.push('page overflow')
      for (const el of all('header, nav, main, section, article, div, aside, dd, details, p, pre, code, button, textarea, h1, h2')) {
        if (!el.clientWidth) continue
        if (el.scrollWidth > el.clientWidth + 1) problems.push(describe(el) + ' too wide')
        if (el.scrollHeight > el.clientHeight + 1 && !el.matches('.protocol aside, .protocol pre')) {
          problems.push(describe(el) + ' too tall')
        }
      }
      if (all('select').length !== all('.picker').length) problems.push('missing wrapping control')
      for (const picker of all('.picker')) {
        const label = picker.querySelector('span')
        const control = picker.querySelector('select')
        const box = picker.getBoundingClientRect()
        const bounds = label.getBoundingClientRect()
        if (!label.checkVisibility() || label.textContent !== control.selectedOptions[0].textContent.trimStart() ||
          bounds.left < box.left || bounds.right > box.right - 26 || bounds.bottom > box.bottom) {
          problems.push('clipped label ' + label.textContent)
        }
      }
      for (const book of all('.open-book')) {
        const action = book.querySelector('a').getBoundingClientRect()
        const summary = book.querySelector('summary').getBoundingClientRect()
        if (action.right > summary.left && action.bottom > summary.top) problems.push('overlapping source notes')
      }
      const title = document.querySelector('.protocol .reading-text [aria-current] .stop-title')
      if (title) {
        const rect = title.getBoundingClientRect()
        const panel = title.closest('pre').getBoundingClientRect()
        if (rect.top < panel.top || rect.bottom > panel.bottom) problems.push('heading lost on resize')
      }
      return problems
    })
    assert.deepEqual(failures, [], name + ' at ' + width + 'px: ' + failures.join(', '))
  }
}

export async function checkLayout(browser, base, releases) {
  const page = await browser.newPage()
  page.setDefaultTimeout(10000)
  try {
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
    await page.goto(base.href)
    await page.getByRole('button', { name: '開啟段落連結' }).click()
    for (const note of await page.locator('summary').all()) await note.click()
    const longest = releases.reduce((a, b) => a.git_subject.length > b.git_subject.length ? a : b)
    const url = base.href + fixedRoute('protocol', 'doc:mycel-protocol', longest.id, 'blk:source')
    await page.locator('#passage').fill(url)
    await checkWidths(page, 'catalog, notes and pasted link')
    assert.equal(await page.locator('#passage').inputValue(), url)
    await page.locator('#passage').press('Enter')
    await page.locator('#version').waitFor()
    await page.getByRole('button', { name: '查找版本' }).click()
    await page.locator('#revision-search').fill(longest.id)
    await page.getByRole('button', { name: '複製段落連結' }).click()
    await page.locator('.manual-copy textarea').waitFor()
    await checkWidths(page, 'revision, ID lookup and manual copy')
    assert.equal(await page.locator('.manual-copy textarea').inputValue(), url)
    const chapters = page.getByLabel('選擇章節')
    const longestHeading = await chapters.locator('option').evaluateAll(options =>
      options.reduce((a, b) => a.textContent.length > b.textContent.length ? a : b).value)
    await chapters.selectOption(longestHeading)
    await page.locator('.reading-text [aria-current]').waitFor()
    await checkWidths(page, 'pinned protocol heading')
    const body = page.locator('.protocol pre')
    await body.evaluate(el => new Promise(resolve => {
      el.addEventListener('scroll', () => resolve(), { once: true })
      el.scrollTop = 0
    }))
    await page.setViewportSize({ width: 360, height: 760 })
    await settle(page)
    assert.equal(await body.evaluate(el => el.scrollTop), 0, 'manual scroll position reset on resize')
    await page.getByRole('link', { name: '道德經', exact: true }).click()
    await page.locator('#edition').selectOption({ index: 2 })
    await page.getByRole('heading', { name: /馬王堆/ }).waitFor()
    await page.getByLabel('選擇段落').selectOption({ index: 2 })
    await page.locator('.chapter [aria-current]').waitFor()
    await checkWidths(page, 'silk transcription')
    await page.getByRole('link', { name: '測試文集' }).click()
    await page.locator('.groups a').last().click()
    await page.locator('.groups a[aria-current][href$="/south"]').waitFor()
    await checkWidths(page, 'group reading')
    console.log('Reader layout passed at', widths.length, 'widths from 320 to 1440 CSS pixels')
  } finally {
    await page.close()
  }
}
