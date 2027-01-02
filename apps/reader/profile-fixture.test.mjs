import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const fixtureUrl = new URL('../reader-export/fixture/groups.json', import.meta.url)
const fixture = JSON.parse(readFileSync(fixtureUrl, 'utf8'))
const isNonEmpty = (value) => typeof value === 'string' && value.trim().length > 0

const withoutAdmittedKeys = (profile) => {
  const { admitted_keys: _, ...viewAdmission } = profile.view_admission
  return { ...profile, view_admission: viewAdmission }
}

const assertProfileFixture = ({ profiles: { north, south }, views, revisions }) => {
  assert.ok(north?.view_admission && south?.view_admission)
  assert.deepEqual(withoutAdmittedKeys(north), withoutAdmittedKeys(south), 'profile drift')
  assert.equal(north.view_admission.mode, 'admitted-only')
  const placeRevisions = new Set(
    revisions
      .filter((rev) => rev?.doc_id === 'doc:places' && isNonEmpty(rev.revision_id))
      .map((rev) => rev.revision_id)
  )
  const [northLink, southLink] = [north, south].map((profile) => {
    const keys = profile.view_admission.admitted_keys
    assert.ok(Array.isArray(keys) && keys.length === 1 && isNonEmpty(keys[0]))
    const matches = views.filter((view) => view.maintainer === keys[0])
    assert.equal(matches.length, 1, 'expected one view per admitted maintainer')
    const revId = matches[0].documents?.['doc:places']
    assert.ok(placeRevisions.has(revId), 'missing doc:places revision')
    return { key: keys[0], revId }
  })
  assert.notEqual(northLink.key, southLink.key)
  assert.notEqual(northLink.revId, southLink.revId)
}

test('north and south differ only by the admitted maintainer, regardless of view order', () => {
  assertProfileFixture(fixture)
  assertProfileFixture({ ...fixture, views: fixture.views.toReversed() })
})

test('a change to another admission field breaks the comparison', () => {
  const changed = structuredClone(fixture)
  changed.profiles.south.view_admission.mode = 'open'
  assert.throws(() => assertProfileFixture(changed), /profile drift/)
})

test('a view must point to a listed revision of doc:places', () => {
  const dangling = structuredClone(fixture)
  const [southKey] = dangling.profiles.south.view_admission.admitted_keys
  const targetRev = dangling.views.find((v) => v.maintainer === southKey)?.documents?.['doc:places']
  assert.ok(isNonEmpty(targetRev))
  dangling.revisions = dangling.revisions.filter((rev) => rev.revision_id !== targetRev)
  assert.throws(() => assertProfileFixture(dangling), /missing doc:places revision/)
})
