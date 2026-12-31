import { Bell, Ellipsis, Menu, Search, X, type LucideIcon } from "lucide-react";
import { useRef, type RefObject } from "react";
import type { Database } from "../../domain/model";
import { ActionMenu, Select } from "./Dropdown";
import { Button } from "./controls";

type SearchMatch = { id: string; path: string; name: string; type: string };

export function WorkspaceTopBar({
  mobileMenu,
  mobileOpen,
  toggleMobile,
  workspaceId,
  workspaces,
  selectWorkspace,
  workspaceActions,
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
  mobileMenu: RefObject<HTMLButtonElement>;
  mobileOpen: boolean;
  toggleMobile: () => void;
  workspaceId: string;
  workspaces: Database["workspaces"];
  selectWorkspace: (id: string) => void;
  workspaceActions: { label: string; path: string; icon: LucideIcon }[];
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
  return (
    <header className="os-topbar">
      <button
        ref={mobileMenu}
        className="os-mobile-menu"
        data-tour="mobile-menu"
        type="button"
        aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
        aria-controls="workspace-navigation"
        aria-expanded={mobileOpen}
        onClick={toggleMobile}
      >
        <Menu size={21} aria-hidden="true" />
      </button>
      <div className="os-workspace-select" data-tour="workspace">
        <span className="workspace-icon" aria-hidden="true">
          S
        </span>
        <Select
          label="Workspace"
          value={workspaceId}
          onChange={selectWorkspace}
          options={workspaces.map(({ id, name }) => ({
            value: id,
            label: name,
          }))}
        />
        <ActionMenu
          label="Opções do workspace"
          icon={<Ellipsis size={18} aria-hidden="true" />}
          items={workspaceActions.map(({ label, path, icon: Icon }) => ({
            id: path,
            label,
            icon: <Icon size={17} aria-hidden="true" />,
            run: () => navigate(path),
          }))}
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
      <Button
        variant="icon"
        aria-label="Notificações"
        aria-expanded={notificationsOpen}
        aria-controls="workspace-notifications"
        onClick={toggleNotifications}
      >
        <Bell size={18} aria-hidden="true" />
      </Button>
      <div className="os-user" aria-label={userName}>
        <span className="os-avatar" aria-hidden="true">
          {userName
            .split(" ")
            .map((part) => part[0])
            .slice(0, 2)
            .join("")
            .toUpperCase()}
        </span>
        <span>{userName}</span>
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
      <div className="os-search">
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
          placeholder="Buscar no workspace"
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
              : "Busque por seção, projeto, tarefa, cliente, documento ou pessoa."}
          </p>
        )}
      </div>
    </div>
  );
}
