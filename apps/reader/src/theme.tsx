import { useText } from './language'
import { useLayoutEffect, useState } from 'react'
import './theme.css'

const storageKey = 'mycel.reader.theme'
const choices = [
  { id: 'system', name: '跟隨系統', path: 'M3 4h18v13H3z M12 17v3 M8 20h8' },
  { id: 'light', name: '淺色', path: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.4 1.4 M17.6 17.6 19 19 M19 5l-1.4 1.4 M6.4 17.6 5 19' },
  { id: 'dark', name: '深色', path: 'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z' },
] as const

type Theme = typeof choices[number]['id']

function preference(): Theme {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage may be unavailable when opening a standalone HTML file.
  }
  return 'system'
}

export function ThemeSwitch() {
  const t = useText()
  const [theme, setTheme] = useState<Theme>(preference)
  useLayoutEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)')
    function apply() {
      document.documentElement.dataset.theme = theme === 'system'
        ? (system.matches ? 'dark' : 'light') : theme
    }
    apply()
    if (theme !== 'system') return
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [theme])

  function choose(value: Theme) {
    setTheme(value)
    try {
      if (value === 'system') localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, value)
    } catch {
      // Keep the current tab usable without persistence.
    }
  }

  return <div className="themes" role="group" aria-label={t('閱讀主題')}>
    {choices.map(({ id, name, path }) =>
      <button key={id} type="button" aria-pressed={theme === id} title={t(name)}
        aria-label={t(name)} onClick={() => choose(id)}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17">
          <path d={path}/>
        </svg>
        <span>{t(name)}</span>
      </button>)}
  </div>
}
