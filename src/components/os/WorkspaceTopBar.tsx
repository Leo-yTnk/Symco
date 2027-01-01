import {
  BarChart3,
  Bell,
  Boxes,
  ClipboardCheck,
  Building2,
  GraduationCap,
  LogOut,
  Megaphone,
  Package,
  Search,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, type RefObject } from "react";
import type { Database } from "../../domain/model";
import { modules } from "../../domain/catalog";
import { ActionMenu, Select } from "./Dropdown";
import { Button } from "./controls";
import {
  WorkspaceNavigation,
  type NavigationDestination,
} from "./WorkspaceNavigation";

const moduleIcons: Record<string, LucideIcon> = {
  insights: BarChart3,
  product: Package,
  quality: ClipboardCheck,
  academy: GraduationCap,
  supply: Truck,
  gomarket: Megaphone,
};

type SearchMatch = { id: string; path: string; name: string; type: string };

export function WorkspaceTopBar({
  navigation,
  activePath,
  moduleIds,
  moduleAction,
  settings,
  signOut,
  projectId,
  projects,
  workspaceId,
  workspaces,
  selectWorkspace,
  userName,
  searchInput,
  search,
  searchOpen,
  setSearch,
  setSearchOpen,
  matches,
  notificationsOpen,
  toggleNotifications,
  activities,
  navigate,
}: {
  navigation: NavigationDestination[];
  activePath: string;
  moduleIds: string[];
  moduleAction: NavigationDestination;
  settings: NavigationDestination;
  signOut?: () => void;
  projectId?: string;
  projects: Pick<Database["projects"][number], "id" | "name">[];
  workspaceId: string;
  workspaces: Database["workspaces"];
  selectWorkspace: (id: string) => void;
  userName: string;
  searchInput: RefObject<HTMLInputElement>;
  search: string;
  searchOpen: boolean;
  setSearch: (value: string) => void;
  setSearchOpen: (open: boolean) => void;
  matches: SearchMatch[];
  notificationsOpen: boolean;
  toggleNotifications: () => void;
  activities: Database["activities"];
  navigate: (path: string) => void;
}) {
  const moduleItems = modules
    .filter(({ id }) => moduleIds.includes(id))
    .map((module) => {
      const Icon = moduleIcons[module.id] ?? Boxes;
      return {
        id: module.id,
        label: module.name,
        icon: <Icon size={17} aria-hidden="true" />,
        run: () => navigate("/app/modules/" + module.id),
      };
    });
  const destinationItem = ({
    label,
    path,
    icon: Icon,
  }: NavigationDestination) => ({
    id: path,
    label,
    icon: <Icon size={17} aria-hidden="true" />,
    run: () => navigate(path),
  });
  const profileItems = [
    destinationItem(settings),
    ...workspaces.map(({ id, name }) => ({
      id,
      label:
        id === workspaceId
          ? `Workspace atual � ${name}`
          : `Trocar para ${name}`,
      icon: <Building2 size={17} aria-hidden="true" />,
      disabled: id === workspaceId,
      run: () => selectWorkspace(id),
    })),
  ];
  if (signOut) {
    profileItems.push({
      id: "sign-out",
      label: "Sair da conta",
      icon: <LogOut size={17} aria-hidden="true" />,
      run: signOut,
    });
  }
  const initials = userName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase();
  return (
    <header className="os-topbar">
      <div className="os-topbar-inner">
        <div className="os-nav-island os-topbar-start">
          <div className="os-project-select">
            <Select
              label="Projeto selecionado"
              disabled={!projects.length}
              value={projectId ?? ""}
              onChange={(id) => navigate(`/app/projects/${id}`)}
              options={[
                {
                  value: "",
                  label: projects.length
                    ? "Selecionar projeto"
                    : "Sem projetos",
                  disabled: true,
                },
                ...projects.map(({ id, name }) => ({ value: id, label: name })),
              ]}
            />
          </div>
          <span className="os-topbar-divider" aria-hidden="true" />
          <WorkspaceNavigation
            destinations={navigation}
            activePath={activePath}
            navigate={navigate}
          />
        </div>
        <WorkspaceSearch
          input={searchInput}
          value={search}
          open={searchOpen}
          setValue={setSearch}
          setOpen={setSearchOpen}
          matches={matches}
          navigate={navigate}
        />
        <div className="os-nav-island os-topbar-utilities">
          <ActionMenu
            label="M�dulos"
            icon={<Boxes size={18} aria-hidden="true" />}
            current={
              activePath.startsWith("/app/modules/") ||
              activePath === moduleAction.path
            }
            items={[...moduleItems, destinationItem(moduleAction)]}
          />
          <Button
            variant="icon"
            aria-label="Notifica��es"
            aria-expanded={notificationsOpen}
            aria-controls="workspace-notifications"
            onClick={toggleNotifications}
          >
            <Bell size={18} aria-hidden="true" />
          </Button>
          <ActionMenu
            label={`Perfil de ${userName}`}
            icon={
              <span className="os-avatar" aria-hidden="true">
                {initials}
              </span>
            }
            current={activePath === settings.path}
            items={profileItems}
          />
        </div>
      </div>
      <div
        id="workspace-notifications"
        className="os-notifications"
        data-open={notificationsOpen}
        aria-hidden={!notificationsOpen}
        ref={(element) => {
          element?.toggleAttribute("inert", !notificationsOpen);
        }}
      >
        <strong>Atividades recentes</strong>
        {activities.map((item) => (
          <button
            type="button"
            key={item.id}
            onClick={() => navigate("/app/projects/" + item.projectId)}
          >
            {item.summary}
          </button>
        ))}
      </div>
    </header>
  );
}

function WorkspaceSearch({
  input,
  value,
  open,
  setValue,
  setOpen,
  matches,
  navigate,
}: {
  input: RefObject<HTMLInputElement>;
  value: string;
  open: boolean;
  setValue: (value: string) => void;
  setOpen: (open: boolean) => void;
  matches: SearchMatch[];
  navigate: (path: string) => void;
}) {
  const results = useRef<HTMLDivElement | null>(null);
  return (
    <div
      className="os-search-wrap"
      data-tour="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        input.current?.focus();
        setOpen(false);
      }}
    >
      <div className="os-search os-nav-island">
        <Search size={16} aria-hidden="true" />
        <input
          ref={input}
          id="global-search"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if ((event.key !== "ArrowDown" && event.key !== "Enter") || !open)
              return;
            const first = results.current?.querySelector("button");
            if (!first) return;
            event.preventDefault();
            if (event.key === "Enter") first.click();
            else first.focus();
          }}
          placeholder="Buscar"
          aria-label="Busca global"
          aria-controls="workspace-search-results"
        />
        {value && (
          <button
            type="button"
            className="os-search-clear"
            aria-label="Limpar busca"
            onClick={() => {
              setValue("");
              input.current?.focus();
              setOpen(true);
            }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <div
        id="workspace-search-results"
        className="os-search-popover"
        data-open={open}
        aria-hidden={!open}
        ref={(element) => {
          results.current = element;
          element?.toggleAttribute("inert", !open);
        }}
      >
        {matches.length ? (
          matches.map((item) => (
            <button
              key={item.type + "-" + item.id}
              type="button"
              onClick={() => {
                navigate(item.path);
                setValue("");
              }}
            >
              <span>{item.name}</span>
              <small>{item.type}</small>
            </button>
          ))
        ) : (
          <p role="status">
            {value.trim()
              ? "Nenhum resultado encontrado."
              : "Busque por se��o, projeto, tarefa, cliente, documento ou pessoa."}
          </p>
        )}
      </div>
    </div>
  );
}
