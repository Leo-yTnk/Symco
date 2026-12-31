import type { LucideIcon } from "lucide-react";
import { useSelectionIndicator } from "./useSelectionIndicator";

export type NavigationDestination = {
  label: string;
  path: string;
  icon: LucideIcon;
  mobileLabel?: string;
};

export function WorkspaceNavigation({
  destinations,
  activePath,
  navigate,
}: {
  destinations: NavigationDestination[];
  activePath: string;
  navigate: (path: string) => void;
}) {
  const { track, indicator } = useSelectionIndicator(activePath);
  return (
    <nav className="os-primary-nav" aria-label="Navegação principal">
      <div className="os-nav-island os-nav-track" ref={track}>
        <span className="os-nav-indicator" aria-hidden="true" ref={indicator} />
        {destinations.map(({ label, mobileLabel, path, icon: Icon }) => {
          const active = path === activePath;
          return (
            <button
              key={path}
              type="button"
              aria-current={active ? "page" : undefined}
              data-indicator-anchor={active}
              data-tour={path === "/app/projects" ? "projects" : undefined}
              onClick={() => navigate(path)}
            >
              <Icon size={19} aria-hidden="true" />
              <span
                className={mobileLabel ? "os-nav-label-desktop" : undefined}
              >
                {label}
              </span>
              {mobileLabel && (
                <span className="os-nav-label-mobile">{mobileLabel}</span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
