import { ArrowLeft, ChevronDown, Star } from "lucide-react";
import { useState, type RefObject } from "react";
import { Select } from "../components/os/Dropdown";
import { ProjectCover } from "../components/os/ProjectCard";
import type { WorkspaceActions } from "../application/useWorkspace";
import { healthLabels, type Database, type Project } from "../domain/model";
import {
  formatDate,
  progress,
  projectClient,
  stageName,
  userName,
} from "../domain/selectors";

export function ProjectOverview({
  database,
  project,
  actions,
  pageHeading,
  returnToProjects,
  returnLabel,
}: {
  database: Database;
  project: Project;
  actions: Pick<WorkspaceActions, "updateProject">;
  pageHeading: RefObject<HTMLHeadingElement>;
  returnToProjects: () => void;
  returnLabel: string;
}) {
  return (
    <>
      <div className="os-project-back">
        <button type="button" className="os-link" onClick={returnToProjects}>
          <ArrowLeft size={16} aria-hidden="true" /> {returnLabel}
        </button>
      </div>
      <header className="os-project-header" data-project-detail={project.id}>
        <ProjectCover database={database} project={project} />
        <div className="os-detail-title">
          <div>
            <h1 ref={pageHeading} tabIndex={-1} data-motion-part="title">
              {project.name}
            </h1>
            {project.description && <p>{project.description}</p>}
          </div>
          <button
            className="os-icon-button"
            aria-label={project.favorite ? "Remover favorito" : "Favoritar"}
            title="Favoritar"
            onClick={() =>
              actions.updateProject(project.id, { favorite: !project.favorite })
            }
          >
            <Star size={19} fill={project.favorite ? "#f5b942" : "none"} />
          </button>
        </div>
      </header>
      <div className="os-project-summary">
        {[
          { label: "Responsável", value: userName(database, project.ownerId) },
          { label: "Cliente", value: projectClient(database, project) },
          { label: "Etapa atual", value: stageName(database, project) },
          {
            label: "Próximo marco",
            value: formatDate(
              database.milestones
                .filter(
                  (item) =>
                    item.projectId === project.id && item.status === "pending",
                )
                .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]?.dueDate,
            ),
          },
          {
            label: "Progresso geral",
            value: `${progress(database, project.id)}%`,
          },
        ].map((item) => (
          <div key={item.label}>
            <small>{item.label}</small>
            <strong>{item.value}</strong>
          </div>
        ))}
        <label>
          Saúde
          <Select
            label="Saúde"
            value={project.health}
            options={(Object.keys(healthLabels) as Project["health"][]).map(
              (value) => ({ value, label: healthLabels[value] }),
            )}
            onChange={(health) => actions.updateProject(project.id, { health })}
          />
        </label>
      </div>
    </>
  );
}

export function ProjectActivityRail({
  database,
  project,
  actions,
}: {
  database: Database;
  project: Project;
  actions: Pick<WorkspaceActions, "addComment">;
}) {
  const [comment, setComment] = useState("");
  const projectActivities = database.activities.filter(
    (item) => item.projectId === project.id,
  );
  return (
    <aside className="os-detail-rail">
      <section className="os-section">
        <h2>Comentários</h2>
        {database.comments
          .filter((item) => item.projectId === project.id && !item.taskId)
          .map((item) => (
            <div className="os-comment" key={item.id}>
              <strong>{userName(database, item.authorId)}</strong>
              <small>{formatDate(item.createdAt)}</small>
              <p>{item.body}</p>
            </div>
          ))}
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              comment.trim() &&
              (await actions.addComment(project.id, comment.trim()))
            )
              setComment("");
          }}
        >
          <label>
            Novo comentário
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Compartilhe uma atualização"
            />
          </label>
          <button className="os-button primary" disabled={!comment.trim()}>
            Comentar
          </button>
        </form>
      </section>
      <details className="os-compact-details">
        <summary>
          Atividade do projeto <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="os-section">
          {projectActivities.slice(0, 8).map((item) => (
            <div className="os-activity" key={item.id}>
              <strong>{userName(database, item.actorId)}</strong> {item.summary}
              <small>{formatDate(item.createdAt)}</small>
            </div>
          ))}
          {!projectActivities.length && (
            <p className="os-muted">Sem atividade registrada.</p>
          )}
        </div>
      </details>
    </aside>
  );
}
