import { documents } from '../data'
import type { BoardGate, Task } from '../types'

export function getProjectDocuments(gates: BoardGate[]) {
  const projectDocuments: { name: string; gate: string; owner: string }[] = documents
    .filter(([, id]) => gates.some(gate => gate.id === id))
    .map(([name, gate, owner]) => ({ name, gate, owner }))
  for (const gate of gates) {
    if (gate.evidence && gate.evidence !== 'A definir' && !projectDocuments.some(item => item.name === gate.evidence)) {
      projectDocuments.push({ name: gate.evidence, gate: gate.id, owner: gate.decisionOwner })
    }
  }
  return projectDocuments
}

export function getGateJourney(gates: BoardGate[], tasks: Task[], doneDocuments: string[]) {
  return gates.map(gate => {
    const related = tasks.filter(task => task.gate === gate.id || task.gate.split('-').includes(gate.id))
    const progress = related.length ? Math.round(related.reduce((sum, task) => sum + task.progress, 0) / related.length) : 0
    const evidenceReady = doneDocuments.some(document => gate.evidence.toLowerCase().includes(document.toLowerCase()) || document.toLowerCase().includes(gate.evidence.split(' + ')[0].toLowerCase()))
    return { gate, progress, evidenceReady, approved: progress === 100 && evidenceReady }
  })
}
