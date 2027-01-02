# Reader MVP release command

The Reader now provides a standalone, offline MVP release target. Build the
current checkout once, then distribute a single HTML file or a ZIP containing
the same file and its source/license information. This is a local packaging
command, not a GitHub Release or Pages deployment.

## Prerequisites

Use a full Git clone, Node 24 ([.nvmrc](../../.nvmrc)), Rust via rustup
([rust-toolchain.toml](../../rust-toolchain.toml)), the browser WASM target and
the wasm-bindgen CLI version pinned in [reader-export](../../apps/reader-export/Cargo.toml).
The first build needs access to package registries; the distributed Reader does
not.

From the repository root (PowerShell, cmd, or a POSIX agent terminal):

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.131 --locked
npm --prefix apps/reader ci --ignore-scripts
npm --prefix apps/reader exec -- playwright install chromium --only-shell
npm --prefix apps/reader run release
```

On an agent with an already installed compatible headless Chromium, skip the
Playwright browser download and set `CHROMIUM_PATH` to its executable. For
example, on a Linux agent:

```sh
CHROMIUM_PATH=/path/to/chromium npm --prefix apps/reader run release
```

On Windows PowerShell:

```powershell
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm --prefix apps/reader run release
```

The command uses Playwright's installed Chromium when `CHROMIUM_PATH` is not
set. It fails if the browser cannot run; it never marks an untested package
as verified. On an agent Linux distribution that requires browser libraries,
install the documented Playwright system prerequisites first.

## Output

By default the artifacts go to the ignored `apps/reader/release/` directory.
Choose a fresh directory if regenerating the same commit (relative paths are resolved from the invoking directory, not npm's package directory):

```sh
npm --prefix apps/reader run release -- --out-dir ./mycel-release
```

Output names include the source commit's short SHA:

- `Mycel-Reader-MVP-<sha>.html`: open directly in a modern browser.
- `Mycel-Reader-MVP-<sha>.zip`: identical HTML, README, license and build record.
- `Mycel-Reader-MVP-<sha>.manifest.json`: full source SHA, Reader version,
  dataset, tool versions, browser evidence and SHA-256 hashes of embedded
  resources and artifacts.
- `Mycel-Reader-MVP-<sha>.sha256`: SHA-256 digest lines for HTML, ZIP and manifest.

The release requires a clean checkout by default. Use `--allow-dirty` only for
local development previews; the manifest marks them dirty and filenames carry
a `-dirty` suffix. The listed commit then identifies the base checkout, not
the uncommitted code. Existing outputs are never silently overwritten.

To open the downloaded Reader on Windows, extract the ZIP (or download the
HTML directly), then double-click the HTML or open it in Edge/Chrome. No
server, account, installation or Internet is required for reading the included
collections, signed replay or comparisons. Clicking a source or attribution
link opens the external site explicitly.

## Build and verification boundary

The regular Vite Web build is unchanged. The release script requests a separate
offline Vite mode with one entry module, one stylesheet, an independent
comparison worker and the real Rust/WASM verifier. It packages the exact
generated v1 files. The offline resource adapter serves only embedded assets,
including Windows drive-letter file URLs, and uses a classic Blob worker with
the emitted IIFE worker bundle. There is no minified-JavaScript rewriting.

The release command checks the toolchain and source commit, exports the
original signed resources, type-checks and builds, opens the actual packaged
HTML in headless Chromium with networking disabled, checks direct and Windows
drive-letter resource lookups, verifies the latest protocol import and all three
chapter-one transcriptions, tests both comparison modes, language switching,
fresh pinned links and navigation, and verifies ZIP and output byte hashes
before writing the artifacts.

Run the regular Reader regression suite and Web smoke for changes to Reader
behavior. The offline release does not establish R3 or later milestone exit
criteria, historical authenticity beyond the signed imports, or native-client
availability. Consult the [MVP roadmap](READER-ROADMAP.en.md).
