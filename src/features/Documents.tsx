import { EditRecordActions, Select } from "../components/os/Dropdown";
import { Badge, Disclosure } from "../components/os/controls";
import { FilterPanel } from "../components/os/FilterPanel";
import { PageTabs } from "../components/os/PageTabs";
import { useState, type FormEvent } from "react";
import {
  FileText,
  Folder,
  Download,
  Plus,
  Upload,
  Search,
  ChevronRight,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { modules } from "../domain/catalog";
import { approvalLabels } from "../domain/model";
import type { Attachment } from "../domain/model";
import { formatDate, userName } from "../domain/selectors";
import {
  Empty,
  Modal,
  RecentActivity,
  exportCsv,
  type PageProps,
} from "./workspaceUi";
const categories = [
  "Todos os Documentos",
  "Formulação",
  "Estudos e Pesquisas",
  "Qualidade e Regulatório",
  "Marketing e Mercado",
  "Produção e Escala",
];
const documentViews = { library: "Biblioteca", categories: "Categorias" };
const states = {
  draft: "Em andamento",
  review: "Em revisão",
  approved: "Concluído",
};
export function Documents({
  focusedId,
  closeFocused,
  ...props
}: PageProps & {
  focusedId?: string | null;
  closeFocused?: () => void;
}) {
  const { database, projects, actions, navigate } = props;
  const [category, setCategory] = useState(categories[0]);
  const [view, setView] = useState<keyof typeof documentViews>("library");
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState("");
  const [type, setType] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [status, setStatus] = useState("");
  const [owner, setOwner] = useState("");
  const [month, setMonth] = useState("");
  const [sort, setSort] = useState("recent");
  const [showDetails, setShowDetails] = useState(false);
  const [group, setGroup] = useState("project");
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [manualEdit, setEditing] = useState<Attachment | null>(null);
  const [creating, setCreating] = useState(false);
  const [upload, setUpload] = useState(false);
  const [error, setError] = useState("");
  const ids = new Set(projects.map((p) => p.id));
  const docs = database.attachments.filter((d) => ids.has(d.projectId));
  const focused = docs.find((doc) => doc.id === focusedId);
  const editing = focused ?? manualEdit;
  const closeEditor = () => {
    setCreating(false);
    setEditing(null);
    if (focusedId) closeFocused?.();
  };
  const filtered = docs
    .filter(
      (d) =>
        (category === categories[0] ||
          (d.category || "Qualidade e Regulatório") === category) &&
        d.title.toLowerCase().includes(query.toLowerCase()) &&
        (!projectId || d.projectId === projectId) &&
        (!type || d.type === type) &&
        (!moduleId || d.moduleId === moduleId) &&
        (!status || (d.status || "draft") === status) &&
        (!owner || d.createdBy === owner) &&
        (!month || d.createdAt.startsWith(month)),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.title.localeCompare(b.title)
        : (b.updatedAt || b.createdAt).localeCompare(
            a.updatedAt || a.createdAt,
          ),
    );
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 10, currentPage * 10);
  const groupKey = (d: Attachment) =>
    group === "project"
      ? d.projectId
      : group === "category"
        ? d.category || "Qualidade e Regulatório"
        : "Todos os documentos";
  const groups = [...new Set(visible.map(groupKey))];
  const featured = focused ?? filtered.find((d) => selected.includes(d.id));
  const projectName = (id: string) =>
    projects.find((p) => p.id === id)?.name || "";
  const reset = () => setPage(1);
  function download(d: Attachment) {
    if (d.fileData) {
      const a = document.createElement("a");
      a.href = d.fileData;
      a.download = d.fileName || d.title;
      a.click();
    } else if (d.url) {
      window.open(d.url, "_blank", "noopener,noreferrer");
    } else {
      exportCsv(`${d.title}.csv`, [
        ["Documento", "Projeto", "Tipo", "Versão", "Status"],
        [
          d.title,
          projectName(d.projectId),
          d.type,
          d.version || "1.0",
          states[d.status || "draft"],
        ],
      ]);
    }
  }
  return (
    <>
      <PageTabs
        label="Seções de documentos"
        options={documentViews}
        value={focused ? "library" : view}
        onChange={setView}
        actions={
          <div className="os-action-row">
            <button
              className="os-button primary"
              disabled={!projects.length}
              onClick={() => {
                setCreating(true);
                setUpload(false);
                setError("");
              }}
            >
              <Plus size={16} />
              Novo documento
            </button>
            <button
              className="os-button"
              disabled={!projects.length}
              onClick={() => {
                setCreating(true);
                setUpload(true);
                setError("");
              }}
            >
              <Upload size={16} />
              Enviar arquivo
            </button>
          </div>
        }
      >
        {view === "categories" && !focused ? (
          <ul className="os-grouped-list os-category-list">
            {categories.map((name, index) => {
              const count =
                index === 0
                  ? docs.length
                  : docs.filter(
                      (doc) =>
                        (doc.category || "Qualidade e Regulatório") === name,
                    ).length;
              return (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory(name);
                      setView("library");
                      reset();
                    }}
                  >
                    <Folder size={20} aria-hidden="true" />
                    <strong>{name}</strong>
                    <small>
                      {count} {count === 1 ? "arquivo" : "arquivos"}
                    </small>
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div
            className="os-documents-library"
            data-preview={Boolean(featured)}
          >
            <div>
              {category !== categories[0] && (
                <div className="os-view-toolbar">
                  <strong>{category}</strong>
                  <button
                    type="button"
                    className="os-link"
                    onClick={() => {
                      setCategory(categories[0]);
                      reset();
                    }}
                  >
                    Ver todos os documentos
                  </button>
                </div>
              )}
              <section className="os-section os-document-board">
                <FilterPanel
                  activeCount={
                    [projectId, type, moduleId, status, owner, month].filter(
                      Boolean,
                    ).length
                  }
                  search={
                    <label className="os-search">
                      <Search size={16} aria-hidden="true" />
                      <input
                        type="search"
                        aria-label="Buscar documentos"
                        placeholder="Buscar documentos por nome…"
                        value={query}
                        onChange={(e) => {
                          setQuery(e.target.value);
                          reset();
                        }}
                      />
                    </label>
                  }
                >
                  <div className="os-filters">
                    <label>
                      Projeto
                      <Select
                        label="Projeto"
                        value={projectId}
                        onChange={(next) => {
                          setProjectId(next);
                          reset();
                        }}
                        options={[
                          { value: "", label: "Todos os projetos" },
                          ...projects.map((item) => ({
                            value: item.id,
                            label: item.name,
                          })),
                        ]}
                      />
                    </label>
                    <label>
                      Tipo
                      <Select
                        label="Tipo"
                        value={type}
                        onChange={(next) => {
                          setType(next);
                          reset();
                        }}
                        options={[
                          { value: "", label: "Todos os tipos" },
                          ...[...new Set(docs.map((item) => item.type))].map(
                            (value) => ({ value, label: value }),
                          ),
                        ]}
                      />
                    </label>
                    <label>
                      Módulo
                      <Select
                        label="Módulo"
                        value={moduleId}
                        onChange={(next) => {
                          setModuleId(next);
                          reset();
                        }}
                        options={[
                          { value: "", label: "Todos os módulos" },
                          ...modules
                            .filter((item) =>
                              projects.some((project) =>
                                project.moduleIds.includes(item.id),
                              ),
                            )
                            .map((item) => ({
                              value: item.id,
                              label: item.name,
                            })),
                        ]}
                      />
                    </label>
                    <label>
                      Status
                      <Select
                        label="Status"
                        value={status}
                        onChange={(next) => {
                          setStatus(next);
                          reset();
                        }}
                        options={[
                          { value: "", label: "Todos os status" },
                          ...Object.entries(states).map(([value, label]) => ({
                            value,
                            label,
                          })),
                        ]}
                      />
                    </label>
                    <label>
                      Responsável
                      <Select
                        label="Responsável"
                        value={owner}
                        onChange={(next) => {
                          setOwner(next);
                          reset();
                        }}
                        options={[
                          { value: "", label: "Todos" },
                          ...database.users
                            .filter((item) =>
                              docs.some((doc) => doc.createdBy === item.id),
                            )
                            .map((item) => ({
                              value: item.id,
                              label: item.name,
                            })),
                        ]}
                      />
                    </label>
                    <label>
                      Data
                      <input
                        type="month"
                        value={month}
                        onChange={(e) => {
                          setMonth(e.target.value);
                          reset();
                        }}
                      />
                    </label>
                    <button
                      className="os-link"
                      onClick={() => {
                        setQuery("");
                        setProjectId("");
                        setType("");
                        setModuleId("");
                        setStatus("");
                        setOwner("");
                        setMonth("");
                        setCategory(categories[0]);
                        reset();
                      }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                  <div className="os-document-display-options">
                    <label className="os-document-details-option">
                      <input
                        type="checkbox"
                        checked={showDetails}
                        onChange={(event) =>
                          setShowDetails(event.target.checked)
                        }
                      />
                      Mostrar colunas de detalhes
                    </label>
                    <Select
                      label="Agrupar documentos"
                      value={group}
                      onChange={(nextValue) => {
                        setGroup(nextValue);
                        setCollapsed([]);
                      }}
                      options={[
                        { value: "project", label: "Por projeto" },
                        { value: "category", label: "Por pasta" },
                        { value: "none", label: "Sem agrupamento" },
                      ]}
                    />
                    <Select
                      label="Ordenar documentos"
                      value={sort}
                      onChange={(nextValue) => setSort(nextValue)}
                      options={[
                        { value: "recent", label: "Mais recentes" },
                        { value: "name", label: "Nome A–Z" },
                      ]}
                    />
                    <button
                      className="os-button"
                      onClick={() =>
                        exportCsv("documentos.csv", [
                          [
                            "Documento",
                            "Projeto",
                            "Tipo",
                            "Versão",
                            "Responsável",
                            "Status",
                          ],
                          ...filtered
                            .filter(
                              (d) =>
                                !selected.length || selected.includes(d.id),
                            )
                            .map((d) => [
                              d.title,
                              projectName(d.projectId),
                              d.type,
                              d.version || "1.0",
                              userName(database, d.createdBy),
                              states[d.status || "draft"],
                            ]),
                        ])
                      }
                    >
                      <Download size={15} />
                      Exportar {selected.length ? `(${selected.length})` : ""}
                    </button>
                    {selected.length > 0 && (
                      <button
                        className="os-link"
                        onClick={() => setSelected([])}
                      >
                        Limpar seleção
                      </button>
                    )}
                  </div>
                </FilterPanel>
                {!filtered.length ? (
                  <Empty />
                ) : (
                  groups.map((g, i) => (
                    <div className="os-board-group" key={g}>
                      <Disclosure
                        className={`group-${i % 3}`}
                        open={!collapsed.includes(g)}
                        onToggle={() =>
                          setCollapsed((items) =>
                            items.includes(g)
                              ? items.filter((item) => item !== g)
                              : [...items, g],
                          )
                        }
                        label={
                          <>
                            <ChevronRight size={16} aria-hidden="true" />
                            {group === "project" ? projectName(g) : g}
                            <small>
                              {visible.filter((d) => groupKey(d) === g).length}
                            </small>
                          </>
                        }
                      >
                        <div className="os-table-scroll">
                          <table
                            className="os-table os-sheet-table"
                            data-detail-columns={showDetails}
                          >
                            <thead>
                              <tr>
                                <th>
                                  <input
                                    type="checkbox"
                                    aria-label={`Selecionar documentos de ${g}`}
                                    checked={visible
                                      .filter((d) => groupKey(d) === g)
                                      .every((d) => selected.includes(d.id))}
                                    onChange={(e) => {
                                      const groupIds = visible
                                        .filter((d) => groupKey(d) === g)
                                        .map((d) => d.id);
                                      setSelected(
                                        e.target.checked
                                          ? [
                                              ...new Set([
                                                ...selected,
                                                ...groupIds,
                                              ]),
                                            ]
                                          : selected.filter(
                                              (id) => !groupIds.includes(id),
                                            ),
                                      );
                                    }}
                                  />
                                </th>
                                <th>Documento</th>
                                <th hidden={!showDetails}>Projeto</th>
                                <th hidden={!showDetails}>Tipo</th>
                                <th hidden={!showDetails}>Versão</th>
                                <th hidden={!showDetails}>Responsável</th>
                                <th hidden={!showDetails}>Atualização</th>
                                <th>Status</th>
                                <th hidden={!showDetails}>Aprovação</th>
                                <th>Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {visible
                                .filter((d) => groupKey(d) === g)
                                .map((d) => (
                                  <EditRecordActions
                                    key={d.id}
                                    title={d.title}
                                    edit={() => {
                                      setEditing(d);
                                      setError("");
                                    }}
                                    remove={async () => {
                                      if (await actions.deleteDocument(d.id)) {
                                        setSelected((ids) =>
                                          ids.filter((id) => id !== d.id),
                                        );
                                      }
                                    }}
                                  >
                                    {(events, trigger) => (
                                      <tr
                                        {...events}
                                        className={
                                          selected.includes(d.id)
                                            ? "selected-row"
                                            : ""
                                        }
                                      >
                                        <td>
                                          <input
                                            type="checkbox"
                                            aria-label={`Selecionar ${d.title}`}
                                            checked={selected.includes(d.id)}
                                            onChange={(e) =>
                                              setSelected(
                                                e.target.checked
                                                  ? [...selected, d.id]
                                                  : selected.filter(
                                                      (id) => id !== d.id,
                                                    ),
                                              )
                                            }
                                          />
                                        </td>
                                        <td>
                                          <button
                                            className="os-document-name"
                                            onClick={() => {
                                              setEditing(d);
                                              setError("");
                                            }}
                                          >
                                            <span
                                              className={`os-file-icon file-${d.type.toLowerCase()}`}
                                            >
                                              <FileText size={17} />
                                            </span>
                                            <span>
                                              <strong>{d.title}</strong>
                                              <small>
                                                {d.category ||
                                                  "Qualidade e Regulatório"}
                                              </small>
                                            </span>
                                          </button>
                                        </td>
                                        <td hidden={!showDetails}>
                                          <button
                                            className="os-link"
                                            onClick={() =>
                                              navigate(
                                                `/app/projects/${d.projectId}`,
                                              )
                                            }
                                          >
                                            {projectName(d.projectId)}
                                          </button>
                                        </td>
                                        <td hidden={!showDetails}>
                                          <span className="os-badge">
                                            {d.type}
                                          </span>
                                        </td>
                                        <td hidden={!showDetails}>
                                          v{d.version || "1.0"}
                                        </td>
                                        <td hidden={!showDetails}>
                                          {userName(database, d.createdBy)}
                                        </td>
                                        <td hidden={!showDetails}>
                                          {formatDate(
                                            d.updatedAt || d.createdAt,
                                          )}
                                        </td>
                                        <td>
                                          <Badge
                                            state={`status-${d.status || "draft"}`}
                                          >
                                            {states[d.status || "draft"]}
                                          </Badge>
                                        </td>
                                        <td hidden={!showDetails}>
                                          <Badge
                                            state={`status-${d.approvalStatus || "pending"}`}
                                          >
                                            {
                                              approvalLabels[
                                                d.approvalStatus || "pending"
                                              ]
                                            }
                                          </Badge>
                                        </td>
                                        <td>
                                          <button
                                            className="os-icon-button"
                                            title={
                                              d.fileData
                                                ? "Baixar arquivo"
                                                : d.url
                                                  ? "Abrir link"
                                                  : "Exportar registro"
                                            }
                                            aria-label={`Baixar ou exportar ${d.title}`}
                                            onClick={() => download(d)}
                                          >
                                            <Download size={16} />
                                          </button>
                                          {trigger}
                                        </td>
                                      </tr>
                                    )}
                                  </EditRecordActions>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      </Disclosure>
                    </div>
                  ))
                )}
                <footer className="os-pagination">
                  <small>
                    {filtered.length} documentos · página {currentPage} de{" "}
                    {pages}
                  </small>
                  <div>
                    <button
                      className="os-button"
                      disabled={currentPage === 1}
                      onClick={() => setPage(currentPage - 1)}
                    >
                      Anterior
                    </button>
                    <button
                      className="os-button"
                      disabled={currentPage === pages}
                      onClick={() => setPage(currentPage + 1)}
                    >
                      Próxima
                    </button>
                  </div>
                </footer>
              </section>
            </div>
            {featured && (
              <aside className="os-rail">
                <section
                  className="os-section"
                  aria-label="Documento selecionado"
                >
                  <div className="os-document-preview">
                    <FileText size={54} />
                    <span>{featured.type}</span>
                  </div>
                  <h2>{featured.title}</h2>
                  <p className="os-muted">
                    {projectName(featured.projectId)} · v
                    {featured.version || "1.0"}
                  </p>
                  <p className="os-muted">
                    {featured.fileData
                      ? "Arquivo salvo neste navegador"
                      : featured.url
                        ? "Documento externo"
                        : "Registro sem arquivo anexado"}
                  </p>
                  <button
                    className="os-button primary"
                    onClick={() => setEditing(featured)}
                  >
                    Abrir documento
                  </button>
                </section>
              </aside>
            )}
          </div>
        )}
      </PageTabs>
      <details className="os-compact-details">
        <summary>
          Atividade recente <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <RecentActivity {...props} />
      </details>
      {(creating || editing) && (
        <Modal
          title={
            editing
              ? "Detalhes do documento"
              : upload
                ? "Enviar arquivo"
                : "Novo documento"
          }
          close={closeEditor}
        >
          <DocumentForm
            key={editing?.id || "new"}
            projects={projects}
            database={database}
            editing={editing}
            upload={upload}
            error={error}
            setError={setError}
            save={async (event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              const file = data.get("file") as File | null;
              const url = String(data.get("url") || "").trim();
              if (url) {
                try {
                  if (!["https:", "http:"].includes(new URL(url).protocol))
                    throw Error();
                } catch {
                  setError("Informe um link http ou https válido.");
                  return;
                }
              }
              let fileData = editing?.fileData;
              if (file?.size) {
                if (file.size > 2 * 1024 * 1024) {
                  setError(
                    "O limite é de 2 MB por arquivo. Para arquivos maiores, registre um link.",
                  );
                  return;
                }
                try {
                  fileData = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve(String(reader.result));
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                  });
                } catch {
                  setError("Não foi possível ler o arquivo.");
                  return;
                }
              }
              if (upload && !file?.size && !editing) {
                setError("Selecione um arquivo.");
                return;
              }
              const details = {
                title: String(data.get("title")).trim(),
                category: String(data.get("category")),
                moduleId: String(data.get("module")) || undefined,
                type: String(data.get("type")),
                version: String(data.get("version")),
                status: String(data.get("status")) as Attachment["status"],
                approvalStatus: String(
                  data.get("approval"),
                ) as Attachment["approvalStatus"],
                createdBy: String(data.get("owner")),
                fileData,
                fileName: file?.size ? file.name : editing?.fileName,
                mimeType: file?.size ? file.type : editing?.mimeType,
                size: file?.size || editing?.size,
                url: url || undefined,
              };
              const ok = editing
                ? await actions.updateDocument(editing.id, details)
                : await actions.addDocument(
                    String(data.get("project")),
                    details.title,
                    details.url,
                    details,
                  );
              if (ok) {
                closeEditor();
              } else setError("Não foi possível salvar o documento.");
            }}
          />
          {editing && (
            <div className="os-action-row">
              <button className="os-button" onClick={() => download(editing)}>
                <Download size={16} />
                {editing.fileData
                  ? "Baixar arquivo"
                  : editing.url
                    ? "Abrir link"
                    : "Exportar registro"}
              </button>
              {editing.url && (
                <a
                  className="os-button"
                  href={editing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={15} />
                  Link externo
                </a>
              )}
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
function DocumentForm({
  projects,
  database,
  editing,
  upload,
  error,
  setError,
  save,
}: {
  projects: PageProps["projects"];
  database: PageProps["database"];
  editing: Attachment | null;
  upload: boolean;
  error: string;
  setError: (s: string) => void;
  save: (e: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form className="os-record-form" onSubmit={save}>
      <label>
        Nome do documento
        <input
          name="title"
          required
          maxLength={180}
          defaultValue={editing?.title}
          placeholder="Ex.: Briefing técnico.pdf"
        />
      </label>
      <label>
        Projeto
        <Select
          label="Projeto"
          name="project"
          defaultValue={editing?.projectId}
          disabled={!!editing}
          options={projects.map((p) => ({ value: p.id, label: p.name }))}
        />
      </label>
      <label>
        Pasta
        <Select
          label="Pasta"
          name="category"
          defaultValue={editing?.category || categories[1]}
          options={categories.slice(1).map((c) => ({ value: c, label: c }))}
        />
      </label>
      <label>
        Módulo
        <Select
          label="Módulo"
          name="module"
          defaultValue={editing?.moduleId || ""}
          options={[
            { value: "", label: "Sem módulo" },
            ...modules
              .filter((m) => projects.some((p) => p.moduleIds.includes(m.id)))
              .map((m) => ({ value: m.id, label: m.name })),
          ]}
        />
      </label>
      <label>
        Tipo
        <Select
          label="Tipo"
          name="type"
          defaultValue={editing?.type || "PDF"}
          options={[
            ...new Set([
              "PDF",
              "DOCX",
              "XLSX",
              "PPTX",
              "Link",
              "Registro",
              editing?.type || "PDF",
            ]),
          ].map((t) => ({ value: t, label: t }))}
        />
      </label>
      <div className="os-date-pair">
        <label>
          Versão
          <input
            name="version"
            required
            defaultValue={editing?.version || "1.0"}
          />
        </label>
        <label>
          Status
          <Select
            label="Status"
            name="status"
            defaultValue={editing?.status || "draft"}
            options={Object.entries(states).map(([v, l]) => ({
              value: v,
              label: l,
            }))}
          />
        </label>
      </div>
      <label>
        Aprovação
        <Select
          label="Aprovação"
          name="approval"
          defaultValue={editing?.approvalStatus || "pending"}
          options={Object.entries(approvalLabels).map(([value, label]) => ({
            value: value,
            label: label,
          }))}
        />
      </label>
      <label>
        Responsável
        <Select
          label="Responsável"
          name="owner"
          defaultValue={editing?.createdBy ?? database.users[0]?.id}
          options={database.users
            .filter((u) =>
              projects.some(
                (p) => p.memberIds.includes(u.id) || p.ownerId === u.id,
              ),
            )
            .map((u) => ({ value: u.id, label: u.name }))}
        />
      </label>
      <label>
        Link externo
        <input name="url" defaultValue={editing?.url} placeholder="https://…" />
      </label>
      <label>
        {editing
          ? "Substituir arquivo"
          : "Arquivo (até 2 MB, salvo neste navegador)"}
        <input
          name="file"
          type="file"
          required={upload && !editing}
          onChange={() => setError("")}
        />
      </label>
      {error && (
        <p role="alert" className="os-validation">
          {error}
        </p>
      )}
      <button className="os-button primary">
        {editing ? "Salvar alterações" : "Salvar documento"}
      </button>
    </form>
  );
}
