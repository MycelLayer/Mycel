import language from '../../locales/language.messages.json' with { type: 'json' }

export type Locale = {
  tag: string
  name: string
  direction: 'ltr' | 'rtl'
  switchLabel: string
}

function locale(tag: keyof typeof language, direction: Locale['direction']): Locale {
  const labels = language[tag]
  return { tag, direction, name: labels['language.name'], switchLabel: labels['language.switch'] }
}

export const locales: readonly Locale[] = [
  locale('zh-TW', 'ltr'),
  locale('en', 'ltr'),
]

export function resolveLocale(tag: string | null, available = locales): Locale {
  const canonical = tag === 'zh-Hant' ? 'zh-TW' : tag
  return available.find(item => item.tag === canonical) ?? available[0]
}

export const storageKey = 'mycel.reader.language'

export function readPreference(): Locale {
  try { return resolveLocale(localStorage.getItem(storageKey)) }
  catch { return resolveLocale(null) }
}

export function savePreference(locale: Locale) {
  try { localStorage.setItem(storageKey, locale.tag) }
  catch { /* Storage is optional for offline readers. */ }
}

type Messages = Readonly<Record<string, string>>
export type Catalog = { readonly en: Messages } & Readonly<Record<string, Messages>>

// Feature catalogs can grow independently. English defines the caller's key type.
export function translator<C extends Catalog>(catalog: C, tag: string) {
  return (id: keyof C['en'] & string): string => catalog[tag]?.[id] ?? catalog.en[id]
}
