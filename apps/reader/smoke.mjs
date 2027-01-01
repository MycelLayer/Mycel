import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { checkComparePicker } from './smoke-compare-picker.mjs'
import { checkLayout } from './smoke-layout.mjs'
import { checkThemes } from './smoke-theme.mjs'
import { checkRecovery } from './smoke-recovery.mjs'
import { checkLanguage } from './smoke-language.mjs'
import { checkLinks } from './smoke-links.mjs'
import { checkBlocks } from './smoke-blocks.mjs'
import { checkId, checkRevisions } from './smoke-revision.mjs'
import { checkChapter, checkSections } from './smoke-navigation.mjs'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
let browser
try {
  const base = new URL('/Mycel/reader/', server.resolvedUrls.local[0])
  const json = async path => JSON.parse(await readFile('dist/' + path, 'utf8'))
  const manifest = await json('v1/manifest.json')
  const group = id => manifest.collections.find(collection => collection.id === id).documents[0]
  const register = JSON.parse(await readFile('../../docs/reader/daodejing-01.sources.json', 'utf8'))
  const chapter = group('daodejing')
  const editions = manifest.collections.find(c => c.id === 'daodejing').sources
  assert.deepEqual(editions, register.sources)
  assert.equal(editions.length, 3)
  assert.deepEqual(chapter.revisions.map(r => r.source_id), editions.map(e => e.id))
  const roots = (await json(chapter.history)).nodes
  assert.deepEqual(roots.map(n => n.revision_id), chapter.revisions.map(r => r.id))
  assert.deepEqual(roots.map(n => n.parents), [[], [], []])
  const spec = group('protocol')
  const history = await json(spec.history)
  const releases = spec.revisions
  assert.equal(releases.length, 23)
  assert.equal(history.nodes.length, releases.length)
  assert.equal(new Set(releases.map(r => r.git_commit)).size, releases.length)
  const git = (...args) => execFileSync('git', ['--no-replace-objects', ...args], { encoding: 'utf8' })
  for (const [i, entry] of releases.entries()) {
    assert.match(entry.git_commit, /^[0-9a-f]{40}$/)
    const node = history.nodes[i]
    assert.equal(node.git_commit, entry.git_commit)
    assert.equal(node.revision_id, entry.id)
    assert.deepEqual(node.parents, i ? [releases[i - 1].id] : [])
    const raw = git('cat-file', 'blob', entry.git_commit + ':' + entry.git_path)
    const view = await json(entry.view)
    assert.equal(view.revision_id, entry.id)
    assert.equal(view.blocks[0].content, raw)
    assert.equal(node.claimed_at + ' ' + entry.git_subject, git('show', '-s', '--format=%at %s', entry.git_commit).trim())
    assert.equal((await json(view.evidence)).objects.length, 2 * (i + 1))
  }
  const demo = group('demo')
  const revision = demo.revisions[0]
  const fork = await json(demo.history)
  assert.deepEqual(fork.nodes.map(n => n.revision_id), demo.revisions.map(r => r.id))
  assert.deepEqual(fork.nodes.map(n => n.parents), [[], [revision.id], [revision.id]])
  const bundle = await json('v1/' + manifest.dataset + '/groups.json')
  assert.deepEqual(bundle.revisions.map(r => r.revision_id), fork.nodes.map(n => n.revision_id))
  const { north, south } = bundle.profiles
  assert.deepEqual({ ...north, view_admission: south.view_admission }, south)
  assert.notDeepEqual(north.view_admission, south.view_admission)
  assert.deepEqual(demo.profiles.map(p => p.id), ['north', 'south'])
  const choices = []
  for (const profile of demo.profiles) {
    assert.match(profile.label, /（虛構）$/)
    const result = await json(profile.result)
    assert.equal(result.profile_id, profile.id)
    assert.equal(result.doc_id, demo.doc_id)
    assert.equal(result.dataset, manifest.dataset)
    assert.equal(result.outcome, 'selected')
    assert.equal(result.pending, null)
    const [key] = bundle.profiles[profile.id].view_admission.admitted_keys
    const vote = bundle.views.find(v => v.maintainer === key)
    assert.equal(result.selected_revision_id, vote.documents[demo.doc_id])
    choices.push(result.selected_revision_id)
  }
  assert.deepEqual(new Set(choices), new Set(demo.revisions.slice(1).map(r => r.id)))
  const native = await json(revision.view)
  assert.equal(native.revision_id, revision.id)
  const nested = native.blocks[0].children[0]
  assert.equal(nested.content, '古𠮷野。')
  const fixed = base.href + '#/read/demo/doc%3Aplaces/' +
    encodeURIComponent(revision.id) + '/blk%3Aline'
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  const requests = []
  page.on('request', request => requests.push(request.url()))
  page.on('pageerror', error => console.error(error))
  await page.goto(base.href)
  const latest = releases.at(-1)
  const home = page.getByRole('heading', { name: '文集目錄' })
  await home.waitFor()
  const classic = page.getByRole('region', { name: '道德經' })
  const protocol = page.getByRole('region', { name: 'Mycel Protocol' })
  assert.equal(await page.locator('.shelf section').count(), 2)
  assert.ok((await classic.innerText()).includes(editions.length + ' 種底本'))
  assert.ok((await protocol.innerText()).includes(releases.length + ' 次修訂'))
  await classic.locator('summary').press('Enter')
  const editionLinks = classic.locator('h3 a')
  for (const [i, edition] of editions.entries()) {
    const link = editionLinks.nth(i)
    assert.equal(await link.textContent(), edition.label)
    assert.ok((await link.getAttribute('href')).includes(encodeURIComponent(chapter.revisions[i].id)))
    const notes = await classic.innerText()
    for (const key of ['credit', 'origin', 'transcription', 'rights']) assert.ok(notes.includes(edition[key]))
  }
  await protocol.locator('summary').click()
  const gitSource = manifest.collections.find(c => c.id === 'protocol').sources[0]
  for (const key of ['origin', 'rights', 'transcription']) assert.ok((await protocol.innerText()).includes(gitSource[key]))
  assert.ok((await protocol.getByRole('link', { name: '閱讀初稿' }).getAttribute('href')).includes(encodeURIComponent(releases[0].id)))
  for (const width of [1280, 360, 320]) {
    await page.setViewportSize({ width, height: 760 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  assert.deepEqual(requests.filter(url => url.includes('/v1/')), [base.href + 'v1/manifest.json'])
  await editionLinks.last().click()
  await page.getByRole('heading', { name: editions.at(-1).label, exact: true }).waitFor()
  assert.ok(page.url().includes(encodeURIComponent(chapter.revisions.at(-1).id)))
  await page.goBack()
  await home.waitFor()
  await classic.getByRole('link', { name: '閱讀第一章' }).click()
  await page.getByRole('heading', { name: editions[0].label, exact: true }).waitFor()
  await page.getByRole('link', { name: '文集目錄' }).click()
  await home.waitFor()
  await page.setViewportSize({ width: 1280, height: 720 })
  await protocol.getByRole('link', { name: '閱讀最新修訂' }).click()
  console.log('Manifest-only index, source notes, fixed edition links and return navigation passed')
  const source = page.locator('[data-block="blk:source"]')
  assert.equal(await source.textContent(), (await json(latest.view)).blocks[0].content)
  const original = entry => 'https://github.com/MycelLayer/Mycel/blob/' + entry.git_commit + '/' + entry.git_path
  assert.equal(await page.locator('aside a').getAttribute('href'), original(latest))
  assert.ok(!requests.some(url => url.endsWith('.wasm') || url.endsWith('.bin')))
  await page.locator('.verify').click()
  await page.locator('[data-state="passed"]').waitFor()
  if (process.env.SPEC_SCREENSHOT) await page.screenshot({ path: process.env.SPEC_SCREENSHOT })
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.origin })
  await checkSections(page, requests)
  await checkRevisions(page, releases, chapter.revisions[0].id, json)
  const first = releases[0]
  await page.locator('#version').selectOption({ index: releases.length - 1 })
  await page.locator('aside a[href="' + original(first) + '"]').waitFor()
  assert.ok(page.url().includes(encodeURIComponent(first.id)))
  assert.equal(await page.getByLabel('選擇章節').locator('option').count(), 21)
  assert.equal(await page.locator('.reading-text [aria-current]').count(), 0)
  await page.reload()
  assert.equal(await source.textContent(), (await json(first.view)).blocks[0].content)
  await page.setViewportSize({ width: 360, height: 760 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1280, height: 720 })
  // Both paths are valid, but swapping in today's path must break the signed provenance.
  for (const override of [{ git_commit: '0'.repeat(40) }, { git_path: 'docs/protocol/PROTOCOL.en.md' }]) {
    await page.route('**/manifest.json', async route => {
      const catalog = structuredClone(manifest)
      const revisions = catalog.collections.find(c => c.id === 'protocol').documents[0].revisions
      Object.assign(revisions[0], override)
      await route.fulfill({ json: catalog })
    })
    await page.reload()
    await page.locator('aside a[href="' + original({ ...first, ...override }) + '"]').waitFor()
    await page.locator('.verify').click()
    await page.locator('[data-state="failed"]').waitFor()
    assert.match(await page.getByRole('status').textContent(), /Git/)
    await page.unroute('**/manifest.json')
  }
  await page.route('**/*-evidence.json', async route => {
    const response = await route.fetch()
    const index = await response.json()
    index.objects.splice(-2)
    await route.fulfill({ response, json: index })
  })
  await page.goto('about:blank')
  await page.goto(base.href + '#/protocol')
  await page.locator('aside a[href="' + original(latest) + '"]').waitFor()
  await page.locator('.verify').click()
  await page.locator('[data-state="failed"]').waitFor()
  await page.unroute('**/*-evidence.json')
  console.log('Rejected changed Git provenance and incomplete ancestry')
  console.log('Git history, native export, browser replay and pinned links agree:', releases.length)
  await page.goto("about:blank")
  requests.length = 0
  await page.goto(fixed)
  await checkId(page, revision.id)
  const line = page.locator('[data-block="blk:line"]')
  assert.equal(await line.textContent(), nested.content)
  assert.ok(!requests.some(url => url.endsWith('.wasm') || url.endsWith('.bin')))
  await page.locator('.verify').click()
  await page.locator('[data-state="passed"]').waitFor()
  assert.ok(requests.some(url => url.endsWith('.wasm')))
  assert.ok(requests.every(url => url.startsWith(base.href)))
  console.log('Native and WASM replay agree:', native.revision_id, native.state_hash, nested.content)
  if (process.env.READER_SCREENSHOT) await page.screenshot({ path: process.env.READER_SCREENSHOT })
  await checkBlocks(page, fixed, native, requests)

  await page.setViewportSize({ width: 360, height: 760 })
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const pinned = []
  for (const [i, profile] of demo.profiles.entries()) {
    await page.getByRole('link', { name: profile.label }).click()
    await page.locator('.groups [aria-current][href$="/' + profile.id + '"]').waitFor()
    await checkId(page, choices[i])
    assert.equal(await line.textContent(), ['𠮷野。', '吉野。'][i])
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.locator('.verify').click()
    await page.locator('[data-state="passed"]').waitFor()
    const link = await page.locator('.actions a').getAttribute('href')
    assert.equal(base.href + link, fixed.replace(encodeURIComponent(revision.id), encodeURIComponent(choices[i])))
    await page.getByRole('button', { name: '複製段落連結' }).click()
    await page.getByRole('button', { name: '已複製連結' }).waitFor()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), base.href + link)
    pinned.push(link)
  }
  // A citation must still resolve even if the profile result changes or becomes invalid.
  await page.route('**/north.json', async route => {
    await route.fulfill({ json: await json(demo.profiles[1].result) })
  })
  await page.getByRole('link', { name: demo.profiles[0].label }).click()
  await page.getByRole('alert').waitFor()
  assert.equal(await line.count(), 0)
  await page.goto(base.href + pinned[0])
  assert.equal(await line.textContent(), '𠮷野。')
  await page.reload()
  assert.equal(await line.textContent(), '𠮷野。')
  await page.unroute('**/north.json')
  await page.getByRole('link', { name: '共同原稿' }).click()
  await page.locator('.groups [aria-current]').waitFor()
  assert.equal(page.url(), fixed)
  assert.equal(await line.textContent(), nested.content)
  console.log('Fictional groups select both siblings, reject a mismatched profile and preserve fixed links')
  await page.goto(fixed + '?line=1')
  await page.getByRole('alert').waitFor()
  assert.equal(await line.count(), 0)
  await page.goto(fixed.replace('blk%3Aline', 'blk%3Amissing'))
  await page.getByRole('alert').waitFor()
  assert.equal(await line.count(), 0)
  await page.goto(fixed)
  await line.waitFor()
  await page.route('**/patch.bin', async route => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replace('𠮷', '吉') })
  })
  await page.locator('.verify').click()
  await page.locator('[data-state="failed"]').waitFor()
  await page.unroute('**/patch.bin')
  await page.route('**/evidence.json', async route => {
    const response = await route.fetch()
    const index = await response.json()
    index.objects.find(object => object.id.startsWith('patch:')).id = 'patch:wrong'
    await route.fulfill({ response, json: index })
  })
  await page.reload()
  await page.locator('.verify').click()
  await page.locator('[data-state="failed"]').waitFor()
  console.log('Missing block, altered patch and conflicting patch ID rejected')
  await page.unroute('**/evidence.json')
  await page.getByRole('link', { name: '道德經', exact: true }).click()
  for (const [i, edition] of editions.entries()) {
    const entry = chapter.revisions[i]
    if (i) await page.locator('#edition').selectOption({ index: i })
    await page.getByRole('heading', { name: edition.label, exact: true }).waitFor()
    const text = await page.locator('.chapter [data-block]').textContent()
    assert.equal(createHash('sha256').update(text).digest('hex'), edition.text_sha256)
    assert.equal(Buffer.byteLength(text), edition.utf8_bytes)
    assert.deepEqual(text.split('\n').map(s => [...s].length), edition.segment_scalars)
    assert.ok(page.url().includes(encodeURIComponent(entry.id)))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const notes = await page.locator('aside').textContent()
    for (const field of ['credit', 'transcription', 'rights']) assert.ok(notes.includes(edition[field]))
    for (const [key, url] of Object.entries(edition)) {
      if (key.endsWith('url')) assert.equal(await page.locator('aside a[href="' + url + '"]').count(), 1)
    }
    await checkId(page, entry.id)
    await checkChapter(page, i, text)
    await page.reload()
    assert.equal(await page.locator('.reading-text [aria-current] .stop-title').textContent(), text.split('\n').at(-1))
    assert.equal(await page.locator('.chapter [data-block]').textContent(), text)
    await page.locator('.verify').click()
    await page.locator('[data-state="passed"]').waitFor()
  }
  await page.route('**/manifest.json', async route => {
    const response = await route.fetch()
    const data = await response.json()
    data.collections.find(c => c.id === 'daodejing').sources[2].credit = 'incorrect credit'
    await route.fulfill({ response, json: data })
  })
  await page.reload()
  await page.locator('.verify').click()
  await page.locator('[data-state="failed"]').waitFor()
  assert.match(await page.getByRole('status').textContent(), /轉錄來源/)
  console.log('Three signed chapter 1 readings match the register. Altered credit rejected.')
  await page.unroute('**/manifest.json')
  await page.route('**/manifest.json', async route => {
    const data = structuredClone(manifest)
    const sources = data.collections.find(c => c.id === 'daodejing').sources
    sources.push(sources[0])
    await route.fulfill({ json: data })
  })
  await page.goto('about:blank')
  await page.goto(base.href)
  await page.getByRole('alert').waitFor()
  assert.equal(await page.locator('.shelf').count(), 0)
  console.log('Ambiguous edition source rejected at the collection index')
  await checkLinks(browser, base, latest, chapter.revisions[2], pinned[0])
  await checkLayout(browser, base, releases)
  await checkThemes(browser, base, latest)
  await checkRecovery(browser, base, chapter.revisions)
  await checkLanguage(browser, base, latest, chapter.revisions[2])
  await checkComparePicker(browser, base, releases, json)
} finally {
  await browser?.close()
  await server.close()
}
