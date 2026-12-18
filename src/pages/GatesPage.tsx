import { Check, FileText, LockKeyhole, Target } from 'lucide-react'
import type { BoardGate, Task } from '../types'
import { Progress, StatusBadge } from '../components/ui'
import { getGateJourney } from '../services/projectStatus'

export function GatesPage({ tasks, gates, doneDocuments }: { tasks: Task[]; gates: BoardGate[]; doneDocuments: string[] }) {
  const journey = getGateJourney(gates, tasks, doneDocuments)
  const nextGate = journey.find(step => !step.approved)?.gate.id
  return <div className="page-stack gate-roadmap">{!journey.length && <p className="card project-empty">Nenhuma etapa cadastrada.</p>}{journey.map(({ gate, approved, progress, evidenceReady }, index) => {
    const state = approved ? 'Aprovado' : progress > 0 ? 'Em desenvolvimento' : 'Não iniciado'
    return <article className={`gate-step ${gate.id === nextGate ? 'gate-current' : ''}`} aria-current={gate.id === nextGate ? 'step' : undefined} key={gate.id}>
      <div className="gate-rail"><span style={{ borderColor: gate.color }}>{gate.id}</span>{index < gates.length - 1 && <i />}</div>
      <div className="gate-panel"><header><div><span className="gate-sequence">DECISÃO {String(index + 1).padStart(2, '0')}</span><h2>{gate.name}</h2></div><StatusBadge status={state} /></header><blockquote>“{gate.description}”</blockquote><div className="gate-criteria"><div><Target size={17} /><span>Quem decide<strong>{gate.decisionOwner}</strong></span></div><div><FileText size={17} /><span>Evidência de saída<strong>{gate.evidence}</strong></span></div><div><LockKeyhole size={17} /><span>Data planejada<strong>{gate.plannedDate}</strong></span></div></div><footer><div><Progress value={progress} /><span>{progress}% das atividades</span></div><span className={evidenceReady ? 'ready' : ''}>{evidenceReady ? <Check size={15} /> : <FileText size={15} />}{evidenceReady ? 'Evidência pronta' : 'Evidência pendente'}</span></footer></div>
    </article>
  })}</div>
}
