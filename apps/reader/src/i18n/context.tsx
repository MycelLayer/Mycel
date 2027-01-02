import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { readPreference, resolveLocale, savePreference, translator, type Catalog, type Locale } from './registry'

const LanguageContext = createContext({
  locale: resolveLocale(null),
  select: (_locale: Locale) => {},
})

export function useLanguage() {
  return useContext(LanguageContext)
}

export function useMessages<C extends Catalog>(catalog: C) {
  const { locale } = useLanguage()
  return useMemo(() => translator(catalog, locale.tag), [catalog, locale.tag])
}

export function Language({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState(readPreference)
  useLayoutEffect(() => {
    document.documentElement.lang = locale.tag
    document.documentElement.dir = locale.direction
  }, [locale])

  function select(next: Locale) {
    setLocale(next)
    savePreference(next)
  }
  return <LanguageContext.Provider value={{ locale, select }}>{children}</LanguageContext.Provider>
}
