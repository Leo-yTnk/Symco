import { WorkspaceSidebar } from "../components/os/WorkspaceSidebar";
import { WorkspaceNotices } from "../components/os/WorkspaceNotices";
import { WorkspaceTopBar } from "../components/os/WorkspaceTopBar";
import { Button } from "../components/os/controls";
import { PageTabs } from "../components/os/PageTabs";
import { useEffect, useRef, useState } from "react";
import { useRouteMotion } from "./useRouteMotion";
import {
  Zap,
  BarChart3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Plus,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { usePreferences } from "../application/usePreferences";
import { useWorkspace } from "../application/useWorkspace";
import { modules } from "../domain/catalog";
import { Dashboard } from "../features/Dashboard";
import { Portfolio, type PortfolioViewState } from "../features/Portfolio";
import { ProjectDetail, projectLocation } from "../features/ProjectDetail";
import { NewProject } from "../features/NewProject";
import { Documents } from "../features/Documents";
import { Automations } from "../features/Automations";
import { Reports, type ReportFilters } from "../features/Reports";
import {
  SettingsPage,
  settingsPath,
  welcomePath,
  settingsSection,
} from "../features/SettingsPage";
import { preferencesSafePath } from "../features/PreferencesPage";
import {
  Governance,
  governancePath,
  governanceSection,
} from "../features/Governance";
import { Onboarding } from "../features/Onboarding";
import { Tutorial } from "../features/Tutorial";
import {
  initialOnboarding,
  loadOnboarding,
  saveOnboarding,
  type OnboardingProfile,
} from "../repositories/localOnboarding";

import type { DatabaseRepository } from "../repositories/databaseRepository";

const projectsPath = "/app/projects";
const analysisPath = projectsPath + "/analysis";
const workspaceActions = [
  { label: "Automações", path: "/app/automations", icon: Zap },
  { label: "Configurações", path: settingsPath, icon: Settings },
];
const projectTabs = { portfolio: "Portfólio", analysis: "Análise" };

function isPortfolioPath(path: string) {
  return [projectsPath, "/app/portfolio", "/app/calendar"].includes(path);
}

function projectSection(path: string) {
  if (isPortfolioPath(path)) return "portfolio";
  if (path === analysisPath || path === "/app/reports") return "analysis";
}

const navigation = [
  {
    links: [
      { label: "Visão Geral", path: "/app", icon: LayoutDashboard },
      { label: "Projetos", path: projectsPath, icon: FolderKanban },
      { label: "Documentos", path: "/app/documents", icon: FileText },
      { label: "Governança", path: governancePath, icon: ShieldCheck },
    ],
  },
];

const searchDestinations = [
  ...navigation.flatMap(({ links }) => links),
  ...workspaceActions,
  {
    label: "Relatórios e análise do portfólio",
    path: analysisPath,
    icon: BarChart3,
  },
];

const readPath = () => {
  const route = location.hash.startsWith("#/")
    ? location.hash.slice(1)
    : location.pathname;
  return route.startsWith("/app") ? route : "/app";
};

const searchable = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

export default function App({
  repository,
  accountReady,
  signOut,
  accountError,
}: {
  repository?: DatabaseRepository;
  accountReady?: boolean;
  signOut?: () => void;
  accountError?: string;
} = {}) {
  const actions = useWorkspace(repository);
  const cloud = accountReady !== undefined;
  const { database } = actions;
  const currentUser = database.users[0];
  const [workspaceId, setWorkspaceId] = useState(
    () =>
      (!cloud && localStorage.getItem("symos-workspace")) ||
      currentUser.workspaceId ||
      "symco",
  );
  const [sidebar, setSidebar] = useState(true);
  const [mobileNav, setMobileNav] = useState(false);
  const mobileMenu = useRef<HTMLButtonElement>(null);
  const mobileClose = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const pageHeading = useRef<HTMLHeadingElement>(null);
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [onboarding, setOnboarding] = useState(() =>
    cloud
      ? {
          ...initialOnboarding,
          completed: accountReady,
          profile: {
            ...initialOnboarding.profile,
            name: currentUser.name,
            email: currentUser.email,
            role: currentUser.role || "",
            workspaceType:
              workspaceId === "personal"
                ? ("independent" as const)
                : ("symco" as const),
            organization: accountReady
              ? database.workspaces.find((item) => item.id === workspaceId)
                  ?.name || ""
              : "",
          },
        }
      : loadOnboarding(),
  );
  const [tourOpen, setTourOpen] = useState(false);
  const {
    path: route,
    navigate,
    replaceRoute,
    returnToProjectList,
    projectOrigin,
  } = useRouteMotion({
    readPath,
    workspaceId,
    pageHeading,
    samePage: (from, to) =>
      Boolean(
        from.split("?", 1)[0] === to.split("?", 1)[0] ||
          (projectSection(from.split("?", 1)[0]) &&
            projectSection(to.split("?", 1)[0])) ||
          (governanceSection(from) && governanceSection(to)) ||
          (settingsSection(from) && settingsSection(to)),
      ),
    animate:
      !!onboarding.completed &&
      !mobileNav &&
      !searchOpen &&
      !notificationsOpen &&
      !tourOpen,
    closeOverlays: () => {
      setMobileNav(false);
      setSearchOpen(false);
      setNotificationsOpen(false);
    },
  });
  const [path, queryString] = route.split("?");
  const routeParams = new URLSearchParams(queryString);
  const governanceTab = governanceSection(path);
  const settingsTab = settingsSection(path);
  const safeMode = path === preferencesSafePath;
  const personalPreferences = usePreferences(safeMode);
  const projectTab = projectSection(path);
  const pagePath = projectTab
    ? projectsPath
    : governanceTab
      ? governancePath
      : settingsTab
        ? settingsPath
        : path;
  const portfolioViews = useRef(new Map<string, PortfolioViewState>());
  const portfolioKey = workspaceId + route;
  const lastPortfolioRoute = useRef(projectsPath);
  const analysisFilters = useRef(new Map<string, ReportFilters>());
  useEffect(() => {
    if (projectTab === "portfolio") lastPortfolioRoute.current = route;
  }, [projectTab, route]);
  const portfolioMemory = {
    initialState: portfolioViews.current.get(portfolioKey),
    remember: (state: PortfolioViewState) =>
      portfolioViews.current.set(portfolioKey, state),
  };
  const workspace =
    database.workspaces.find((item) => item.id === workspaceId) ||
    database.workspaces[0];
  const projects = database.projects.filter(
    (project) => project.workspaceId === workspace.id,
  );
  const closeMobileNav = () => {
    setMobileNav(false);
    window.requestAnimationFrame?.(() => mobileMenu.current?.focus());
  };

  useEffect(() => {
    if (mobileNav) mobileClose.current?.focus();
    const viewport = window.matchMedia?.("(max-width: 767px)");
    const closeOnDesktop = () => {
      if (!viewport?.matches) setMobileNav(false);
    };
    viewport?.addEventListener("change", closeOnDesktop);
    return () => viewport?.removeEventListener("change", closeOnDesktop);
  }, [mobileNav]);

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        mobileNav ||
        document.querySelector('[aria-modal="true"]')
      )
        return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        searchInput.current?.focus();
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileNav(false);
        setNotificationsOpen(false);
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, [mobileNav]);
  const selectWorkspace = (value: string) => {
    setWorkspaceId(value);
    if (!cloud) localStorage.setItem("symos-workspace", value);
    lastPortfolioRoute.current = projectsPath;
    navigate("/app");
  };
  const completeOnboarding = async (profile: OnboardingProfile) => {
    const targetWorkspace =
      profile.workspaceType === "independent" ? "personal" : "symco";
    const saved = await actions.configureIdentity(
      currentUser.id,
      targetWorkspace,
      profile.name.trim(),
      profile.email.trim(),
      profile.organization.trim(),
      profile.role.trim(),
    );
    if (!saved) return;
    const next = { completed: true, tutorialSeen: false, profile };
    if (!cloud) saveOnboarding(next);
    setOnboarding(next);
    setWorkspaceId(targetWorkspace);
    if (!cloud) localStorage.setItem("symos-workspace", targetWorkspace);
    navigate("/app");
  };
  const closeTutorial = () => {
    setTourOpen(false);
    const next = { ...onboarding, tutorialSeen: true };
    setOnboarding(next);
    if (!cloud) saveOnboarding(next);
  };
  const startTutorial = () => {
    navigate("/app");
    setTourOpen(true);
  };
  const isProjectsPage = Boolean(projectTab);
  const projectId =
    isProjectsPage || path === "/app/projects/new"
      ? undefined
      : path.match(/^\/app\/projects\/([^/]+)/)?.[1];
  const project = database.projects.find(
    (item) => item.id === projectId && item.workspaceId === workspace.id,
  );
  const query = searchable(search);
  const includesQuery = (value: string) => searchable(value).includes(query);
  const matches = query
    ? [
        ...searchDestinations
          .filter(({ label }) => includesQuery(label))
          .map(({ label, path }) => ({
            id: path,
            name: label,
            type: "Seção",
            path,
          })),
        ...projects
          .filter((item) => includesQuery(`${item.name} ${item.description}`))
          .map((item) => ({
            id: item.id,
            name: item.name,
            type: "Projeto",
            path: `/app/projects/${item.id}`,
          })),
        ...database.tasks
          .filter(
            (item) =>
              projects.some((project) => project.id === item.projectId) &&
              includesQuery(item.title),
          )
          .map((item) => ({
            id: item.id,
            name: item.title,
            type: "Tarefa",
            path: projectLocation(item.projectId, "tasks", item.id),
          })),
        ...database.clients
          .filter(
            (item) =>
              item.workspaceId === workspace.id && includesQuery(item.name),
          )
          .map((item) => ({
            id: item.id,
            name: item.name,
            type: "Cliente",
            path: `/app/projects?${new URLSearchParams({ client: item.id })}`,
          })),
        ...database.attachments
          .filter(
            (item) =>
              projects.some((project) => project.id === item.projectId) &&
              includesQuery(item.title),
          )
          .map((item) => ({
            id: item.id,
            name: item.title,
            type: "Documento",
            path: `/app/documents?${new URLSearchParams({ document: item.id })}`,
          })),
        ...database.users
          .filter(
            (item) =>
              workspace.memberIds.includes(item.id) && includesQuery(item.name),
          )
          .map((item) => ({
            id: item.id,
            name: item.name,
            type: "Pessoa",
            path: `${settingsPath}/members`,
          })),
      ].slice(0, 8)
    : [];
  const pageProps = {
    database,
    projects,
    workspaceId: workspace.id,
    actions,
    navigate,
  };
  const projectOriginPath = projectOrigin?.path;
  const returnLabel =
    projectOriginPath === "/app"
      ? "Visão geral"
      : (modules.find(
          (module) => projectOriginPath === `/app/modules/${module.id}`,
        )?.name ?? "Projetos");
  const descriptions: Record<string, string> = {
    "/app/automations":
      "Conecte eventos e ações para simplificar o trabalho da equipe.",
  };
  const title =
    path === "/app"
      ? "Visão Geral"
      : isProjectsPage
        ? "Projetos"
        : path === "/app/projects/new"
          ? "Criar novo projeto"
          : project
            ? project.name
            : searchDestinations.find((link) => link.path === pagePath)
                ?.label ||
              modules.find((m) => path === `/app/modules/${m.id}`)?.name ||
              "Página não encontrada";

  if (path === welcomePath || !onboarding.completed) {
    return (
      <Onboarding
        initial={onboarding.profile}
        finish={completeOnboarding}
        cloud={cloud}
        errorMessage={actions.error || accountError}
        reload={actions.conflict ? () => location.reload() : undefined}
        enter={onboarding.completed ? () => navigate("/app") : undefined}
        signOut={signOut}
      />
    );
  }

  return (
    <div className={`os-shell ${sidebar ? "" : "os-collapsed"}`}>
      <WorkspaceSidebar
        groups={navigation}
        moduleIds={workspace.moduleIds}
        active={
          isProjectsPage || project || path === "/app/projects/new"
            ? "/app/projects"
            : pagePath
        }
        expanded={sidebar}
        mobileOpen={mobileNav}
        mobileCloseRef={mobileClose}
        onToggle={() => setSidebar((expanded) => !expanded)}
        onClose={closeMobileNav}
        navigate={navigate}
        signOut={signOut}
      />
      <div
        className="os-scrim"
        data-open={mobileNav}
        aria-hidden="true"
        onClick={closeMobileNav}
      />
      <div
        className="os-workspace"
        ref={(element) => {
          element?.toggleAttribute("inert", mobileNav);
        }}
      >
        <WorkspaceTopBar
          mobileMenu={mobileMenu}
          mobileOpen={mobileNav}
          toggleMobile={() => setMobileNav((open) => !open)}
          workspaceId={workspace.id}
          workspaces={database.workspaces}
          selectWorkspace={selectWorkspace}
          workspaceActions={workspaceActions}
          userName={currentUser.name}
          searchInput={searchInput}
          search={search}
          searchOpen={searchOpen}
          setSearch={setSearch}
          setSearchOpen={setSearchOpen}
          matches={matches}
          notificationsOpen={notificationsOpen}
          toggleNotifications={() => setNotificationsOpen((open) => !open)}
          activities={database.activities
            .filter((item) => item.workspaceId === workspace.id)
            .slice(0, 5)}
          navigate={(next) => {
            if (project && next.split("?", 1)[0] === path) replaceRoute(next);
            else navigate(next);
          }}
        />
        <main className="os-main">
          <div className="os-page-content" key={pagePath}>
            {!project && (
              <div className="os-page-header">
                <div>
                  <h1 ref={pageHeading} tabIndex={-1}>
                    {title}
                  </h1>
                  {descriptions[pagePath] && <p>{descriptions[pagePath]}</p>}
                </div>
                {((path === "/app" && projects.length > 0) ||
                  projectTab === "portfolio") && (
                  <Button
                    data-tour="new-project"
                    variant="primary"
                    onClick={() => navigate("/app/projects/new")}
                  >
                    <Plus size={16} /> Novo projeto
                  </Button>
                )}
              </div>
            )}
            {path === "/app" && (
              <Dashboard
                database={database}
                projects={projects}
                navigate={navigate}
              />
            )}
            {projectTab && (
              <PageTabs
                label="Seções de projetos"
                options={projectTabs}
                value={projectTab}
                onChange={(next) =>
                  navigate(
                    next === "analysis"
                      ? analysisPath
                      : lastPortfolioRoute.current,
                  )
                }
              >
                {projectTab === "analysis" ? (
                  <Reports
                    {...pageProps}
                    initialFilters={analysisFilters.current.get(workspace.id)}
                    remember={(filters) =>
                      analysisFilters.current.set(workspace.id, filters)
                    }
                    key={workspace.id}
                  />
                ) : (
                  <Portfolio
                    database={database}
                    projects={projects}
                    navigate={navigate}
                    initialView={
                      path === "/app/calendar"
                        ? "schedule"
                        : path === "/app/portfolio"
                          ? "table"
                          : "cards"
                    }
                    initialClient={
                      database.clients.find(
                        (client) =>
                          client.id === routeParams.get("client") &&
                          client.workspaceId === workspace.id,
                      )?.id
                    }
                    {...portfolioMemory}
                    remember={(state) => {
                      const client = state.filters.client;
                      if (
                        path !== "/app/projects" ||
                        !routeParams.has("client") ||
                        client === routeParams.get("client")
                      ) {
                        portfolioMemory.remember(state);
                        return;
                      }
                      const next = client
                        ? `${path}?${new URLSearchParams({ client })}`
                        : path;
                      portfolioViews.current.set(workspaceId + next, state);
                      replaceRoute(next);
                    }}
                    key={portfolioKey}
                  />
                )}
              </PageTabs>
            )}
            {path === "/app/projects/new" && (
              <NewProject
                database={database}
                workspace={workspace}
                create={actions.createProject}
                ownerId={currentUser.id}
                navigate={navigate}
              />
            )}
            {project && (
              <ProjectDetail
                key={project.id}
                sectionParam={routeParams.get("section")}
                taskId={routeParams.get("task")}
                replaceRoute={replaceRoute}
                database={database}
                project={project}
                actions={actions}
                navigate={navigate}
                pageHeading={pageHeading}
                returnToProjects={returnToProjectList}
                returnLabel={returnLabel}
              />
            )}
            {path === "/app/documents" && (
              <Documents
                {...pageProps}
                focusedId={routeParams.get("document")}
                closeFocused={() => replaceRoute("/app/documents")}
              />
            )}
            {path === "/app/automations" && <Automations {...pageProps} />}
            {settingsTab && (
              <SettingsPage
                {...pageProps}
                tab={settingsTab}
                startTutorial={startTutorial}
                safeMode={safeMode}
                personalPreferences={personalPreferences}
              />
            )}
            {path.startsWith("/app/modules/") &&
              modules.some((m) => path === `/app/modules/${m.id}`) && (
                <Portfolio
                  database={database}
                  projects={projects.filter((p) =>
                    p.moduleIds.includes(path.split("/").at(-1)!),
                  )}
                  navigate={navigate}
                  {...portfolioMemory}
                  key={portfolioKey}
                />
              )}
            {governanceTab && (
              <Governance section={governanceTab} {...pageProps} />
            )}
            {!project && projectId && (
              <div className="os-empty">
                <h2>Projeto não encontrado</h2>
                <p>Verifique o workspace selecionado.</p>
                <button
                  className="os-button primary"
                  onClick={() => navigate("/app/projects")}
                >
                  Ver projetos
                </button>
              </div>
            )}
          </div>
        </main>
        <WorkspaceNotices actions={actions} accountError={accountError} />
      </div>
      {tourOpen && (
        <Tutorial
          projectId={projects[0]?.id}
          navigate={navigate}
          close={closeTutorial}
        />
      )}
    </div>
  );
}
