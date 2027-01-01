import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fixedRoute, pastedRoute, shareText, splitLocation } from './src/links.ts'

const hash = '#/read/source%2Fone/doc%252F/rev%25/%F0%A0%AE%B7'

test('pasting imports only the fragment and decodes each opaque ID once', () => {
  assert.equal(fixedRoute('source/one', 'doc%2F', 'rev%', '𠮷'), hash)
  const pasted = 'https://elsewhere.example/copy?line=8#/read/source%2fone/doc%252F/rev%25/%F0%A0%AE%B7?line=1'
  assert.equal(pastedRoute(pasted), hash + '?line=1')
  assert.equal(pastedRoute(hash), hash)
  assert.deepEqual(splitLocation(hash), { hash, line: 0 })
})

test('accepts positive safe line numbers and rejects ambiguous locators', () => {
  for (const line of [1, Number.MAX_SAFE_INTEGER]) {
    const fragment = hash + '?line=' + line
    assert.deepEqual(splitLocation(fragment), { hash, line })
    assert.equal(pastedRoute(fragment), fragment)
  }
  for (const locator of ['9007199254740992', '0', '01', '1?line=2', '1&line=2']) {
    const fragment = hash + '?line=' + locator
    assert.equal(splitLocation(fragment), undefined, locator)
    assert.equal(pastedRoute(fragment), undefined, locator)
  }
})

test('rejects broken escapes, missing IDs and non-passage routes', () => {
  for (const fragment of ['#/read/a/b/c/%zz', '#/read/a/b//d', '#/read/a/b/c', '#/edit/a/b/c/d']) {
    assert.equal(pastedRoute(fragment), undefined, fragment)
  }
})

test('sharing uses the local HTTPS path or just the fragment for a file', () => {
  const fragment = hash + '?line=1'
  const page = new URL('https://reader.example/books/view?old=1#prior')
  assert.equal(shareText(fragment, page), 'https://reader.example/books/view' + fragment)
  assert.equal(shareText(fragment, new URL('file:///books/view.html')), fragment)
})
