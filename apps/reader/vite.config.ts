import { defineConfig } from 'vite'

// The ordinary Web build remains unchanged. The release tool requests the
// offline mode explicitly and packages one entry module plus emitted resources.
export default defineConfig(({ command, mode }) => ({
  base: '/Mycel/reader/',
  server: { host: '127.0.0.1' },
  ...(command === 'build' && mode === 'offline' ? {
    define: { 'import.meta.env.BASE_URL': JSON.stringify('#') },
    worker: { format: 'iife' as const },
    build: {
      assetsInlineLimit: (file: string) => !file.endsWith('.wasm'),
      cssCodeSplit: false,
      modulePreload: false,
      manifest: true,
      rolldownOptions: { output: { codeSplitting: false } },
    },
  } : {}),
}))
