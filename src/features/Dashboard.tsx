import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Clock3,
  ShieldCheck,
} from "lucide-react";
import type { Database, Project } from "../domain/model";
import {
  formatDate,
  progress,
  projectClient,
  stageName,
  userName,
} from "../domain/selectors";
import { modules } from "../domain/catalog";
import { governancePath } from "./Governance";

export function Dashboard({
  database,
  projects,
  navigate,
}: {
  database: Database;
  projects: Project[];
  navigate: (path: string, projectId?: string) => void;
}) {
  const ids = new Set(projects.map((project) => project.id));
  const approvals = database.approvals.filter(
    (item) => ids.has(item.projectId) && item.status === "pending",
  );
  const critical = database.risks.filter(
    (item) =>
      ids.has(item.projectId) &&
      item.status === "open" &&
      item.impact === "high",
  );
  const week = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const due = database.tasks.filter(
    (item) =>
      ids.has(item.projectId) &&
      item.status !== "done" &&
      item.dueDate &&
      item.dueDate <= week,
  );
  const metrics = [
    {
      label: "Projetos ativos",
      value: projects.filter((item) => item.status === "active").length,
    },
    {
      label: "Em aprovação",
      value: approvals.length,
    },
    {
      label: "Pendências críticas",
      value: critical.length,
    },
    {
      label: "Entregas da semana",
      value: due.length,
    },
  ];
  const activities = database.activities
    .filter((item) => ids.has(item.projectId))
    .slice(0, 6);
  const upcoming = [
    ...database.milestones
      .filter((item) => ids.has(item.projectId) && item.status === "pending")
      .map((item) => ({
        id: item.id,
        projectId: item.projectId,
        title: item.title,
        date: item.dueDate,
      })),
    ...due.map((item) => ({
      id: item.id,
      projectId: item.projectId,
      title: item.title,
      date: item.dueDate!,
    })),
    ...approvals
      .filter((item) => item.dueDate)
      .map((item) => ({
        id: item.id,
        projectId: item.projectId,
        title: item.title,
        date: item.dueDate!,
      })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);
  const nextApproval = [...approvals].sort((a, b) =>
    (a.dueDate || "9999").localeCompare(b.dueDate || "9999"),
  )[0];
  const nextDeadline = upcoming[0];
  const priority = nextApproval ?? nextDeadline;
  const priorityDate = nextApproval ? nextApproval.dueDate : nextDeadline?.date;
  const priorityProject = projects.find(
    (project) => project.id === priority?.projectId,
  );
  return (
    <div
      className={`os-dashboard${projects.length ? "" : " os-dashboard-empty"}`}
      data-tour="dashboard"
    >
      {priority && (
        <section
          className="os-dashboard-priority"
          aria-labelledby="dashboard-priority-title"
        >
          <div>
            <span className="os-dashboard-priority-label">
              {nextApproval ? <ShieldCheck size={18} /> : <Clock3 size={18} />}
              {nextApproval ? "Próxima aprovação" : "Próximo prazo"}
            </span>
            <h2 id="dashboard-priority-title">{priority.title}</h2>
          </div>
          <div className="os-dashboard-priority-action">
            <strong>{priorityProject?.name}</strong>
            {priorityDate && (
              <time dateTime={priorityDate}>{formatDate(priorityDate)}</time>
            )}
            <button
              className="os-button"
              onClick={() =>
                navigate(
                  nextApproval
                    ? `${governancePath}/approvals`
                    : `/app/projects/${priority.projectId}`,
                )
              }
            >
              {nextApproval ? "Revisar aprovações" : "Abrir projeto"}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}
      <div className="os-primary">
        <section className="os-section">
          {projects.length > 0 && (
            <div className="os-section-head">
              <div>
                <h2>Projetos em destaque</h2>
              </div>
              <button
                className="os-link"
                onClick={() => navigate("/app/projects")}
              >
                Ver portfólio <ArrowRight size={15} />
              </button>
            </div>
          )}
          {projects.length ? (
            <ul className="os-grouped-list">
              {projects.slice(0, 4).map((project) => (
                <li key={project.id}>
                  <button
                    type="button"
                    data-project-source={project.id}
                    onClick={() =>
                      navigate(`/app/projects/${project.id}`, project.id)
                    }
                  >
                    <span>
                      <strong data-motion-part="title">{project.name}</strong>
                      <small>{projectClient(database, project)}</small>
                    </span>
                    <small>{stageName(database, project)}</small>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="os-empty">
              <h2>Crie seu primeiro projeto</h2>
              <p>
                Depois de criar um projeto, acompanhe por aqui os prazos e as
                aprovações.
              </p>
              <button
                type="button"
                className="os-button primary"
                data-tour="new-project"
                onClick={() => navigate("/app/projects/new")}
              >
                Novo projeto
              </button>
            </div>
          )}
        </section>
        <details className="os-compact-details">
          <summary>
            Detalhes do portfólio <ChevronDown size={16} aria-hidden="true" />
          </summary>
          {projects.length > 0 && (
            <dl
              className="os-summary-strip"
              aria-label="Indicadores do workspace"
            >
              {metrics.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="os-dashboard-details">
            <section className="os-section os-methodology">
              <div className="os-section-head">
                <div>
                  <h2>Etapas de trabalho</h2>
                  <p>Metodologia configurada no workspace.</p>
                </div>
              </div>
              <div className="os-stage-track">
                {database.methodologies
                  .find((item) => item.workspaceId === projects[0]?.workspaceId)
                  ?.stages.map((stage) => (
                    <div key={stage.id}>
                      <span>{stage.order + 1}</span>
                      <strong>{stage.name}</strong>
                      <small>
                        {
                          projects.filter(
                            (project) => project.currentStageId === stage.id,
                          ).length
                        }{" "}
                        projetos
                      </small>
                    </div>
                  )) || <p>Crie um projeto para começar.</p>}
              </div>
            </section>
            <section className="os-section">
              <div className="os-section-head">
                <h2>Módulos do ecossistema Symco</h2>
              </div>
              <div className="os-module-grid">
                {modules
                  .filter((module) =>
                    projects.some((project) =>
                      project.moduleIds.includes(module.id),
                    ),
                  )
                  .map((module) => (
                    <div key={module.id}>
                      <strong>{module.name}</strong>
                      <p>{module.description}</p>
                      <button
                        className="os-link"
                        onClick={() => navigate(`/app/modules/${module.id}`)}
                      >
                        Explorar projetos <ArrowRight size={13} />
                      </button>
                    </div>
                  ))}
              </div>
            </section>
            <section className="os-section">
              <div className="os-section-head">
                <h2>Saúde do portfólio</h2>
              </div>
              <div className="os-health-summary">
                {(["on_track", "attention", "at_risk", "blocked"] as const).map(
                  (status) => (
                    <div key={status}>
                      <span className={`health-dot ${status}`} />
                      <strong>
                        {
                          projects.filter((item) => item.health === status)
                            .length
                        }
                      </strong>
                      <small>
                        {
                          {
                            on_track: "No prazo",
                            attention: "Atenção",
                            at_risk: "Em risco",
                            blocked: "Bloqueado",
                          }[status]
                        }
                      </small>
                    </div>
                  ),
                )}
              </div>
              <p className="os-muted">
                Progresso médio:{" "}
                {projects.length
                  ? Math.round(
                      projects.reduce(
                        (sum, item) => sum + progress(database, item.id),
                        0,
                      ) / projects.length,
                    )
                  : 0}
                %
              </p>
            </section>
          </div>
        </details>
      </div>
      {(upcoming.length > 0 || activities.length > 0) && (
        <aside className="os-rail">
          <section className="os-dashboard-feed">
            <div className="os-section-head">
              <h2>Próximos marcos</h2>
            </div>
            {upcoming.length ? (
              upcoming.map((item) => (
                <button
                  className="os-feed-item"
                  key={item.id}
                  onClick={() => navigate(`/app/projects/${item.projectId}`)}
                >
                  <Clock3 size={16} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{formatDate(item.date)}</small>
                  </span>
                </button>
              ))
            ) : (
              <p className="os-muted">Nenhum prazo próximo.</p>
            )}
          </section>
          <section className="os-dashboard-feed">
            <div className="os-section-head">
              <h2>Atividades recentes</h2>
            </div>
            {activities.length ? (
              activities.map((item) => (
                <button
                  className="os-feed-item"
                  key={item.id}
                  onClick={() => navigate(`/app/projects/${item.projectId}`)}
                >
                  <span className="os-feed-dot" />
                  <span>
                    <strong>{userName(database, item.actorId)}</strong>{" "}
                    {item.summary}
                    <small>
                      {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                    </small>
                  </span>
                </button>
              ))
            ) : (
              <p className="os-muted">Ações dos projetos aparecerão aqui.</p>
            )}
          </section>
        </aside>
      )}
    </div>
  );
}
