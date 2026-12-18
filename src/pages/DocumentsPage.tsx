import { FileCheck2, FileText, ShieldCheck } from 'lucide-react'
import type { BoardGate } from '../types'
import { Progress, StatusBadge } from '../components/ui'
import { getProjectDocuments } from '../services/projectStatus'

export function DocumentsPage({ gates, done, setDone }: { gates: BoardGate[]; done: string[]; setDone: (documents: string[]) => void }) {
  const projectDocuments = getProjectDocuments(gates)
  const approvedCount = projectDocuments.filter(item => done.includes(item.name)).length
  const coverage = projectDocuments.length ? Math.round(approvedCount / projectDocuments.length * 100) : 0
  const toggle = (name: string) => setDone(done.includes(name) ? done.filter(document => document !== name) : [...done, name])

  return <div className="page-stack documents-page">
    <section className="document-overview" aria-label="Resumo de evidências">
      <div><strong>{coverage}%</strong><Progress value={coverage} tone="violet" /><small aria-live="polite">{approvedCount} de {projectDocuments.length} evidências aprovadas</small></div>
      <div><ShieldCheck size={24} /><span><strong>Regra de liberação</strong>Um Gate avança quando sua evidência obrigatória estiver disponível e aprovada.</span></div>
    </section>
    <div className="document-groups">{gates.map(gate => {
      const items = projectDocuments.filter(document => document.gate === gate.id)
      if (!items.length) return null
      return <section key={gate.id}>
        <header><span>{gate.id}</span><div><h2>{gate.name}</h2><small>{gate.description}</small></div><strong>{items.filter(item => done.includes(item.name)).length}/{items.length}</strong></header>
        <div>{items.map(document => {
          const ready = done.includes(document.name)
          const action = ready ? 'Reverter aprovação' : 'Simular envio'
          return <article className={ready ? 'document-ready' : ''} key={document.name}>
            <span className="file-icon">{ready ? <FileCheck2 size={20} /> : <FileText size={20} />}</span>
            <div><h3>{document.name}</h3><small>Responsável · {document.owner}</small></div>
            <StatusBadge status={ready ? 'Aprovado' : 'Aguardando informação'} />
            <button className={`button ${ready ? 'subtle' : 'primary'}`} aria-label={`${action} de ${document.name}`} onClick={() => toggle(document.name)}>{action}</button>
          </article>
        })}</div>
      </section>
    })}</div>
    {!projectDocuments.length && <p className="card project-empty">Nenhuma evidência cadastrada para as etapas atuais.</p>}
  </div>
}
