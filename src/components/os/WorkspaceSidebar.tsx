import {
  BarChart3,
  Boxes,
  ChevronDown,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type KeyboardEvent, type RefObject } from "react";
import { modules } from "../../domain/catalog";
import { Button } from "./controls";
import { useSelectionIndicator } from "./useSelectionIndicator";

type SidebarDestination = { path: string; label: string; icon: LucideIcon };
export type SidebarGroup = { heading?: string; links: SidebarDestination[] };

const moduleIcons: Record<string, LucideIcon> = {
  insights: BarChart3,
  product: Package,
  quality: ClipboardCheck,
  academy: GraduationCap,
  supply: Truck,
  gomarket: Megaphone,
};

export function WorkspaceSidebar({
  groups,
  moduleIds,
  active,
  expanded,
  mobileOpen,
  mobileCloseRef,
  onToggle,
  onClose,
  navigate,
  signOut,
}: {
  groups: SidebarGroup[];
  moduleIds: string[];
  active: string;
  expanded: boolean;
  mobileOpen: boolean;
  mobileCloseRef: RefObject<HTMLButtonElement>;
  onToggle: () => void;
  onClose: () => void;
  navigate: (path: string) => void;
  signOut?: () => void;
}) {
  const { track, indicator } = useSelectionIndicator(active);
  const enabledModules = modules.filter((item) => moduleIds.includes(item.id));
  const [modulesOpen, setModulesOpen] = useState(() =>
    active.startsWith("/app/modules/"),
  );
  useEffect(() => {
    if (active.startsWith("/app/modules/")) setModulesOpen(true);
  }, [active]);

  function keepFocus(event: KeyboardEvent<HTMLElement>) {
    if (!mobileOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const buttons = [...event.currentTarget.querySelectorAll("button")].filter(
      (button) => !button.disabled && button.getClientRects().length,
    );
    const first = buttons[0];
    const last = buttons.at(-1);
    if (event.shiftKey && event.target === first && last) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last && first) {
      event.preventDefault();
      first.focus();
    }
  }

  const destination = ({ icon, label, path }: SidebarDestination) => (
    <SidebarItem
      key={path}
      icon={icon}
      label={label}
      active={path === active}
      tour={path === "/app/projects" ? "projects" : undefined}
      onClick={() => navigate(path)}
    />
  );

  return (
    <aside
      id="workspace-navigation"
      className={mobileOpen ? "os-sidebar mobile-open" : "os-sidebar"}
      role={mobileOpen ? "dialog" : undefined}
      aria-label={mobileOpen ? "Menu do SymOS" : undefined}
      aria-modal={mobileOpen || undefined}
      onKeyDown={keepFocus}
    >
      <div className="os-sidebar-header">
        <div className="os-brand">
          <span>
            sym<span>OS</span>
          </span>
          <small>by Symco</small>
        </div>
        <Button
          variant="icon"
          className="os-sidebar-toggle"
          onClick={onToggle}
          aria-label={expanded ? "Recolher menu" : "Expandir menu"}
          aria-controls="workspace-navigation"
          aria-expanded={expanded}
        >
          <span className="os-sidebar-toggle-symbol" aria-hidden="true">
            <PanelLeftClose size={19} />
            <PanelLeftOpen size={19} />
          </span>
        </Button>
        {mobileOpen && (
          <button
            ref={mobileCloseRef}
            className="os-mobile-menu os-mobile-close"
            type="button"
            aria-label="Fechar menu"
            onClick={onClose}
          >
            <X size={21} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="os-sidebar-nav" ref={track}>
        <span
          className="os-sidebar-indicator"
          ref={indicator}
          aria-hidden="true"
        />
        <nav aria-label="Navegação principal">
          {groups.map(({ heading, links }) => (
            <div
              className="os-nav-group"
              key={links[0].path}
              data-indicator-group
            >
              {heading && <small className="os-nav-caption">{heading}</small>}
              <div className="os-nav-list">{links.map(destination)}</div>
            </div>
          ))}
        </nav>
        {enabledModules.length > 0 && (
          <nav
            className="os-modules"
            aria-label="Módulos Symco"
            data-indicator-group
          >
            <button
              type="button"
              className="os-sidebar-item os-modules-toggle"
              aria-label="Módulos"
              aria-expanded={modulesOpen}
              aria-controls="workspace-modules"
              title="Módulos"
              onClick={() => setModulesOpen((open) => !open)}
            >
              <Boxes className="os-sidebar-item-icon" aria-hidden="true" />
              <span className="os-sidebar-item-label">Módulos</span>
              <ChevronDown
                className="os-modules-chevron"
                size={15}
                aria-hidden="true"
              />
            </button>
            <div id="workspace-modules" hidden={!modulesOpen}>
              <div className="os-nav-list os-module-destinations">
                {enabledModules.map((module) =>
                  destination({
                    label: module.name,
                    path: "/app/modules/" + module.id,
                    icon: moduleIcons[module.id] ?? LayoutDashboard,
                  }),
                )}
              </div>
            </div>
          </nav>
        )}
      </div>
      {signOut && (
        <div className="os-sidebar-bottom">
          <SidebarItem icon={LogOut} label="Sair da conta" onClick={signOut} />
        </div>
      )}
    </aside>
  );
}

function SidebarItem({
  icon: Icon,
  label,
  active = false,
  tour,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  tour?: string;
  onClick: () => void;
}) {
  return (
    <button
      className="os-sidebar-item"
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      data-indicator-anchor={active}
      data-tour={tour}
      title={label}
      onClick={onClick}
    >
      <Icon className="os-sidebar-item-icon" size={20} aria-hidden="true" />
      <span className="os-sidebar-item-label">{label}</span>
    </button>
  );
}
