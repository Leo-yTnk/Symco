import { Activity, CircleGauge, Clock3 } from 'lucide-react'
import { weeks } from '../data'
import { Metric } from '../components/ui'

const numberLabel = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const formatHours = (value: number) => `${numberLabel.format(value)} h`

export function HoursPage({ actual, setActual }: { actual: number[]; setActual: (actual: number[]) => void }) {
  const planned = weeks.reduce((total, [, , hours]) => total + hours, 0)
  const used = actual.reduce((total, hours) => total + hours, 0)
  const balance = planned - used
  const maximum = Math.max(4, ...weeks.map((week, index) => Math.max(week[2], actual[index] ?? 0)))

  return <div className="page-stack hours-page">
    <section className="metric-grid metric-grid-three" aria-label="Indicadores de horas">
      <Metric icon={Clock3} label="Horas contratadas" value={formatHours(planned)} note="Limite da proposta" />
      <Metric icon={Activity} label="Horas realizadas" value={formatHours(used)} note={`${Math.round(used / planned * 100)}% consumido`} tone="success" />
      <Metric icon={CircleGauge} label="Saldo projetado" value={formatHours(balance)} note={balance >= 0 ? 'Operação dentro do plano' : 'Consumo acima do plano'} tone={balance >= 0 ? 'violet' : 'danger'} />
    </section>
    <section className="card hours-workspace">
      <header><h2>Horas planejadas e realizadas</h2><div className="chart-legend"><span><i />Planejado</span><span><i />Realizado</span></div></header>
      <div className="hours-chart" role="region" aria-label="Gráfico de horas por semana" tabIndex={0}>{weeks.map(([week, date, budget], index) => {
        const usedInWeek = actual[index] ?? 0
        return <div className="week-bar" key={week} role="img" aria-label={`${week}, ${formatHours(budget)} planejadas, ${formatHours(usedInWeek)} realizadas`}>
          <div className="bar-values"><small>{numberLabel.format(usedInWeek)}</small><div><i style={{ height: `${budget / maximum * 100}%` }} /><b style={{ height: `${usedInWeek / maximum * 100}%` }} /></div></div>
          <span>{week}<small>{date}</small></span>
        </div>
      })}</div>
      <div className="hours-entry"><h3>Lançamento semanal</h3><div>{weeks.map(([week, date, budget], index) => <label key={week}>
        <span>{week}<small>{date}</small></span>
        <input aria-label={`Horas realizadas ${week}`} type="number" min="0" max="12" step="0.5" value={actual[index] ?? 0} onChange={event => {
          const value = Math.max(0, Math.min(12, Number(event.target.value)))
          setActual(weeks.map((_, weekIndex) => weekIndex === index ? value : actual[weekIndex] ?? 0))
        }} />
        <small>/{formatHours(budget)}</small>
      </label>)}</div></div>
    </section>
  </div>
}
