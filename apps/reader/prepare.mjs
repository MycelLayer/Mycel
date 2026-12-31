import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

const run = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' })
const target = 'wasm32-unknown-unknown'
const version = execFileSync('wasm-bindgen', ['--version'], { encoding: 'utf8' }).trim()
if (version !== 'wasm-bindgen 0.2.131') throw new Error('Expected wasm-bindgen-cli 0.2.131')

const { target_directory } = JSON.parse(execFileSync('cargo',
  ['metadata', '--no-deps', '--format-version', '1', '--locked'], { encoding: 'utf8' }))
run('cargo', 'run', '--locked', '-p', 'reader-export', '--', resolve('public'))
run('cargo', 'build', '--locked', '-p', 'reader-export', '--lib', '--release', '--target', target)
run('wasm-bindgen', '--target', 'web', '--out-dir', 'src/wasm',
  resolve(target_directory, target, 'release/reader_export.wasm'))
