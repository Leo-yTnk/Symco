import { CalendarCheck, CircleDot, GitBranch } from 'lucide-react'
import type { BoardGate, Sprint, Task } from '../types'
import { getGateJourney } from '../services/projectStatus'

const weekMs = 7 * 24 * 60 * 60 * 1000
const projectStart = Date.UTC(2026, 8, 7)
const dateLabel = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
const toTime = (value: string) => {
  const [day, month, year] = value.split('/').map(Number)
  return Date.UTC(year, month - 1, day)
}

export function SchedulePage({ tasks, gates, sprints, doneDocuments }: { tasks: Task[]; gates: BoardGate[]; sprints: Sprint[]; doneDocuments: string[] }) {
  const firstSprint = [...sprints].sort((a, b) => toTime(a.start) - toTime(b.start))[0]
  const lastSprint = [...sprints].sort((a, b) => toTime(b.end) - toTime(a.end))[0]
  const nextGate = getGateJourney(gates, tasks, doneDocuments).find(step => !step.approved)?.gate
  const scheduledTasks = tasks.map(task => ({ task, start: toTime(task.start), due: toTime(task.due) })).filter(({ start, due }) => Number.isFinite(start) && Number.isFinite(due))
  const weekIndex = (time: number) => Math.floor((time - projectStart) / weekMs)
  const firstWeek = scheduledTasks.reduce((first, { start }) => Math.min(first, weekIndex(start)), 0)
  const lastWeek = scheduledTasks.reduce((last, { due }) => Math.max(last, weekIndex(due)), 13)
  const weeksPerColumn = Math.ceil((lastWeek - firstWeek + 1) / 52)
  const columnAt = (time: number) => Math.floor((weekIndex(time) - firstWeek) / weeksPerColumn)
  const intervals = Array.from({ length: Math.floor((lastWeek - firstWeek) / weeksPerColumn) + 1 }, (_, index) => dateLabel.format(projectStart + (firstWeek + index * weeksPerColumn) * weekMs))
  const columnLayout = `var(--gantt-label-width) repeat(${intervals.length}, 74px)`

  return <div className="page-stack schedule-page">
    <section className="milestone-strip">
      <div><CalendarCheck size={18} /><span>Janela das sprints<strong>{firstSprint && lastSprint ? `${firstSprint.start} a ${lastSprint.end}` : 'Nenhuma sprint cadastrada'}</strong></span></div>
      <div><CircleDot size={18} /><span>Próximo marco<strong>{nextGate ? `${nextGate.id} · ${nextGate.name}, ${nextGate.plannedDate}` : 'Nenhum marco pendente'}</strong></span></div>
      <div><GitBranch size={18} /><span>Escopo do cronograma<strong>{sprints.length} sprints · {gates.length} gates · {tasks.length} tarefas</strong></span></div>
    </section>
    <section className="card gantt-card">
      <div className="gantt-legend"><h2>Plano de execução</h2><span><i /> Planejado</span><span><i className="done-dot" /> Concluído</span></div>
      {scheduledTasks.length ? <div className="gantt-scroll" role="region" aria-label={weeksPerColumn === 1 ? 'Cronograma semanal' : `Cronograma em intervalos de ${weeksPerColumn} semanas`} tabIndex={0}>
        <div className="gantt" style={{ gridTemplateColumns: columnLayout }}>
          <div className="gantt-head sticky">Atividade e responsável</div>
          {intervals.map((date, index) => <div className="gantt-head" key={index}>{date}</div>)}
          {scheduledTasks.map(({ task, start, due }) => {
            const column = columnAt(start) + 2
            const span = Math.max(1, columnAt(due) - columnAt(start) + 1)
            return <div className="gantt-row" key={task.id}>
              <div className="gantt-task sticky"><span>{task.gate}</span><div><strong>{task.title}</strong><small>{task.id} · {task.owner}</small><small>{task.start} a {task.due}</small></div></div>
              <div className="gantt-cells" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${intervals.length}, 74px)` }}>{intervals.map((_, index) => <i key={index} />)}</div>
              <div className={`gantt-bar ${task.status === 'Concluído' ? 'complete' : ''}`} role="progressbar" aria-label={`Progresso de ${task.title}`} aria-valuenow={task.progress} style={{ gridColumn: `${column} / span ${span}` }}><span style={{ width: `${task.progress}%` }} /></div>
            </div>
          })}
        </div>
      </div> : <p className="project-empty">Nenhuma atividade com datas no cronograma.</p>}
    </section>
  </div>
}
