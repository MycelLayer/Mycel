import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from 'react'
import { english } from './messages'

const original = (text: string) => text
const translated = (text: string) => english.get(text) ?? text
const Locale = createContext({ en: false, toggle: () => {} })
const storageKey = 'mycel.reader.language'

export function useText() {
  return useContext(Locale).en ? translated : original
}

export function useBilingualText() {
  const { en } = useContext(Locale)
  return (zh: string, englishText: string) => en ? englishText : zh
}

// Only the generated prefix is UI. Keep the transcription preview verbatim.
export function passageTitle(title: string, t: typeof original) {
  if (t === original) return title
  return title.replace(/^第 (\d+) ([行段]) · /, (_, number, unit) => t(unit) + ' ' + number + ' · ')
}

export function Language({ children }: { children: ReactNode }) {
  const [en, setEnglish] = useState(() => {
    try { return localStorage.getItem(storageKey) === 'en' }
    catch { return false }
  })
  useLayoutEffect(() => {
    document.documentElement.lang = en ? 'en' : 'zh-Hant'
  }, [en])

  function toggle() {
    setEnglish(!en)
    try { localStorage.setItem(storageKey, en ? 'zh-Hant' : 'en') }
    catch { /* Offline readers may disable storage. */ }
  }
  return <Locale.Provider value={{ en, toggle }}>{children}</Locale.Provider>
}

export function LanguageSwitch() {
  const { en, toggle } = useContext(Locale)
  return <button type="button" className="language" onClick={toggle}
    lang={en ? 'zh-Hant' : 'en'} aria-label={en ? '切換至繁體中文' : 'Switch to English'}>
    {en ? '繁中' : 'English'}
  </button>
}
