import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'

export type SelectOption = { value: string; label: string; disabled?: boolean }

export function useDialogFocus(close: () => void, initialFocus: string) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = ref.current
    const target = dialog?.querySelector<HTMLElement>(initialFocus) ?? dialog
    target?.focus()
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }) }
  }, [initialFocus])

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
    if (event.key !== 'Tab') return
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, input, select, textarea, [href], [tabindex="0"]'))
      .filter(control => control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length)
    const first = controls[0]
    const last = controls.at(-1)
    if (!first || !last) return
    if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus() }
    if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus() }
  }

  return { ref, onKeyDown, tabIndex: -1 }
}

export function Select({ value, options, onChange, placeholder = 'Selecione', ariaLabel }: { value: string; options: SelectOption[]; onChange: (value: string) => void; placeholder?: string; ariaLabel?: string }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const selectedIndex = options.findIndex(option => option.value === value)
  const enabled = options.flatMap((option, index) => option.disabled ? [] : [index])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  useEffect(() => {
    if (open && active >= 0) document.getElementById(id + '-' + active)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, id])

  const activate = (direction = 1) => {
    setActive(enabled.includes(selectedIndex) ? selectedIndex : (direction === 1 ? enabled[0] : enabled.at(-1)) ?? -1)
    setOpen(true)
  }

  const choose = (index: number) => {
    const option = options[index]
    if (option && !option.disabled) onChange(option.value)
    setOpen(false)
  }

  const keyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    switch (event.key) {
      case 'Escape':
        if (open) { event.stopPropagation(); setOpen(false) }
        break
      case 'Tab': setOpen(false); break
      case 'Enter':
      case ' ':
        event.preventDefault()
        if (open) choose(active)
        else activate()
        break
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault()
        const direction = event.key === 'ArrowDown' ? 1 : -1
        if (!open) { activate(direction); break }
        if (enabled.length) setActive(enabled[(enabled.indexOf(active) + direction + enabled.length) % enabled.length])
        break
      }
      case 'Home':
      case 'End':
        if (open) { event.preventDefault(); setActive((event.key === 'Home' ? enabled[0] : enabled.at(-1)) ?? -1) }
        break
    }
  }

  return <div className={open ? 'custom-select is-open' : 'custom-select'} ref={root}>
    <button type="button" role="combobox" className="custom-select-trigger" aria-label={ariaLabel} aria-expanded={open} aria-controls={open ? id : undefined} aria-activedescendant={open && active >= 0 ? id + '-' + active : undefined} onClick={() => open ? setOpen(false) : activate()} onKeyDown={keyDown}>
      <span className={selectedIndex < 0 ? 'placeholder' : undefined}>{options[selectedIndex]?.label ?? placeholder}</span><ChevronDown size={15} />
    </button>
    {open && <div className="custom-select-menu" role="listbox" id={id} aria-label={ariaLabel}>{options.map((option, index) => <div key={option.value} id={id + '-' + index} role="option" aria-selected={option.value === value} aria-disabled={option.disabled} className={index === active ? 'is-active' : undefined} onMouseDown={event => event.preventDefault()} onMouseEnter={() => { if (!option.disabled) setActive(index) }} onClick={() => { if (!option.disabled) choose(index) }}>
      <span>{option.label}</span>{option.value === value && <Check size={14} />}
    </div>)}</div>}
  </div>
}

export function StatusBadge({ status }: { status: string }) {
  const slug = status.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')
  return <span className={`status status-${slug}`}><i />{status}</span>
}

export function Progress({ value, tone = 'default' }: { value: number; tone?: string }) {
  const safeValue = Math.min(100, Math.max(0, value))
  return <div className={`progress progress-${tone}`} role="progressbar" aria-label="Progresso" aria-valuenow={Math.round(safeValue)}><span style={{ width: `${safeValue}%` }} /></div>
}

export function Metric({ icon: Icon, label, value, note, tone = 'info' }: { icon: LucideIcon; label: string; value: string; note: string; tone?: string }) {
  return <article className={`metric metric-${tone}`}>
    <span className="metric-icon"><Icon size={19} /></span>
    <div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
  </article>
}

export function SectionTitle({ title, action, id }: { title: string; action?: React.ReactNode; id?: string }) {
  return <div className="section-title"><div><h2 id={id}>{title}</h2></div>{action}</div>
}
