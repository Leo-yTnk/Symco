import { ArrowRight } from 'lucide-react'
import { pageMeta } from '../../config/navigation'
import type { View } from '../../types'

export function PageHeader({ view, onAction }: { view: View; onAction?: () => void }) {
  const meta = pageMeta[view]
  return <div className="page-head">
    <div><h1 id="page-title" tabIndex={-1}>{meta.title}</h1><p>{meta.description}</p></div>
    {onAction && <button className="button subtle" onClick={onAction}>Ver atividades <ArrowRight size={17} /></button>}
  </div>
}
