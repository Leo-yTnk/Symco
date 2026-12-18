import { useRef, useState } from 'react'
import { ArrowRight, Menu, Search, Settings, X } from 'lucide-react'
import { navigation } from '../../config/navigation'
import type { Navigate } from '../../types'

const sections = [...navigation, ['settings', 'Configurações', Settings] as const]
const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

export function Topbar({ openMenu, menuOpen, isOverlay, navigate }: { openMenu: () => void; menuOpen: boolean; isOverlay: boolean; navigate: Navigate }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const results = sections.filter(([, label]) => normalize(label).includes(normalize(query)))

  return <header className="topbar">
    <div className="topbar-content">
      <button className="menu-button" onClick={openMenu} aria-label={isOverlay ? 'Abrir menu' : menuOpen ? 'Recolher barra lateral' : 'Expandir barra lateral'} aria-expanded={menuOpen} aria-controls="app-sidebar"><Menu size={20} /></button>
      <div className="project-context"><span className="project-code">PRJ-127</span><strong>Aky Alimentos</strong></div>
      <button type="button" className="section-search-trigger" aria-label="Buscar seção" aria-haspopup="dialog" onClick={() => { dialog.current?.showModal(); input.current?.focus() }}><Search size={17} /><span>Buscar seção</span></button>
    </div>
    <dialog ref={dialog} className="section-search" aria-labelledby="section-search-title" onClose={() => setQuery('')}>
      <div className="section-search-head"><h2 id="section-search-title">Buscar seção</h2><button className="icon-button" aria-label="Fechar busca" onClick={() => dialog.current?.close()}><X size={20} /></button></div>
      <div className="section-search-field"><Search size={17} /><input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Nome da seção" placeholder="Ex.: Documentos" /><button type="button" className="icon-button" aria-label="Limpar busca" hidden={!query} onClick={() => { setQuery(''); input.current?.focus() }}><X size={16} /></button></div>
      {results.length ? <ul className="section-search-results">{results.map(([id, label, Icon]) => <li key={id}><button onClick={() => { dialog.current?.close(); navigate(id) }}><Icon size={17} /><span>{label}</span><ArrowRight size={16} /></button></li>)}</ul> : <p className="section-search-empty" role="status">Nenhuma seção encontrada.</p>}
    </dialog>
  </header>
}
