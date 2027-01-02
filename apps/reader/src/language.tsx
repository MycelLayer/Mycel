import { english } from './messages'
import { useLanguage } from './i18n/context'
export { Language, useLanguage, useMessages } from './i18n/context'
export { LanguageSwitch } from './i18n/LanguageSwitch'

// Compatibility only. New UI uses useMessages with stable IDs.
const original = (text: string) => text
const translated = (text: string) => english.get(text) ?? text

export function useText() {
  return useLanguage().locale.tag === 'zh-TW' ? original : translated
}

export function useBilingualText() {
  const { locale } = useLanguage()
  return (zh: string, englishText: string) => locale.tag === 'zh-TW' ? zh : englishText
}

// Only the generated prefix is UI. Keep the transcription preview verbatim.
export function passageTitle(title: string, t: typeof original) {
  if (t === original) return title
  return title.replace(/^第 (\d+) ([行段]) · /, (_, number, unit) => t(unit) + ' ' + number + ' · ')
}
