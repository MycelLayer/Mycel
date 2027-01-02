import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatCompareRoute, parseCompareRoute } from './src/compare-links.ts'

const path = '#/compare/a/doc%2F1/rev%3Aa/blk%3F1/b/doc%252F1/rev%3Ab/blk%232'
const left = ['a', 'doc/1', 'rev:a', 'blk?1']
const right = ['b', 'doc%2F1', 'rev:b', 'blk#2']

test('encoded settings and identical repeats canonicalize to one mode then one punct', () => {
  for (const [query, mode, punct] of [
    ['%70unct=ign%6Fre&m%6Fde=%69nline', 'inline', 'ignore'],
    ['punct=ignore&%6Dode=in%6Cine&punc%74=%69gnore&mode=inline', 'inline', 'ignore'],
    ['p%75nct=k%65ep&mode=split&punct=keep&mod%65=spl%69t', 'split', 'keep'],
  ]) {
    const route = parseCompareRoute(path + '?' + query)
    assert.deepEqual(route, { left, right, mode, punct }, query)
    const canonical = formatCompareRoute(route)
    assert.equal(canonical, path + '?mode=' + mode + '&punct=' + punct, query)
    const reparsed = parseCompareRoute(canonical)
    assert.deepEqual(reparsed, route)
    assert.equal(formatCompareRoute(reparsed), canonical)
  }
})

test('encoding cannot hide a conflicting setting in either order', () => {
  for (const [plain, encoded] of [
    ['mode=split', '%6Dode=%69nline'],
    ['punct=keep', 'p%75nct=ign%6Fre'],
  ]) {
    for (const query of [plain + '&' + encoded, encoded + '&' + plain]) {
      assert.equal(parseCompareRoute(path + '?' + query), undefined, query)
    }
  }
})
