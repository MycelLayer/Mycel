import { useLayoutEffect, useRef, type ComponentProps } from 'react'
import './controls.css'

type Choice = { value: string | number, label: string }
type PickerProps = {
  id?: string
  label?: string
  value: Choice['value']
  choices: Choice[]
  disabled?: boolean
  onPick: (value: string) => void
}

// The native control owns focus, keyboard handling and the platform menu.
// Its selected label is drawn separately so it can span more than one line.
export function Picker({ id, label, value, choices, disabled, onPick }: PickerProps) {
  const current = choices.find(item => item.value === value)
  return <div className="picker">
    <span aria-hidden="true">{current?.label.trimStart()}</span>
    <select id={id} aria-label={label} value={value} disabled={disabled}
      onChange={event => onPick(event.target.value)}>
      {choices.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
    </select>
  </div>
}

export function TextField(props: ComponentProps<'textarea'>) {
  const field = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = field.current!
    function fit() {
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + (el.offsetHeight - el.clientHeight) + 'px'
    }
    let width = 0
    const observer = new ResizeObserver(() => {
      if (width === el.clientWidth) return
      width = el.clientWidth
      fit()
    })
    observer.observe(el)
    el.addEventListener('input', fit)
    fit()
    return () => {
      observer.disconnect()
      el.removeEventListener('input', fit)
    }
  }, [props.value])

  return <textarea {...props} ref={field} rows={1} onKeyDown={event => {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing && !props.readOnly) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }}/>
}
