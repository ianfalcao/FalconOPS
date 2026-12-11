import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  FolderOpen,
  Plus,
  Upload,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import { createProject, kinds, message, phases, type Kind } from "./model";
import { Editor } from "./Editor";
import type { Opened, Projects, Summary } from "./storage";

export function ProjectArea({
  storage,
  path,
  back,
}: {
  storage: Projects;
  path: string;
  back: () => void;
}) {
  const [rows, setRows] = useState<Summary[]>([]),
    [session, setSession] = useState<Opened | null>(null);
  const [form, setForm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [query, setQuery] = useState("");
  const lastKey = "falconops:last-project:" + path;
  const [last, setLast] = useState(() =>
    storage.importFile ? localStorage.getItem(lastKey) : null,
  );
  const refresh = useCallback(
    async () => setRows(await storage.list()),
    [storage],
  );
  useEffect(() => {
    void refresh().catch((e) => setError(message(e)));
  }, [refresh]);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  async function open(key: string) {
    const opened = await storage.open(key);
    setSession(opened);
    setLast(opened.project.id);
    if (storage.importFile) localStorage.setItem(lastKey, opened.project.id);
    setForm(false);
  }
  if (session)
    return (
      <Editor
        key={session.key}
        session={session}
        storage={storage}
        onClosed={() => {
          setSession(null);
          void refresh().catch((e) => setError(message(e)));
        }}
      />
    );
  const visible = rows.filter((r) =>
    (r.name + " " + r.client)
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );
  return (
    <div className="projects">
      <button className="text-action" onClick={back} disabled={busy}>
        <ArrowLeft size={15} /> Vault local
      </button>
      <div className="project-head">
        <div>
          <h1>Engajamentos</h1>
          <p>
            <FolderOpen size={15} /> {path}
          </p>
        </div>
        <div className="actions">
          {storage.importFile && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const key = await storage.importFile!();
                  if (key) {
                    await refresh();
                    await open(key);
                  }
                })
              }
            >
              <Upload size={15} />
              Importar .falconops
            </Button>
          )}
          <Button disabled={busy} onClick={() => setForm(true)}>
            <Plus size={16} />
            Novo engajamento
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {form && (
        <form
          className="project-form box"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void run(async () => {
              const doc = createProject(
                String(data.get("name")),
                String(data.get("client")),
                data.get("type") as Kind,
              );
              const key = await storage.create(doc);
              await refresh();
              await open(key);
            });
          }}
        >
          <h2>Novo engajamento</h2>
          <div className="fields">
            <label>
              Nome do projeto
              <input
                name="name"
                autoFocus
                required
                pattern=".*\S.*"
                placeholder="Ex. Auditoria do portal"
              />
            </label>
            <label>
              Cliente
              <input name="client" required pattern=".*\S.*" />
            </label>
            <label>
              Template
              <select name="type">
                {Object.entries(kinds).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="actions">
            <Button type="submit" disabled={busy}>
              Criar e abrir
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setForm(false)}
              disabled={busy}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}
      {rows.length > 0 && (
        <label className="query">
          Buscar engajamento
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome ou cliente"
          />
        </label>
      )}
      <div className="project-list project-shelf">
        {visible.map((row) => (
          <button
            key={row.key}
            disabled={busy}
            onClick={() => run(() => open(row.key))}
          >
            <span className="dossier-symbol">
              <FolderOpen size={24} />
            </span>
            <span className="dossier-name">
              <b>{row.name}</b>
              <small>
                {row.client}
                {row.id && row.id === last ? " · Último aberto" : ""}
              </small>
            </span>
            {row.progress !== undefined && (
              <span className="card-progress">
                <progress
                  value={row.progress}
                  max={100}
                  aria-label="Progresso do engajamento"
                />
                {row.progress}%
              </span>
            )}
            <span className="dossier-status">
              {row.problem
                ? "Verificar documento"
                : row.archived
                  ? "Arquivado"
                  : phases[row.status]}{" "}
              <ArrowUpRight size={16} />
            </span>
          </button>
        ))}
      </div>
      {!visible.length && !form && (
        <div className="box empty">
          <FolderOpen />
          <h2>
            {rows.length ? "Nenhum resultado" : "Seu primeiro engajamento"}
          </h2>
          <p>
            {rows.length
              ? "Ajuste a busca por nome ou cliente."
              : "Crie um projeto para definir o escopo e começar seu checklist."}
          </p>
        </div>
      )}
    </div>
  );
}
