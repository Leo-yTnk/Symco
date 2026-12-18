import { AlertTriangle, GitPullRequestArrow, Scale } from 'lucide-react'
import { useState } from 'react'
import { risks } from '../data'
import { StatusBadge } from '../components/ui'

const filters = ['Todos', 'Risco', 'Decisão', 'Mudança'] as const

export function RisksPage() {
  const [tab, setTab] = useState<(typeof filters)[number]>('Todos')
  const filtered = risks.filter(risk => tab === 'Todos' || risk[1] === tab)
  const critical = risks.filter(risk => risk[4] === 'Crítica').length
  const decisions = risks.filter(risk => risk[1] === 'Decisão').length
  const changes = risks.filter(risk => risk[1] === 'Mudança').length

  return <div className="page-stack risks-page">
    <section className="risk-overview" aria-label="Resumo de riscos">
      <article className="risk-matrix" role="img" aria-label={`Matriz de impacto e probabilidade com ${critical} riscos críticos`}>
        <div className="matrix-label">IMPACTO</div><div className="matrix-grid"><span /><span /><span className="warm" /><span /><span className="warm" /><span className="hot"><b>{critical}</b></span><span /><span /><span /></div><small>PROBABILIDADE →</small>
      </article>
      <article className="risk-summary"><strong>{critical} itens exigem tratamento</strong><p>Os riscos regulatório e fabril podem impedir o avanço para aprovação do cliente.</p><div><span><AlertTriangle size={16} /> {critical} críticos</span><span><Scale size={16} /> {decisions} {decisions === 1 ? 'decisão' : 'decisões'}</span><span><GitPullRequestArrow size={16} /> {changes} {changes === 1 ? 'mudança' : 'mudanças'}</span></div></article>
    </section>
    <section className="card registry" aria-label="Registro de riscos e decisões">
      <div className="registry-head"><div className="tabs" role="group" aria-label="Filtrar registro">{filters.map(item => <button key={item} className={tab === item ? 'active' : ''} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}</div><small role="status">{filtered.length} {filtered.length === 1 ? 'item' : 'itens'} no registro</small></div>
      <div className="risk-list">{filtered.map(([id, type, gate, title, priority, owner, impact, response]) => <article key={id}>
        <span className="risk-code">{id}<small>{type}</small></span>
        <div className="risk-content"><span className="gate-pill">{gate}</span><h3>{title}</h3><small>Impacto · {impact}</small></div>
        <StatusBadge status={priority} />
        <div className="risk-owner"><small>Responsável</small><strong>{owner}</strong></div>
        <div className="risk-action"><small>Resposta planejada</small><span>{response}</span></div>
      </article>)}</div>
    </section>
  </div>
}
