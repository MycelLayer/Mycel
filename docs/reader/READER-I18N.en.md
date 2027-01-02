# Reader interface languages

The initial interface languages are English (`en`) and Taiwan Traditional Chinese (`zh-TW`). Adding a language should require only translated resources and a registry entry. The UI language never selects a translation of a document.

## Contract

- Register a BCP 47 tag, native name, direction and localized switch label. Keep the existing Traditional Chinese default and accept stored `zh-Hant` as `zh-TW`. Store the selected tag in `mycel.reader.language`. Keep switching usable when storage is unavailable.
- Use semantic IDs such as `reader.verify`. English defines the required keys. Resolve a missing translation in English. Validate both shipped catalogs for completeness in CI so fallback cannot conceal omissions. Bundle resources locally for offline use.
- Keep complete sentences together. Use named values and locale-aware number and plural formatting when needed. Do not assemble translations by changing word order in JSX. Error producers should return stable codes and data for rendering.
- Set the page language and direction from the active locale. Keep source text, source labels, identifiers, signed bytes, quotation offsets and pinned links independent of UI translations. Switching must preserve focus, position, selection and verification state.

## Shared resource format

Place each feature in `apps/reader/locales/<feature>.messages.json`. The [language switch catalog](../../apps/reader/locales/language.messages.json) is the first example. This directory travels with the static Reader build inputs. Native clients can package the same UTF-8 files without executing TypeScript.

Each file contains a top-level object keyed by locale tag. Each value is a flat dictionary of semantic ID to nonempty string. Keep keys unique and identical across shipped languages. The Web adapter imports the JSON and passes it to `useMessages`. Keep the inferred key types. Native adapters decode the same object and apply the same English fallback. Keep locale preferences and direction in platform adapters. The legacy TypeScript table is temporary.

## Migration during R3

| ID | Deliverable |
| --- | --- |
| I18N-01 | This contract, contributor rule and roadmap links |
| I18N-02 | Locale registry, React provider, fallback and compatibility adapters |
| I18N-03 | Migrate the legacy message table to stable keys |
| I18N-04 | Move inline comparison text into keyed resources |
| I18N-05 | Separate Reader errors from their display text |
| I18N-06 | Accessible language selection from the registry |
| I18N-07 | CI checks for catalog parity and invalid keys |
| I18N-08 | Test a synthetic third locale without shipping it |
| I18N-09 | Contributor guide for adding and testing a locale |

Land the contract before the provider. The remaining slices can start independently once the provider lands. Keep existing adapters until their last caller migrates. Retire them after a repository-wide caller check. This work runs alongside [R3](READER-ROADMAP.en.md) without changing its history exit test.

## Acceptance

Run the [Reader checks](../../apps/reader/README.md) in both languages. Check keyboard operation at narrow and desktop widths, reload with a legacy preference and verify missing-key fallback. In a test-only registry add an RTL locale with expanded labels and one missing key. Confirm direction and fallback without changing component logic or exposing it in production.

Use the current React context and typed catalogs for the first two locales. This keeps the static bundle small but leaves formatting and catalog checks to the project. Reassess i18next and react-i18next when plural forms or translation tooling justify their dependency and migration cost.
