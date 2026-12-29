import { Badge } from "./controls";
import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { Database, Project } from "../../domain/model";
import {
  formatDate,
  progress,
  projectClient,
  stageName,
  userName,
} from "../../domain/selectors";
import { healthLabels, projectStatusLabels } from "../../domain/model";

export function ProjectCard({
  database,
  project,
  navigate,
}: {
  database: Database;
  project: Project;
  navigate: (path: string, projectId?: string) => void;
}) {
  const value = progress(database, project.id);
  return (
    <button
      className="os-project-card"
      data-project-source={project.id}
      onClick={() => navigate(`/app/projects/${project.id}`, project.id)}
    >
      <ProjectCover database={database} project={project} />
      <div className="os-project-body">
        <h3 data-motion-part="title">{project.name}</h3>
        <small>{projectClient(database, project)}</small>
        <p>{project.description}</p>
        <div className="os-project-meta">
          <span>{stageName(database, project)}</span>
          <Badge state={`health-${project.health}`}>
            {healthLabels[project.health]}
          </Badge>
        </div>
        <div className="os-progress-label">
          <span>Progresso</span>
          <strong>{value}%</strong>
        </div>
        <div className="os-progress">
          <span style={{ width: `${value}%` }} />
        </div>
        <footer>
          <span className="os-avatar mini">
            {userName(database, project.ownerId)
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </span>
          <span>{userName(database, project.ownerId)}</span>
          <span className="os-card-date">
            <CalendarDays size={13} />
            {formatDate(project.dueDate)}
          </span>
          <ArrowUpRight size={16} />
        </footer>
      </div>
    </button>
  );
}

export function ProjectCover({ database, project }: { database: Database; project: Project }) {
  return (
    <div className={`os-cover cover-${project.kind}`} data-motion-part="cover">
      <span aria-hidden="true">
        {projectClient(database, project).slice(0, 2).toUpperCase()}
      </span>
      <Badge state={`status-${project.status}`}>
        {projectStatusLabels[project.status]}
      </Badge>
    </div>
  );
}
