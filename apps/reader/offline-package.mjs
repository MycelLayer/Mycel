import { readFile, readdir, lstat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { zipSync, unzipSync } from 'fflate'
import { runtimeSource } from './offline-runtime.mjs'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const utf8 = new TextDecoder('utf-8', { fatal: true })
const escapeHtmlJSON = value => JSON.stringify(value).replaceAll('<', '\\u003c')
const BASE_PATH = '/Mycel/reader/'

async function filesUnder(root, dir = root) {
  const output = {}
  for (const name of (await readdir(dir)).sort()) {
    const path = join(dir, name)
    const info = await lstat(path)
    if (info.isSymbolicLink()) throw new Error('Unexpected symlink in offline build: ' + path)
    if (info.isDirectory()) Object.assign(output, await filesUnder(root, path))
    else if (info.isFile()) output[relative(root, path).split(sep).join('/')] = await readFile(path)
    else throw new Error('Unexpected file kind: ' + path)
  }
  return output
}

// Read emitted filenames from Vite's manifest, not from hashed filenames or
// minified code. Expect a single entry, one CSS asset and no split modules.
export async function standaloneHTML(dist, source) {
  const all = await filesUnder(dist)
  const manifest = JSON.parse(utf8.decode(all['.vite/manifest.json']))
  const entries = Object.values(manifest).filter(row => row.isEntry)
  if (entries.length !== 1) throw new Error('Offline build must have exactly one entry')
  const entry = entries[0]
  if (entry.imports?.length || entry.dynamicImports?.length) throw new Error('Offline entry must not contain split modules')
  // cssCodeSplit=false writes a standalone stylesheet manifest record.
  const styles = [...new Set([...(entry.css ?? []), ...Object.values(manifest).filter(row => row.file.endsWith('.css')).map(row => row.file)])]
  if (styles.length !== 1) throw new Error('Offline entry must produce one stylesheet')
  const script = utf8.decode(all[entry.file])
  const css = utf8.decode(all[styles[0]])
  if (/<\/script/i.test(script) || /<\/style/i.test(css)) throw new Error('Unsafe closing tag in offline inline asset')
  const workers = Object.values(manifest).filter(row => row.isWorkerEntry).map(row => row.file)
  const wasm = Object.values(manifest).filter(row => row.file.endsWith('.wasm')).map(row => row.file)
  if (workers.length !== 1 || wasm.length !== 1) throw new Error('Expected one independent comparison worker and one WASM asset')
  const expectedAssets = new Set([entry.file, ...styles, ...workers, ...wasm])
  const unexpected = Object.keys(all).filter(name => name.startsWith('assets/') && !expectedAssets.has(name))
  if (unexpected.length) throw new Error('Unpackaged offline build assets: ' + unexpected.join(', '))
  const resources = Object.fromEntries(Object.entries(all).filter(([name]) =>
    name.startsWith('v1/') || workers.includes(name) || wasm.includes(name)))
  if (!resources['v1/manifest.json']) throw new Error('Reader dataset missing')
  const dataset = JSON.parse(utf8.decode(resources['v1/manifest.json'])).dataset
  const embedded = Object.fromEntries(Object.entries(resources).map(([name, data]) => [name, data.toString('base64')]))
  const meta = { source, dataset, basePath: BASE_PATH, workers }
  const html = '<!doctype html>\n<html lang="zh-TW"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark">' +
    '<title>Mycel Reader MVP</title><style>' + css + '</style></head><body><div id="root"></div>' +
    '<script type="application/json" id="mycel-offline-meta">' + escapeHtmlJSON(meta) + '</script>' +
    '<script type="application/json" id="mycel-offline-files">' + escapeHtmlJSON(embedded) + '</script>' +
    '<script>' + runtimeSource() + '</script><script type="module">' + script + '</script></body></html>\n'
  return { html: Buffer.from(html), dataset, resources: Object.fromEntries(Object.entries(resources).map(([name, data]) => [name, sha256(data)])) }
}

export function releaseZip(entries) {
  // Stable ZIP timestamps, including on Windows. Verify that decompression
  // reproduces every byte before allowing a release to be written.
  const archive = zipSync(Object.fromEntries(Object.entries(entries).map(([name, data]) =>
    [name, [data, { mtime: new Date(2000, 0, 1), level: 9 }]])))
  const unpacked = unzipSync(archive)
  if (Object.keys(unpacked).length !== Object.keys(entries).length ||
      Object.entries(entries).some(([name, data]) => !unpacked[name] || !Buffer.from(unpacked[name]).equals(Buffer.from(data)))) {
    throw new Error('ZIP round-trip verification failed')
  }
  return Buffer.from(archive)
}
