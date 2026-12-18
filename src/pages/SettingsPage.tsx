import { Check, Gauge, MonitorCog, Moon, PanelLeftClose, PanelLeftOpen, Palette, Sparkles, Sun, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import type { UserPreferences } from '../types'

type Choice<Value extends string> = { value: Value; label: string; icon?: LucideIcon; color?: string }

function Setting<Value extends string>({ name, description, choices, value, onChange }: { name: string; description: string; choices: Choice<Value>[]; value: Value; onChange: (value: Value) => void }) {
  const id = useId()
  return <div className="setting-row">
    <div><h3 id={id}>{name}</h3><p id={`${id}-description`}>{description}</p></div>
    <div className="settings-choices" role="radiogroup" aria-labelledby={id} aria-describedby={`${id}-description`}>
      {choices.map(({ value: option, label, icon: Icon, color }) => <label className="settings-choice" key={option}>
        <input type="radio" name={id} value={option} checked={value === option} onChange={() => onChange(option)} />
        <span>{Icon && <Icon size={15} />}{color && <i style={{ background: color }} />}{label}<Check size={14} className="selected-check" /></span>
      </label>)}
    </div>
  </div>
}

function SettingsGroup({ title, description, icon: Icon, children }: { title: string; description: string; icon: LucideIcon; children: ReactNode }) {
  const id = useId()
  return <section className="settings-category card" aria-labelledby={id}>
    <header><span className="settings-icon"><Icon size={20} /></span><div><h2 id={id}>{title}</h2><p>{description}</p></div></header>
    {children}
  </section>
}

export function SettingsPage({ preferences, updatePreferences }: { preferences: UserPreferences; updatePreferences: (next: Partial<UserPreferences>) => void }) {
  return <div className="page-stack settings-page">
    <SettingsGroup title="Aparência" description="Tema e cor de destaque da interface." icon={Palette}>
      <Setting name="Cor de destaque" description="Usada em seleções, indicadores e ações principais." value={preferences.accent} onChange={accent => updatePreferences({ accent })} choices={[
        { value: 'cyan', label: 'Oceano', color: '#08c2f0' }, { value: 'violet', label: 'Íris', color: '#b0a1f1' }, { value: 'emerald', label: 'Floresta', color: '#56c99a' },
      ]} />
      <Setting name="Tema da interface" description="Ajusta o contraste do ambiente de trabalho." value={preferences.theme} onChange={theme => updatePreferences({ theme })} choices={[
        { value: 'light', label: 'Claro', icon: Sun }, { value: 'dark', label: 'Escuro', icon: Moon },
      ]} />
    </SettingsGroup>
    <SettingsGroup title="Navegação" description="Ajustes da barra lateral em telas amplas." icon={PanelLeftOpen}>
      <Setting name="Barra lateral" description="No celular, a navegação abre pelo menu superior." value={preferences.sidebarExpanded ? 'expanded' : 'compact'} onChange={value => updatePreferences({ sidebarExpanded: value === 'expanded' })} choices={[
        { value: 'compact', label: 'Recolhida', icon: PanelLeftClose }, { value: 'expanded', label: 'Expandida', icon: PanelLeftOpen },
      ]} />
    </SettingsGroup>
    <SettingsGroup title="Experiência" description="Espaçamento e movimento na interface." icon={MonitorCog}>
      <Setting name="Densidade de conteúdo" description="A opção compacta reduz o espaço entre itens." value={preferences.density} onChange={density => updatePreferences({ density })} choices={[
        { value: 'comfortable', label: 'Confortável', icon: Sparkles }, { value: 'compact', label: 'Compacta', icon: Gauge },
      ]} />
      <Setting name="Movimento da interface" description="A opção reduzida simplifica as transições da interface." value={preferences.motion} onChange={motion => updatePreferences({ motion })} choices={[
        { value: 'full', label: 'Completo' }, { value: 'reduced', label: 'Reduzido' },
      ]} />
    </SettingsGroup>
  </div>
}
