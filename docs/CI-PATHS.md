# CI routing

[CI](../.github/workflows/ci.yml) and [CodeQL](../.github/workflows/codeql.yml) use the same [classifier](../scripts/ci_paths.py) after their existing event filters. The three required job names remain stable. Keep the separate Reader smoke, Pages lint and GitHub-managed Code Quality checks.

| Change after ignoring ordinary documentation | CI jobs | Custom CodeQL |
| --- | --- | --- |
| Only root or docs Markdown | Detector on PRs | Excluded by workflow filter |
| Pages alone or with ordinary docs | Detector on PRs | All languages |
| Python under scripts | Python and hotspots | Python |
| Rust under apps or crates | Rust with validation, ast-grep and hotspots | Rust |
| Reader JS/TS source | All | JavaScript/TypeScript |
| Workflow YAML | All when triggered | Actions |
| Anything else, including mixed languages | All | All languages |

Keep simulator Python in the full suite because it invokes Cargo. Quality checklists stay in full CI. A scheduled or manual CodeQL run scans all four languages. Compare the PR test merge with its first parent, or a push with its actual before SHA. Include deletions and both sides of renames. If shallow history lacks the base, run everything. Detector errors retain the full job set. GitHub-managed scans have independent triggers.

Run `python3 -m unittest scripts.tests.test_ci_paths` and `actionlint .github/workflows/{ci,codeql}.yml` before changing routes. Use an empty language output for all languages.
