import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Select } from "../components/os/Dropdown";
import { EditRecordActions } from "../components/os/Dropdown";
import {
  GovernanceRecordEditor,
  type GovernanceRecord,
} from "./GovernanceRecordEditor";
import { Button } from "../components/os/controls";
import { PageTabs } from "../components/os/PageTabs";
import { formatDate, userName } from "../domain/selectors";
import { Approvals } from "./Approvals";
import { Quality } from "./Quality";
import type { PageProps } from "./workspaceUi";

export const governancePath = "/app/governance";
const sections = {
  pending: "Pendências",
  quality: "Qualidade",
  approvals: "Aprovações",
  risks: "Riscos",
  decisions: "Decisões",
};
type Section = keyof typeof sections;

export function governanceSection(path: string): Section | undefined {
  if (path === governancePath) return "pending";
  return (Object.keys(sections) as Section[]).find(
    (section) =>
      path === `${governancePath}/${section}` || path === `/app/${section}`,
  );
}

export function Governance({
  section,
  ...props
}: PageProps & { section: Section }) {
  const { database, projects, navigate } = props;
  const projectIds = new Set(projects.map(({ id }) => id));
  const pending = database.approvals.filter(
    ({ projectId, status }) =>
      projectIds.has(projectId) && status === "pending",
  ).length;

  return (
    <PageTabs
      label="Seções de governança"
      options={{
        ...sections,
        approvals: pending ? `Aprovações (${pending})` : sections.approvals,
      }}
      value={section}
      onChange={(next) => {
        if (next !== section)
          navigate(
            next === "pending" ? governancePath : `${governancePath}/${next}`,
          );
      }}
    >
      {section === "pending" && <Pending {...props} />}
      {section === "quality" && <Quality {...props} />}
      {section === "approvals" && <Approvals {...props} />}
      {(section === "risks" || section === "decisions") && (
        <Records key={section} section={section} {...props} />
      )}
    </PageTabs>
  );
}

const pendingTypes = {
  approvals: "Aprovação",
  risks: "Risco crítico",
  quality: "Plano de ação vencido",
};

function Pending({ database, projects, navigate }: PageProps) {
  const [type, setType] = useState<"all" | keyof typeof pendingTypes>("all");
  const [project, setProject] = useState("");
  const projectNames = new Map(projects.map(({ id, name }) => [id, name]));
  const today = new Intl.DateTimeFormat("sv-SE").format(new Date());
  const pending = [
    ...database.approvals
      .filter(({ status }) => status === "pending")
      .map((record) => ({ ...record, section: "approvals" as const })),
    ...database.risks
      .filter(({ status, impact }) => status === "open" && impact === "high")
      .map((record) => ({
        ...record,
        dueDate: undefined,
        section: "risks" as const,
      })),
    ...(database.qualityRecords ?? [])
      .filter(
        ({ kind, status, dueDate }) =>
          kind === "capa" && status !== "done" && dueDate && dueDate < today,
      )
      .map((record) => ({ ...record, section: "quality" as const })),
  ]
    .filter(
      (item) =>
        projectNames.has(item.projectId) &&
        (type === "all" || item.section === type) &&
        (!project || item.projectId === project),
    )
    .sort(
      (a, b) =>
        (a.dueDate || "9999").localeCompare(b.dueDate || "9999") ||
        a.title.localeCompare(b.title, "pt-BR"),
    );

  return (
    <section className="os-section os-pending" aria-label="Fila de pendências">
      <div className="os-view-toolbar">
        <Select
          label="Tipo de pendência"
          value={type}
          onChange={setType}
          options={[
            { value: "all", label: "Todos os tipos" },
            { value: "approvals", label: "Aprovações" },
            { value: "risks", label: "Riscos críticos" },
            { value: "quality", label: "Planos de ação vencidos" },
          ]}
        />
        <Select
          label="Projeto"
          value={project}
          onChange={setProject}
          options={[
            { value: "", label: "Todos os projetos" },
            ...projects.map(({ id, name }) => ({ value: id, label: name })),
          ]}
        />
      </div>
      {pending.length ? (
        <ul className="os-grouped-list">
          {pending.map((item) => (
            <li key={item.section + item.id}>
              <button
                type="button"
                onClick={() => navigate(`${governancePath}/${item.section}`)}
              >
                <span>
                  <strong>{item.title}</strong>
                  <small>
                    {pendingTypes[item.section]} ·{" "}
                    {projectNames.get(item.projectId)}
                  </small>
                </span>
                {item.dueDate && (
                  <time dateTime={item.dueDate}>
                    {formatDate(item.dueDate)}
                  </time>
                )}
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="os-empty">
          <h2>
            {type === "all" && !project
              ? "Tudo em dia"
              : "Nenhuma pendência para estes filtros"}
          </h2>
          <p>
            Aprovações pendentes, riscos críticos e planos de ação vencidos
            aparecem aqui.
          </p>
        </div>
      )}
    </section>
  );
}

function Records({
  section,
  database,
  projects,
  navigate,
  actions,
}: PageProps & {
  section: "risks" | "decisions";
}) {
  const projectNames = new Map(projects.map(({ id, name }) => [id, name]));
  const [editing, setEditing] = useState<GovernanceRecord | null>(null);
  const entries: GovernanceRecord[] =
    section === "risks"
      ? database.risks
          .filter(({ projectId }) => projectNames.has(projectId))
          .map((record) => ({ kind: "risk", record }))
      : database.decisions
          .filter(({ projectId }) => projectNames.has(projectId))
          .map((record) => ({ kind: "decision", record }));

  return (
    <section className="os-section">
      <div className="os-section-head">
        <div>
          <h2>{sections[section]}</h2>
          <p>Registros dos projetos do workspace atual.</p>
        </div>
      </div>
      {entries.length ? (
        <div className="os-records">
          {entries.map((entry) => {
            const { id, projectId, title } = entry.record;
            const detail =
              entry.kind === "risk"
                ? `${entry.record.status === "open" ? "Aberto" : "Mitigado"} · impacto ${entry.record.impact}`
                : `Decidido por ${userName(database, entry.record.decidedBy)} · ${formatDate(entry.record.decidedAt)}`;
            return (
              <EditRecordActions
                key={id}
                title={title}
                edit={() => setEditing(entry)}
                remove={() => {
                  void (entry.kind === "risk"
                    ? actions.deleteRisk(id)
                    : actions.deleteDecision(id));
                }}
              >
                {(events, trigger) => (
                  <div className="os-record-with-actions" {...events}>
                    <div>
                      <Button
                        variant="link"
                        onClick={() => navigate(`/app/projects/${projectId}`)}
                      >
                        {title}
                      </Button>
                      <small>
                        {projectNames.get(projectId)} · {detail}
                      </small>
                    </div>
                    {trigger}
                  </div>
                )}
              </EditRecordActions>
            );
          })}
        </div>
      ) : (
        <div className="os-empty">
          <h3>Nenhum registro ainda</h3>
          <p>Abra um projeto para adicionar ou acompanhar itens.</p>
          <Button variant="primary" onClick={() => navigate("/app/projects")}>
            Ver projetos
          </Button>
        </div>
      )}
      {editing && (
        <GovernanceRecordEditor
          entry={editing}
          actions={actions}
          close={() => setEditing(null)}
        />
      )}
    </section>
  );
}
