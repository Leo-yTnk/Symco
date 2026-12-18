import { useEffect, useRef } from 'react'
import { Check, Settings, X } from 'lucide-react'
import { navigation } from '../../config/navigation'
import type { Navigate, View } from '../../types'

const navigationGroups = [
  { label: 'Projeto', items: navigation.slice(0, 1) },
  { label: 'Planejamento e execução', items: navigation.slice(1, 4) },
  { label: 'Controle', items: navigation.slice(4) },
]

export function AppSidebar({ view, open, overlay, navigate, close }: { view: View; open: boolean; overlay: boolean; navigate: Navigate; close: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)
  const modalOpen = overlay && open

  useEffect(() => {
    if (modalOpen) closeButton.current?.focus()
  }, [modalOpen])

  return <>
    <aside id="app-sidebar" className={`sidebar ${open ? 'is-open' : 'is-compact'}`} hidden={overlay && !open}
      role={modalOpen ? 'dialog' : undefined} aria-modal={modalOpen || undefined} aria-label="Menu do SymOS"
      onKeyDown={event => {
        if (!modalOpen) return
        if (event.key === 'Escape') { event.preventDefault(); close() }
        if (event.key !== 'Tab') return
        const buttons = event.currentTarget.querySelectorAll('button')
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus() }
        if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus() }
      }}>
      <div className="brand"><span className="brand-mark" aria-hidden="true">sy</span><span className="brand-name">SymOS<span>Symco Food Tech</span></span></div>
      {modalOpen && <button ref={closeButton} className="mobile-close" onClick={close} aria-label="Fechar menu"><X size={21} /></button>}
      <div className="project-switcher"><span>Projeto ativo</span><strong>Aky Alimentos</strong><small>Plataforma de Maionese</small></div>
      <nav aria-label="Navegação principal">
        {navigationGroups.map(group => <div className="nav-group" role="group" aria-label={group.label} key={group.label}>
          <div className="nav-group-label" aria-hidden="true">{group.label}</div>
          <div className="nav-island">{group.items.map(([id, label, Icon]) => <button key={id} onClick={() => navigate(id)} aria-label={label} title={open ? undefined : label} aria-current={view === id ? 'page' : undefined}>
            <Icon size={17} /><span>{label}</span>{view === id && <Check size={15} className="nav-current-icon" />}
          </button>)}</div>
        </div>)}
      </nav>
      <div className="sidebar-foot"><div className="avatar" aria-hidden="true">PT</div><span><strong>Patrick Tanaka</strong><small>Project Lead</small></span><button className="sidebar-settings" aria-current={view === 'settings' ? 'page' : undefined} onClick={() => navigate('settings')} aria-label="Configurações" title="Configurações"><Settings size={19} /></button></div>
    </aside>
    {modalOpen && <div className="nav-scrim" onClick={close} aria-hidden="true" />}
  </>
}
