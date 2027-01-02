import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile, mkdtemp, mkdir, rm, lstat, copyFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { standaloneHTML, releaseZip, sha256 } from './offline-package.mjs'
import { verifyOffline } from './offline-smoke.mjs'

const reader = dirname(fileURLToPath(import.meta.url))
const repo = resolve(reader, '../..')
const run = (command, args, cwd = reader) => execFileSync(command, args, { cwd, stdio: 'inherit' })
const capture = (command, args, cwd = repo) => execFileSync(command, args, { cwd, encoding: 'utf8' }).trim()
let output = resolve(reader, 'release')
let allowDirty = false
for (let i = 2; i < process.argv.length; i++) {
  const arg = process.argv[i]
  if (arg === '--out-dir' && process.argv[i + 1] && !process.argv[i + 1].startsWith('--')) output = resolve(process.env.INIT_CWD || process.cwd(), process.argv[++i])
  else if (arg === '--allow-dirty') allowDirty = true
  else if (arg === '--help') {
    console.log('npm --prefix apps/reader run release -- [--out-dir PATH] [--allow-dirty]')
    process.exit(0)
  } else throw new Error('Unknown or incomplete release argument: ' + arg)
}
const source = capture('git', ['rev-parse', 'HEAD'])
const initialStatus = capture('git', ['status', '--porcelain', '--untracked-files=normal'])
const dirty = Boolean(initialStatus)
if (dirty && !allowDirty) throw new Error('Release requires a clean checkout; --allow-dirty is for local development previews only')
if (capture('git', ['rev-parse', '--is-shallow-repository']) !== 'false') throw new Error('Reader needs a full Git clone; run git fetch --unshallow')
const nodeMajor = (await readFile(join(repo, '.nvmrc'), 'utf8')).trim()
assert.equal(process.versions.node.split('.')[0], nodeMajor, 'Use the pinned Node major')
const pin = (await readFile(join(repo, 'rust-toolchain.toml'), 'utf8')).match(/^channel\s*=\s*"([^"]+)"/m)?.[1]
if (!pin) throw new Error('Missing Rust toolchain pin')
const rust = capture('rustc', ['--version'])
assert.equal(rust.split(' ')[1], pin, 'Use the pinned Rust toolchain')
const wasmBindgen = capture('wasm-bindgen', ['--version'])
const packageVersion = JSON.parse(await readFile(join(reader, 'package.json'), 'utf8')).version
const revision = source.slice(0, 7)
const stem = 'Mycel-Reader-MVP-' + revision + (dirty ? '-dirty' : '')
const staging = await mkdtemp(join(tmpdir(), 'Mycel Reader release '))
try {
  run(process.execPath, ['prepare.mjs'])
  run(process.execPath, [join(reader, 'node_modules/typescript/bin/tsc'), '--noEmit'])
  const dist = join(staging, 'dist')
  await build({ root: reader, mode: 'offline', build: { outDir: dist, emptyOutDir: true } })
  const payload = await standaloneHTML(dist, source)
  const htmlName = stem + '.html', zipName = stem + '.zip'
  const html = join(staging, htmlName)
  await writeFile(html, payload.html)
  const browserCheck = await verifyOffline(html)

  const manifest = {
    format: 1, readerVersion: packageVersion, sourceCommit: source, dirty,
    dataset: payload.dataset, tools: { node: process.version, rust, wasmBindgen },
    browserTest: browserCheck, embeddedSHA256: payload.resources,
    artifacts: { [htmlName]: sha256(payload.html) },
  }
  const readme = Buffer.from(
    'Mycel Reader MVP (offline build)\nSource: https://github.com/MycelLayer/Mycel/commit/' + source +
    '\nOpen the HTML in a modern browser. No installation, network or server is required for embedded reading, comparison or replay verification. Source links are external. This is an MVP snapshot, not a milestone sign-off.\n' +
    (dirty ? 'DEVELOPMENT PREVIEW: uncommitted source changes were present.\n' : '') +
    'Source notices and licenses remain in the Reader. See docs/reader/READER-RELEASE.en.md and the included LICENSE.\n'
  )
  const archiveManifest = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  const zip = releaseZip({
    [htmlName]: payload.html,
    'README.txt': readme,
    'BUILD.json': archiveManifest,
    LICENSE: await readFile(join(repo, 'LICENSE')),
  })
  manifest.artifacts[zipName] = sha256(zip)
  const manifestName = stem + '.manifest.json'
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n')
  const sums = Buffer.from(Object.entries({ ...manifest.artifacts, [manifestName]: sha256(manifestBytes) })
    .map(([name, digest]) => digest + '  ' + name).join('\n') + '\n')
  const artifacts = { [htmlName]: payload.html, [zipName]: zip, [manifestName]: manifestBytes, [stem + '.sha256']: sums }

  if (capture('git', ['rev-parse', 'HEAD']) !== source ||
      capture('git', ['status', '--porcelain', '--untracked-files=normal']) !== initialStatus) {
    throw new Error('Checkout changed during release; start again from a stable tree')
  }

  // Do not overwrite an existing release or leave partial public outputs.
  await mkdir(output, { recursive: true })
  for (const name of Object.keys(artifacts)) {
    try { await lstat(join(output, name)); throw new Error('Release output already exists: ' + join(output, name)) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const written = []
  try {
    for (const [name, bytes] of Object.entries(artifacts)) {
      const temp = join(staging, name)
      if (temp !== html) await writeFile(temp, bytes)
      const dest = join(output, name)
      await copyFile(temp, dest, constants.COPYFILE_EXCL)
      written.push(dest)
      assert.equal(sha256(await readFile(dest)), sha256(bytes))
    }
  } catch (error) {
    await Promise.all(written.map(file => rm(file, { force: true })))
    throw error
  }
  console.log('Offline Reader release ready:\n' + written.join('\n'))
} finally {
  await rm(staging, { recursive: true, force: true })
}
