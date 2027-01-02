import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resourceKey } from './offline-runtime.mjs'
import { releaseZip, sha256, standaloneHTML } from './offline-package.mjs'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { unzipSync } from 'fflate'

test('offline resource keys preserve the virtual namespace on Windows and POSIX', () => {
  const base = '/Mycel/reader/', path = 'v1/manifest.json'
  for (const file of ['file:///C:/Users/Agent/My%20Reader.html', 'file:///D:/Reader.html', 'file:///tmp/Reader.html']) {
    assert.equal(resourceKey(base + path, file, base), path)
    assert.equal(resourceKey(new URL(base + path, file), file, base), path)
    assert.equal(resourceKey('#' + path, file, base), path)
    assert.equal(resourceKey(new URL('#' + path, file), file, base), path)
  }
  assert.equal(resourceKey('file:///C:/Mycel/reader/assets/test.wasm', 'file:///C:/Reader.html', base), 'assets/test.wasm')
  assert.equal(resourceKey('file:///D:/Elsewhere/manifest.json', 'file:///C:/Reader.html', base), null)
  assert.equal(resourceKey('https://example.invalid/manifest.json', 'file:///C:/Reader.html', base), null)
  assert.equal(resourceKey('#/read/sample', 'file:///C:/Reader.html', base), null)
})

test('release archive preserves Unicode, binary source bytes and checksums', () => {
  const entries = { 'Reader.html': Buffer.from('𠮷野。\r\n'), 'binary.wasm': Buffer.from([0, 97, 115, 109, 255]) }
  const archive = releaseZip(entries)
  const unpacked = unzipSync(archive)
  for (const [name, data] of Object.entries(entries)) assert.equal(sha256(unpacked[name]), sha256(data))
  assert.deepEqual(releaseZip(entries), archive)
})


test('standalone package uses emitted manifest paths, embeds exact bytes, and rejects split or missing assets', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'Reader offline fixture '))
  const files = {
    'assets/main-A.js': Buffer.from('console.log("app unchanged")'),
    'assets/style-B.css': Buffer.from('body{color:black}'),
    'assets/worker-C.js': Buffer.from('self.onmessage=()=>{}'),
    'assets/core-D.wasm': Buffer.from([0, 97, 115, 109]),
    'v1/manifest.json': Buffer.from('{"dataset":"fixture","text":"𠮷野。"}\n'),
  }
  const manifest = {
    'index.html': { file: 'assets/main-A.js', isEntry: true },
    'style.css': { file: 'assets/style-B.css' },
    'worker': { file: 'assets/worker-C.js', isWorkerEntry: true },
    'wasm': { file: 'assets/core-D.wasm' },
  }
  const write = async (name, data) => {
    const path = join(dist, name)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, data)
  }
  try {
    for (const [name, bytes] of Object.entries(files)) await write(name, bytes)
    await write('.vite/manifest.json', JSON.stringify(manifest))
    const packed = await standaloneHTML(dist, 'example')
    assert.equal(packed.dataset, 'fixture')
    assert.ok(packed.html.toString().includes(files['assets/main-A.js'].toString()))
    const embedded = JSON.parse(packed.html.toString().match(/id="mycel-offline-files">([^<]+)<\/script>/)[1])
    for (const name of ['v1/manifest.json', 'assets/worker-C.js', 'assets/core-D.wasm']) {
      assert.deepEqual(Buffer.from(embedded[name], 'base64'), files[name])
      assert.equal(packed.resources[name], sha256(files[name]))
    }
    await write('.vite/manifest.json', JSON.stringify({ ...manifest, 'index.html': { ...manifest['index.html'], dynamicImports: ['split.js'] } }))
    await assert.rejects(standaloneHTML(dist, 'example'), /split modules/)
    await write('.vite/manifest.json', JSON.stringify(manifest))
    await write('assets/unexpected.png', Buffer.from('x'))
    await assert.rejects(standaloneHTML(dist, 'example'), /Unpackaged offline build assets/)
  } finally {
    await rm(dist, { recursive: true, force: true })
  }
})
