import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatCompareRoute, parseCompareRoute } from './src/compare-links.ts'

const left = ['demo', 'doc:places', 'rev:aa', 'blk:line']
const right = ['demo', 'doc:places', 'rev:bb', 'blk:line']
const example = '#/compare/demo/doc%3Aplaces/rev%3Aaa/blk%3Aline/demo/doc%3Aplaces/rev%3Abb/blk%3Aline'
const defaultRoute = { left, right, mode: 'split', punct: 'keep' }

test('published API example round-trips exactly', () => {
  const fragment = example + '?mode=split&punct=keep'
  assert.deepEqual(parseCompareRoute(fragment), defaultRoute)
  assert.equal(formatCompareRoute(defaultRoute), fragment)
})

test('all display-setting combinations and stable ordering', () => {
  for (const mode of ['split', 'inline']) for (const punct of ['keep', 'ignore']) {
    const value = { left, right, mode, punct }
    assert.equal(formatCompareRoute(value), example + '?mode=' + mode + '&punct=' + punct)
    assert.deepEqual(parseCompareRoute(example + '?punct=' + punct + '&mode=' + mode), value)
  }
})

test('defaults apply to either omitted setting; identical duplicates do not conflict', () => {
  assert.deepEqual(parseCompareRoute(example), defaultRoute)
  assert.deepEqual(parseCompareRoute(example + '?mode=inline'), { ...defaultRoute, mode: 'inline' })
  assert.deepEqual(parseCompareRoute(example + '?punct=ignore'), { ...defaultRoute, punct: 'ignore' })
  assert.deepEqual(parseCompareRoute(example + '?mode=split&mode=split&punct=keep'), defaultRoute)
})

test('reversing passages preserves their independent order', () => {
  const value = { ...defaultRoute, left: right, right: left }
  assert.deepEqual(parseCompareRoute(formatCompareRoute(value)), value)
  assert.notEqual(formatCompareRoute(value), formatCompareRoute(defaultRoute))
})

test('Unicode and reserved characters are encoded separately without double decoding', () => {
  const value = {
    left: ['經典', '𠮷/文', 'rev:%2F', 'blk:字?#'],
    right: ['café', 'e\u0301', 'a+b', 'a b'],
    mode: 'inline', punct: 'ignore',
  }
  const fragment = formatCompareRoute(value)
  assert.equal(fragment.split('?')[0].slice('#/compare/'.length).split('/').length, 8)
  assert.ok(fragment.includes('%2F'))
  assert.ok(fragment.includes('%252F'))
  assert.ok(fragment.includes('%3F%23'))
  assert.deepEqual(parseCompareRoute(fragment), value)
})

test('rejects malformed fragment shapes and escapes', () => {
  for (const fragment of [
    '', '#/read/demo/doc/rev/blk', 'https://example.test/' + example,
    example + '/', example + '/extra', example.replace('/blk%3Aline', ''),
    example.replace('/blk%3Aline', '/'), example.replace('rev%3Aaa', '%ZZ'),
    example.replace('rev%3Aaa', '%ED%A0%80'), example.replace('rev%3Aaa', '\ud800'),
    example.replace('rev%3Aaa', 'x y'), example + '?mode=split?punct=keep',
  ]) assert.equal(parseCompareRoute(fragment), undefined, fragment)
})

test('rejects unsupported, conflicting, empty or malformed settings', () => {
  for (const query of [
    'mode=wide', 'punct=drop', 'mode=split&mode=inline',
    'punct=keep&punct=ignore', 'mode=', 'punct=', 'mode', 'mode=split&',
    'mode=%ZZ', 'mode=split&punct=%E0%A4', 'mode=split&unknown=x',
    'mode=split=inline', 'mode=split&%6Dode=inline',
  ]) assert.equal(parseCompareRoute(example + '?' + query), undefined, query)
})

test('formatter rejects invalid caller-supplied tuple or setting', () => {
  assert.throws(() => formatCompareRoute({ ...defaultRoute, left: ['', ...left.slice(1)] }))
  assert.throws(() => formatCompareRoute({ ...defaultRoute, right: right.slice(1) }))
  assert.throws(() => formatCompareRoute({ ...defaultRoute, left: Array(4) }))
  assert.throws(() => formatCompareRoute({ ...defaultRoute, left: 'abcd' }))
  assert.throws(() => formatCompareRoute({ ...defaultRoute, mode: 'other' }))
  assert.throws(() => formatCompareRoute({ ...defaultRoute, punct: 'other' }))
})
