import { Select, EditRecordActions } from "../components/os/Dropdown";
import { Badge } from "../components/os/controls";
import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import type { QualityRecord } from "../domain/model";
import { formatDate, userName } from "../domain/selectors";
import { Metrics, Modal, RecentActivity, type PageProps } from "./workspaceUi";
const kinds = {
  audit: "Auditorias",
  nonconformity: "Não conformidades",
  capa: "Planos de ação (CAPA)",
};
const states = {
  open: "Aberto",
  in_progress: "Em andamento",
  done: "Concluído",
};
export function Quality(props: PageProps) {
  const { database, projects, actions, navigate } = props;
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState("");
  const [editing, setEditing] = useState<QualityRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const ids = new Set(projects.map((p) => p.id));
  const records = (database.qualityRecords || []).filter((r) =>
    ids.has(r.projectId),
  );
  const risks = database.risks.filter(
    (r) => ids.has(r.projectId) && r.status === "open",
  );
  const rows = records.filter(
    (r) =>
      (!projectId || r.projectId === projectId) &&
      `${r.title} ${r.description}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="os-quality-workspace">
      <div>
        <div className="os-portfolio-toolbar">
          <div className="os-filters">
            <label>
              Buscar
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Auditoria ou plano de ação"
              />
            </label>
            <label>
              Projeto
              <Select
                label="Projeto"
                value={projectId}
                onChange={(nextValue) => setProjectId(nextValue)}
                options={[
                  { value: "", label: "Todos os projetos" },
                  ...projects.map((p) => ({ value: p.id, label: p.name })),
                ]}
              />
            </label>
          </div>
          <button
            className="os-button primary"
            disabled={!projects.length}
            onClick={() => {
              setCreating(true);
              setError("");
            }}
          >
            <Plus size={16} />
            Novo registro
          </button>
        </div>
        <div className="os-quality-groups">
          {Object.entries(kinds).map(([kind, label]) => {
            const group = rows.filter((record) => record.kind === kind);
            return (
              <section className="os-section os-quality-group" key={kind}>
                <div className="os-section-head">
                  <h2>{label}</h2>
                  <small>
                    {group.length}{" "}
                    {group.length === 1 ? "registro" : "registros"}
                  </small>
                </div>
                {group.length ? (
                  <ul className="os-quality-list">
                    {group.map((record) => {
                      const edit = () => {
                        setEditing(record);
                        setError("");
                      };
                      return (
                        <EditRecordActions
                          key={record.id}
                          title={record.title}
                          edit={edit}
                          remove={() => {
                            actions.deleteQuality(record.id);
                          }}
                        >
                          {(events, trigger) => (
                            <li {...events}>
                              <button
                                className="os-quality-record"
                                type="button"
                                onClick={edit}
                              >
                                <strong>{record.title}</strong>
                                <small>
                                  {
                                    projects.find(
                                      (p) => p.id === record.projectId,
                                    )?.name
                                  }{" "}
                                  · {userName(database, record.ownerId)}
                                </small>
                              </button>
                              <span className="os-quality-meta">
                                <Badge
                                  state={`status-${record.status === "done" ? "approved" : "draft"}`}
                                >
                                  {states[record.status]}
                                </Badge>
                                <time dateTime={record.dueDate}>
                                  {formatDate(record.dueDate)}
                                </time>
                              </span>
                              {trigger}
                            </li>
                          )}
                        </EditRecordActions>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="os-muted">Nenhum registro nesta seção.</p>
                )}
              </section>
            );
          })}
          <section className="os-section">
            <h2>Riscos de qualidade</h2>
            {risks.length ? (
              risks.map((r) => (
                <button
                  key={r.id}
                  className="os-feed-item"
                  onClick={() => navigate(`/app/projects/${r.projectId}`)}
                >
                  <span>
                    <strong>{r.title}</strong>
                    <small>
                      Impacto {r.impact} · {r.description}
                    </small>
                  </span>
                </button>
              ))
            ) : (
              <p className="os-muted">Sem riscos abertos.</p>
            )}
          </section>
        </div>
      </div>
      <details className="os-compact-details os-quality-summary">
        <summary>
          Indicadores e atividade <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <Metrics
          items={[
            {
              label: "Auditorias em aberto",
              value: records.filter(
                (r) => r.kind === "audit" && r.status !== "done",
              ).length,
            },
            {
              label: "Não conformidades",
              value: records.filter(
                (r) => r.kind === "nonconformity" && r.status !== "done",
              ).length,
            },
            {
              label: "CAPAs concluídos",
              value: records.filter(
                (r) => r.kind === "capa" && r.status === "done",
              ).length,
            },
            { label: "Riscos abertos", value: risks.length },
          ]}
        />
        <RecentActivity {...props} />
        <section className="os-section">
          <h2>Prioridades</h2>
          {records
            .filter((r) => r.status !== "done")
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .slice(0, 5)
            .map((r) => (
              <button
                className="os-feed-item"
                key={r.id}
                onClick={() => setEditing(r)}
              >
                {r.title}
                <small>{formatDate(r.dueDate)}</small>
              </button>
            ))}
          <p className="os-muted">
            Registre auditorias, não conformidades e ações corretivas. Os
            registros são locais ao navegador.
          </p>
        </section>
      </details>
      {(creating || editing) && (
        <Modal
          title={editing ? "Editar registro" : "Novo registro de qualidade"}
          close={() => {
            setCreating(false);
            setEditing(null);
          }}
        >
          <form
            className="os-record-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const ok = await actions.saveQuality(
                {
                  projectId: String(f.get("project")),
                  title: String(f.get("title")).trim(),
                  kind: String(f.get("kind")) as QualityRecord["kind"],
                  status: String(f.get("status")) as QualityRecord["status"],
                  ownerId: String(f.get("owner")),
                  dueDate: String(f.get("date")),
                  description: String(f.get("description")).trim(),
                },
                editing?.id,
              );
              if (ok) {
                setCreating(false);
                setEditing(null);
              } else setError("Não foi possível salvar o registro.");
            }}
          >
            <label>
              Título
              <input name="title" required defaultValue={editing?.title} />
            </label>
            <label>
              Projeto
              <Select
                label="Projeto"
                name="project"
                defaultValue={editing?.projectId}
                options={projects.map((p) => ({ value: p.id, label: p.name }))}
              />
            </label>
            <label>
              Tipo
              <Select
                label="Tipo"
                name="kind"
                defaultValue={editing?.kind}
                options={Object.entries(kinds).map(([v, l]) => ({
                  value: v,
                  label: l,
                }))}
              />
            </label>
            <label>
              Status
              <Select
                label="Status"
                name="status"
                defaultValue={editing?.status}
                options={Object.entries(states).map(([v, l]) => ({
                  value: v,
                  label: l,
                }))}
              />
            </label>
            <label>
              Responsável
              <Select
                label="Responsável"
                name="owner"
                defaultValue={editing?.ownerId ?? database.users[0]?.id}
                options={database.users
                  .filter((u) =>
                    database.workspaces
                      .find((w) => w.id === props.workspaceId)
                      ?.memberIds.includes(u.id),
                  )
                  .map((u) => ({ value: u.id, label: u.name }))}
              />
            </label>
            <label>
              Prazo
              <input
                type="date"
                name="date"
                required
                defaultValue={editing?.dueDate}
              />
            </label>
            <label>
              Descrição e plano de ação
              <textarea
                name="description"
                defaultValue={editing?.description}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button className="os-button primary">Salvar registro</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
