import { useLanguage } from './context'
import { locales } from './registry'

export function LanguageSwitch() {
  const { locale, select } = useLanguage()
  const next = locales[(locales.indexOf(locale) + 1) % locales.length]
  return <button type="button" className="language" onClick={() => select(next)}
    lang={next.tag} aria-label={next.switchLabel}>
    {next.name}
  </button>
}
