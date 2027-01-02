// Pure path lookup shared by the release packager and its browser bootstrap.
// Interpret logical routes before URL resolution, since Windows file:// URLs
// prepend a drive letter to a site-absolute path.
export function resourceKey(input, baseURL, basePath) {
  const value = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (value.startsWith('#v1/')) return value.slice(1)
  if (value.startsWith(basePath)) return value.slice(basePath.length)
  let parsed
  try { parsed = new URL(value, baseURL) } catch { return null }
  if (parsed.hash.startsWith('#v1/')) return parsed.hash.slice(1)
  let path = parsed.pathname
  if (parsed.protocol === 'file:') path = path.replace(/^\/[A-Za-z]:\//, '/')
  if (path.startsWith(basePath)) return path.slice(basePath.length)
  return null
}

// This function runs before the compiled app. Its only inputs are the exact
// base64-encoded files emitted by the offline build and the resource lookup.
// It rejects unknown resource paths rather than accessing the network.
export function installOfflineRuntime(resourceKey) {
  const files = JSON.parse(document.getElementById('mycel-offline-files').textContent)
  const meta = JSON.parse(document.getElementById('mycel-offline-meta').textContent)
  const bytes = key => Uint8Array.from(atob(files[key]), c => c.charCodeAt(0))
  const lookup = input => resourceKey(input, location.href, meta.basePath)
  const contentType = key => key.endsWith('.wasm') ? 'application/wasm' : 'application/json; charset=utf-8'

  globalThis.fetch = async input => {
    const key = lookup(input)
    if (key && Object.hasOwn(files, key) && (key.startsWith('v1/') || key.endsWith('.wasm'))) {
      return new Response(bytes(key), { status: 200, headers: { 'Content-Type': contentType(key) } })
    }
    return new Response('Resource not included in this offline Reader', { status: 404 })
  }

  // Vite emits independent IIFE worker bundles for the offline target. A
  // classic Blob worker works with file:// opaque origins; a module Blob
  // worker may fail even though it uses the same bytes.
  const NativeWorker = globalThis.Worker
  const urls = new Map()
  globalThis.Worker = class extends NativeWorker {
    constructor(input, options) {
      const key = lookup(input)
      if (!meta.workers.includes(key)) throw new Error('Worker not included in this offline Reader')
      if (!urls.has(key)) urls.set(key, URL.createObjectURL(new Blob([bytes(key)], { type: 'text/javascript' })))
      super(urls.get(key), { ...options, type: 'classic' })
    }
  }
}

export function runtimeSource() {
  return ';(' + installOfflineRuntime.toString() + ')(' + resourceKey.toString() + ');'
}
