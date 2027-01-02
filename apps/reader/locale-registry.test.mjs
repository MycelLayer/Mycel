import assert from 'node:assert/strict'
import { test } from 'node:test'
import { locales, resolveLocale, translator, readPreference, savePreference, storageKey } from './src/i18n/registry.ts'

test('legacy and unavailable choices keep the original default', () => {
  for (const tag of [null, 'zh-Hant', 'zh-TW', 'unknown']) assert.equal(resolveLocale(tag).tag, 'zh-TW')
  assert.equal(resolveLocale('en').tag, 'en')
  assert.equal(new Set(locales.map(item => item.tag)).size, locales.length)
})

test('preference round-trips and storage failures do not block reading', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  let stored = 'zh-Hant'
  try {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
      getItem(key) { assert.equal(key, storageKey); return stored },
      setItem(key, value) { assert.equal(key, storageKey); stored = value },
    } })
    assert.equal(readPreference().tag, 'zh-TW')
    for (const item of locales) {
      savePreference(item)
      assert.equal(stored, item.tag)
      assert.equal(readPreference(), item)
    }
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('denied') } })
    assert.equal(readPreference().tag, 'zh-TW')
    assert.doesNotThrow(() => savePreference(resolveLocale('en')))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('fallback applies per message and per missing catalog', () => {
  const catalog = { en: { 'reader.verify': 'Verify', 'reader.back': 'Back' }, 'zh-TW': { 'reader.verify': '驗證' } }
  const t = translator(catalog, 'zh-TW')
  assert.equal(t('reader.verify'), '驗證')
  assert.equal(t('reader.back'), 'Back')
  assert.equal(translator(catalog, 'unknown')('reader.verify'), 'Verify')
})

test('native readers can consume the same switch strings as the Web registry', async () => {
  const { readFile } = await import('node:fs/promises')
  const resource = new URL('./locales/language.messages.json', import.meta.url)
  const catalog = JSON.parse(await readFile(resource, 'utf8'))
  assert.deepEqual(Object.keys(catalog).sort(), locales.map(item => item.tag).sort())
  for (const { tag, name, switchLabel } of locales) {
    assert.deepEqual(catalog[tag], { 'language.name': name, 'language.switch': switchLabel })
    assert.ok(name.trim() && switchLabel.trim())
  }
  assert.equal(catalog.en['language.switch'], 'Switch to English')
  assert.equal(catalog['zh-TW']['language.switch'], '切換至繁體中文')
})
