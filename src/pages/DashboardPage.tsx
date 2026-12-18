import { AlertTriangle, ArrowRight, ArrowUpRight, Check, CheckCircle2, CircleGauge, Clock3, FlaskConical, ShieldCheck } from 'lucide-react'
import { risks } from '../data'
import { taskClassifications, type BoardGate, type Navigate, type Task, type TaskClassification } from '../types'
import { Metric, Progress, SectionTitle, StatusBadge } from '../components/ui'
import { getGateJourney, getProjectDocuments } from '../services/projectStatus'

export function DashboardPage({ tasks, gates, documentsDone, hours, navigate, openBoardWithClassification }: { tasks: Task[]; gates: BoardGate[]; documentsDone: string[]; hours: number[]; navigate: Navigate; openBoardWithClassification: (classification: TaskClassification) => void }) {
  const completed = tasks.filter(task => task.status === 'Concluído').length
  const inProgress = tasks.filter(task => task.status === 'Em andamento').length
  const blocked = tasks.filter(task => task.status === 'Bloqueado').length
  const progress = tasks.length ? Math.round(tasks.reduce((sum, task) => sum + task.progress, 0) / tasks.length) : 0
  const used = hours.reduce((sum, value) => sum + value, 0)
  const critical = risks.filter(risk => risk[4] === 'Crítica').length
  const projectDocuments = getProjectDocuments(gates)
  const approvedDocuments = projectDocuments.filter(item => documentsDone.includes(item.name)).length
  const coverage = projectDocuments.length ? Math.round(approvedDocuments / projectDocuments.length * 100) : 0
  const journey = getGateJourney(gates, tasks, documentsDone)
  const nextGate = journey.find(step => !step.approved)?.gate

  return <div className="page-stack dashboard-page">
    <section className="project-overview card" aria-labelledby="project-title">
      <div className="project-brief">
        <div className="brief-main"><span className="brief-eyebrow"><FlaskConical size={15} /> Aky Alimentos</span><h2 id="project-title">Plataforma de<br className="brief-break" /> Maionese</h2></div>
        <div className="brief-decision">
          <span><ShieldCheck size={16} /> Próxima decisão</span>
          <strong>{nextGate ? `${nextGate.id} · ${nextGate.name}` : gates.length ? 'Todas as etapas concluídas' : 'Nenhuma etapa cadastrada'}</strong>
          {nextGate?.plannedDate && <small>{nextGate.plannedDate}</small>}
          <button onClick={() => navigate('gates')}>{nextGate ? 'Preparar Gate' : 'Ver Stage-Gates'} <ArrowRight size={16} /></button>
        </div>
      </div>
      <dl className="brief-grid"><div><dt>Líder do projeto</dt><dd>Patrick Tanaka</dd></div><div><dt>Investimento</dt><dd>R$ 69.900</dd></div><div><dt>Janela do projeto</dt><dd>07 set a 16 nov</dd></div></dl>
    </section>

    <section className="dashboard-section" aria-labelledby="metrics-title">
      <h2 id="metrics-title">Indicadores do projeto</h2>
      <div className="metric-grid">
        <Metric icon={CircleGauge} label="Avanço das atividades" value={`${progress}%`} note="Meta de aderência de 90%" />
        <Metric icon={CheckCircle2} label="Atividades concluídas" value={`${completed}/${tasks.length}`} note={`${inProgress} em execução`} tone="success" />
        <Metric icon={AlertTriangle} label="Exceções abertas" value={`${blocked + critical}`} note={`${critical} riscos críticos`} tone="danger" />
        <Metric icon={Clock3} label="Capacidade PMO" value={`${40 - used} h`} note={`${used} h utilizadas de 40 h`} tone="violet" />
      </div>
    </section>

    {nextGate?.id === 'G0' && <section className="attention-callout"><span className="attention-icon"><AlertTriangle size={20} /></span><div><h2>Prioridade do projeto</h2><p>Validar escopo, metas e governança antes da abertura do G0.</p></div><button className="text-button" onClick={() => navigate('board')}>Ver atividade <ArrowUpRight size={15} /></button></section>}

    <section className="card journey-card">
      <SectionTitle title="Jornada de Stage-Gates" action={<button className="text-button" onClick={() => navigate('gates')}>Ver etapas <ArrowUpRight size={15} /></button>} />
      {journey.length ? <ol className="gate-track">{journey.map(({ gate, progress, approved: done }) => {
        const current = gate.id === nextGate?.id
        return <li className={`gate-node${current ? ' current' : ''}${done ? ' done' : ''}`} key={gate.id} aria-current={current ? 'step' : undefined}>
          <div>{done ? <Check size={17} aria-label={gate.id} /> : gate.id}</div><span>{gate.name}</span><small>{done ? 'Concluído' : current ? `Próximo · ${progress}%` : `${progress}%`}</small>
        </li>
      })}</ol> : <p className="journey-empty">Nenhuma etapa cadastrada.</p>}
    </section>

    <section className="dashboard-lower" aria-label="Riscos e documentos">
      <article className="card exception-card"><SectionTitle title="O que exige decisão" action={<button className="text-button" onClick={() => navigate('risks')}>Ver registro <ArrowUpRight size={15} /></button>} /><div className="exception-list">{risks.slice(0, 3).map(risk => <div key={risk[0]}><span className="exception-rank"><AlertTriangle size={16} /></span><div><strong>{risk[3]}</strong><small>{risk[0]} · {risk[2]} · {risk[5]}</small></div><StatusBadge status={risk[4]} /></div>)}</div></article>
      <article className="card evidence-card"><SectionTitle title="Prontidão documental" /><div className="evidence-score"><div><strong>{coverage}%</strong><span>cobertura</span></div><div><Progress value={coverage} tone="violet" /><strong>{projectDocuments.length - approvedDocuments} pendências</strong><small>Sem evidência, o Gate não avança.</small></div></div><button className="button subtle full" onClick={() => navigate('documents')}>Revisar evidências <ArrowRight size={16} /></button></article>
    </section>

    <section className="card sym-filter-links" aria-labelledby="fronts-title"><SectionTitle title="Atividades por frente Sym" id="fronts-title" /><div className="front-links">{taskClassifications.map(classification => {
      const count = tasks.filter(task => task.classification === classification).length
      return <button key={classification} onClick={() => openBoardWithClassification(classification)}><span>{classification.replace(/™$/, '')}</span><b>{count}</b><ArrowUpRight size={15} /></button>
    })}</div></section>
  </div>
}
