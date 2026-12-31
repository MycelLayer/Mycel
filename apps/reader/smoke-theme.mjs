import assert from 'node:assert/strict'
import { atLine, fixedRoute } from './src/links.ts'

// Reader text sits on solid surfaces. Walk past transparent wrappers to the painted ancestor.
function weakestContrast() {
  function luminance(rgb) {
    const [r, g, b] = rgb.match(/[0-9.]+/g).map(channel => {
      const value = Number(channel) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    return r * 0.2126 + g * 0.7152 + b * 0.0722
  }
  let minimum
  for (const el of document.querySelectorAll('body *')) {
    if (!el.checkVisibility() || el.closest('svg, select')) continue
    const text = [...el.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())
    if (!text && !el.matches('textarea, .themes button')) continue
    let surface = el
    while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement
    const fg = luminance(getComputedStyle(el).color)
    const bg = luminance(getComputedStyle(surface).backgroundColor)
    const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
    if (!minimum || ratio < minimum.ratio) minimum = { ratio, element: el.outerHTML.slice(0, 100) }
  }
  return minimum
}

export async function checkThemes(browser, base, latest) {
  const page = await browser.newPage({ colorScheme: 'dark' })
  page.setDefaultTimeout(10000)
  const button = name => page.getByRole('button', { name, exact: true })
  const minimum = { light: Infinity, dark: Infinity }
  async function expectTheme(name, scheme) {
    await page.locator('html[data-theme="' + scheme + '"]').waitFor()
    assert.equal(await page.locator('.themes [aria-pressed=true]').getAttribute('aria-label'), name)
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), scheme)
  }
  async function checkBoth() {
    const url = page.url()
    for (const [name, scheme] of [['淺色', 'light'], ['深色', 'dark']]) {
      await button(name).click()
      await expectTheme(name, scheme)
      assert.equal(page.url(), url)
      const { ratio, element } = await page.evaluate(weakestContrast)
      assert.ok(ratio >= 4.5, scheme + ' contrast ' + ratio + ' for ' + element)
      minimum[scheme] = Math.min(minimum[scheme], ratio)
    }
  }
  try {
    await page.goto(base.href)
    await expectTheme('跟隨系統', 'dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await expectTheme('跟隨系統', 'light')
    await button('深色').press('Space')
    await expectTheme('深色', 'dark')
    assert.ok(await button('深色').evaluate(el => el.matches(':focus-visible')))
    await page.reload()
    await expectTheme('深色', 'dark')
    await page.setViewportSize({ width: 320, height: 760 })
    const brand = await page.locator('header > a').boundingBox()
    const themes = await page.locator('.themes').boundingBox()
    assert.ok(themes.x >= brand.x + brand.width && themes.y < brand.y + brand.height)
    await page.locator('.catalog summary').first().click()
    await button('開啟段落連結').click()
    await page.locator('#passage').fill('bad')
    await page.locator('#passage').press('Enter')
    await page.getByRole('alert').waitFor()
    await checkBoth()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

    await page.setViewportSize({ width: 1280, height: 800 })
    const route = fixedRoute('protocol', 'doc:mycel-protocol', latest.id, 'blk:source')
    await page.goto(base.href + atLine(route, 758))
    const title = page.locator('.reading-text [aria-current] .stop-title')
    await title.filter({ hasText: '10.1.2 Eligible Heads' }).waitFor()
    await page.locator('.verify').click()
    await page.locator('[data-state="passed"]').waitFor()
    const position = () => page.locator('.reading-text').evaluate(el => el.scrollTop)
    const top = await position()
    assert.ok(top > 0)
    await checkBoth()
    assert.equal(await position(), top)
    assert.equal(await page.locator('.revision-id').textContent(), latest.id)
    assert.match(await title.textContent(), /10.1.2 Eligible Heads/)
    assert.ok(await page.locator('[data-state="passed"]').isVisible())

    await page.goto(base.href + '#/daodejing')
    await page.getByLabel('選擇段落').selectOption({ index: 2 })
    await page.waitForURL(/line=2$/)
    await page.locator('.chapter [aria-current] .stop-title').waitFor()
    await checkBoth()
    await page.getByRole('link', { name: '測試文集' }).click()
    await page.locator('.groups a[aria-current]').waitFor()
    await page.route('**/evidence.json', route => route.abort())
    await page.locator('.verify').click()
    await page.locator('[data-state="failed"]').waitFor()
    await checkBoth()
    await button('跟隨系統').click()
    await page.reload()
    await expectTheme('跟隨系統', 'light')
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw new Error('Storage disabled') },
    }))
    await page.reload()
    await expectTheme('跟隨系統', 'light')
    await button('深色').click()
    await expectTheme('深色', 'dark')
    console.log('Minimum sampled contrast in light and dark themes', minimum)
  } finally {
    await page.close()
  }
}
