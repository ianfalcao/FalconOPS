import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Save,
  Images,
  Flag,
  Search as SearchIcon,
  BriefcaseBusiness,
  ChartColumn,
  FileText,
  Archive,
} from "lucide-react";
import { Button } from "../../components/ui/button";
import {
  newItem,
  newSection,
  message,
  phases,
  priorities,
  progress,
  statuses,
  uid,
  type Project,
  type Section,
} from "./model";
import type { Opened, Projects } from "./storage";
import { useDocument } from "./useDocument";
import { ItemDetails } from "./ItemDetails";
import { Metadata } from "./Metadata";

import { Search } from "../search/Search";
import type { Target } from "../search/index";
import { Counts } from "../findings/Counts";
import { Findings } from "../findings/Findings";
import { newFinding, insertFinding } from "../findings/model";
import { Gallery } from "../evidence/Gallery";
import { EvidenceContext } from "../evidence/context";

import { ReportSettings } from "../report/ReportSettings";

const destinations = [
  ["Checklist", ClipboardList],
  ["Evidências", Images],
  ["Achados", Flag],
  ["Busca", SearchIcon],
  ["Engajamento", BriefcaseBusiness],
  ["Dashboard", ChartColumn],
  ["Relatório", FileText],
  ["Arquivo", Archive],
] as const;

function move<T extends { order: number }>(
  array: T[],
  index: number,
  delta: number,
) {
  const to = index + delta;
  if (to < 0 || to >= array.length) return;
  const [value] = array.splice(index, 1);
  array.splice(to, 0, value);
  array.forEach((v, i) => (v.order = i));
}
function unlink(p: Project, ids: string[]) {
  for (const f of p.findings)
    f.itemIds = f.itemIds.filter((id) => !ids.includes(id));
}
export function Editor({
  session,
  storage,
  onClosed,
}: {
  session: Opened;
  storage: Projects;
  onClosed: () => void;
}) {
  const {
    doc,
    trackImport,
    edit,
    status,
    flush,
    error: saveError,
    restored,
    undo,
    canUndo,
    canRedo,
  } = useDocument(storage, session);
  const [previewRequest, requestPreview] = useState(0);
  const [evidenceId, setEvidenceId] = useState("");
  const [findingId, setFindingId] = useState("");
  const [tab, setTab] = useState("Checklist"),
    [sectionId, setSectionId] = useState(doc.sections[0]?.id ?? ""),
    [itemId, setItemId] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(
      session.recovered ? "Última versão válida recuperada do backup." : "",
    );
  const [confirm, setConfirm] = useState(""),
    [typed, setTyped] = useState(""),
    [backups, setBackups] = useState<string[]>([]),
    [backup, setBackup] = useState(""),
    [filter, setFilter] = useState("");
  const section =
      doc.sections.find((s) => s.id === sectionId) ?? doc.sections[0],
    item = section?.items.find((i) => i.id === itemId);
  const items = doc.sections.flatMap((s) => s.items),
    pct = progress(items),
    locked = busy || session.readOnly;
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
  function modify(change: (s: Section) => void) {
    if (section)
      edit((p) => {
        const s = p.sections.find((x) => x.id === section.id);
        if (s) change(s);
      });
  }
  async function close() {
    await flush();
    await storage.close(session.key);
    onClosed();
  }
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        if (!busy && !confirm) {
          setTab("Relatório");
          requestPreview((n) => n + 1);
        }
        return;
      }
      if (!busy && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setConfirm("");
        setTab("Busca");
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void flush().catch(() => {});
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [flush, busy, confirm]);
  async function changeTab(t: string) {
    setConfirm("");
    setTab(t);
    if (t === "Arquivo") {
      await flush();
      const names = await storage.backups(session.key);
      setBackups(names);
      setBackup(names[0] ?? "");
    }
  }
  function openResult(t: Target) {
    setConfirm("");
    setFilter("");
    if (t.kind === "item") {
      setTab("Checklist");
      setSectionId(t.section);
      setItemId(t.id);
    }
    if (t.kind === "finding") {
      setTab("Achados");
      setFindingId(t.id);
    }
    if (t.kind === "evidence") {
      setTab("Evidências");
      setEvidenceId(t.id);
    }
    if (t.kind === "scope") setTab("Engajamento");
  }
  function request(kind: string) {
    setConfirm(kind);
    setTyped("");
  }
  const deleteMessage =
    confirm === "project"
      ? "Excluir este engajamento?"
      : confirm === "section"
        ? "Excluir a seção e seus itens?"
        : confirm === "item"
          ? "Excluir o item selecionado?"
          : "Restaurar a versão selecionada?";
  return (
    <EvidenceContext.Provider
      value={{
        doc,
        edit,
        files: storage.files,
        projectKey: session.key,
        locked,
        runImport: (action) => run(() => trackImport(action())),
      }}
    >
      <div className="projects editor">
        <button
          className="text-action"
          disabled={busy}
          onClick={() => run(close)}
        >
          <ArrowLeft size={15} />
          Engajamentos
        </button>
        <div className="project-head">
          <div>
            <small>
              {doc.meta.client} · {phases[doc.meta.status]}
            </small>
            <h1>{doc.meta.name}</h1>
          </div>
          <div className="save-state" role="status">
            <Check size={15} />
            {status}
            <Button
              disabled={locked}
              variant="outline"
              onClick={() => run(flush)}
            >
              <Save size={14} />
              Salvar
            </Button>
          </div>
        </div>
        {(error || saveError) && (
          <p className="error" role="alert">
            {error || saveError}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <div className="editor-layout">
          <nav className="tabs" aria-label="Documento">
            {destinations.map(([t, Icon]) => (
              <button
                disabled={busy}
                key={t}
                aria-current={tab === t ? "page" : undefined}
                onClick={() => run(() => changeTab(t))}
              >
                <Icon size={17} aria-hidden="true" /> {t}
              </button>
            ))}
          </nav>
          <div className="document-page">
            {confirm && (
              <div
                className="box confirmation"
                role="group"
                aria-label="Confirmação"
              >
                <h3>{deleteMessage}</h3>
                {confirm === "project" && (
                  <label>
                    Digite o nome do projeto para confirmar
                    <input
                      value={typed}
                      onChange={(e) => setTyped(e.target.value)}
                      autoFocus
                    />
                  </label>
                )}
                <div className="actions">
                  <Button
                    disabled={
                      locked ||
                      (confirm === "project" && typed !== doc.meta.name)
                    }
                    onClick={() =>
                      run(async () => {
                        if (confirm === "project") {
                          await flush();
                          await storage.remove(session.key, typed);
                          onClosed();
                          return;
                        }
                        if (confirm === "restore") {
                          await flush();
                          restored(await storage.restore(session.key, backup));
                          setBackups(await storage.backups(session.key));
                          setNotice("Backup restaurado.");
                        }
                        if (confirm === "item" && item && section)
                          edit((p) => {
                            const s = p.sections.find(
                              (s) => s.id === section.id,
                            )!;
                            s.items = s.items.filter((i) => i.id !== item.id);
                            unlink(p, [item.id]);
                          });
                        if (confirm === "section" && section)
                          edit((p) => {
                            p.sections = p.sections.filter(
                              (s) => s.id !== section.id,
                            );
                            unlink(
                              p,
                              section.items.map((i) => i.id),
                            );
                          });
                        setConfirm("");
                      })
                    }
                  >
                    Confirmar
                  </Button>
                  <Button variant="outline" onClick={() => setConfirm("")}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}
            <fieldset disabled={busy || !!confirm} className="tab-content">
              {tab === "Checklist" && (
                <>
                  <div className="doc-summary">
                    <ClipboardList size={18} />
                    <span>
                      {doc.sections.length} seções · {items.length} itens
                    </span>
                    <progress value={pct} max={100} />
                    <b>{pct}%</b>
                    <div className="history">
                      <button
                        className="text-action"
                        disabled={!canUndo || locked}
                        onClick={() => undo()}
                      >
                        Desfazer
                      </button>
                      <button
                        className="text-action"
                        disabled={!canRedo || locked}
                        onClick={() => undo(true)}
                      >
                        Refazer
                      </button>
                    </div>
                  </div>
                  <div className="outline">
                    <aside>
                      <div className="panel-label">Seções</div>
                      <div className="section-links">
                        {doc.sections.map((s) => (
                          <button
                            key={s.id}
                            aria-current={
                              section?.id === s.id ? "true" : undefined
                            }
                            onClick={() => {
                              setSectionId(s.id);
                              setItemId("");
                              setFilter("");
                            }}
                          >
                            <span>{s.title || "Sem título"}</span>
                            <small>{progress(s.items)}%</small>
                          </button>
                        ))}
                      </div>
                      <button
                        disabled={locked}
                        className="text-action pad"
                        onClick={() => {
                          const s = newSection(
                            "Nova seção",
                            doc.sections.length,
                          );
                          edit((p) => p.sections.push(s));
                          setSectionId(s.id);
                          setItemId("");
                        }}
                      >
                        + Nova seção
                      </button>
                    </aside>
                    <div>
                      {section ? (
                        <div className="box">
                          <div className="section-title">
                            <label>
                              Seção selecionada
                              <input
                                aria-label="Título da seção"
                                disabled={locked}
                                value={section.title}
                                onChange={(e) =>
                                  modify((s) => {
                                    s.title = e.target.value;
                                  })
                                }
                              />
                            </label>
                          </div>
                          <div className="tools">
                            <button
                              onClick={() =>
                                modify((s) => {
                                  s.collapsed = !s.collapsed;
                                })
                              }
                              disabled={locked}
                            >
                              {section.collapsed ? "Expandir" : "Recolher"}
                            </button>
                            {[-1, 1].map((d) => (
                              <button
                                key={d}
                                disabled={
                                  locked ||
                                  !doc.sections[
                                    doc.sections.indexOf(section) + d
                                  ]
                                }
                                onClick={() =>
                                  edit((p) =>
                                    move(
                                      p.sections,
                                      p.sections.findIndex(
                                        (s) => s.id === section.id,
                                      ),
                                      d,
                                    ),
                                  )
                                }
                              >
                                {d < 0 ? "Subir seção" : "Descer seção"}
                              </button>
                            ))}
                            <button
                              disabled={locked}
                              onClick={() => request("section")}
                            >
                              Excluir seção
                            </button>
                          </div>
                          {(!section.collapsed || session.readOnly) && (
                            <>
                              <label className="query">
                                Filtrar itens
                                <input
                                  type="search"
                                  value={filter}
                                  onChange={(e) => setFilter(e.target.value)}
                                  placeholder="Título, status, prioridade ou tag"
                                />
                              </label>
                              <div className="items">
                                {section.items
                                  .filter((i) =>
                                    [
                                      i.title,
                                      statuses[i.status],
                                      priorities[i.priority],
                                      ...i.tags,
                                    ]
                                      .join(" ")
                                      .toLocaleLowerCase()
                                      .includes(filter.toLocaleLowerCase()),
                                  )
                                  .map((i) => (
                                    <button
                                      key={i.id}
                                      aria-current={
                                        item?.id === i.id ? "true" : undefined
                                      }
                                      onClick={() => setItemId(i.id)}
                                    >
                                      <span>{i.title || "Sem título"}</span>
                                      <small>{statuses[i.status]}</small>
                                    </button>
                                  ))}
                              </div>
                            </>
                          )}
                          <button
                            className="text-action"
                            disabled={locked}
                            onClick={() => {
                              const i = newItem(
                                "Novo item",
                                section.items.length,
                              );
                              modify((s) => {
                                s.items.push(i);
                                s.collapsed = false;
                              });
                              setFilter("");
                              setItemId(i.id);
                            }}
                          >
                            + Adicionar item
                          </button>
                        </div>
                      ) : (
                        <div className="box empty">
                          <h2>Checklist em branco</h2>
                          <p>Adicione uma seção para criar o primeiro item.</p>
                        </div>
                      )}
                      {item && section && (
                        <>
                          <ItemDetails
                            key={item.id}
                            item={item}
                            disabled={locked}
                            edit={(change) =>
                              modify((s) =>
                                change(s.items.find((i) => i.id === item.id)!),
                              )
                            }
                          />
                          <div className="tools">
                            <button
                              disabled={locked}
                              onClick={() => {
                                const f = newFinding(item);
                                edit((p) => insertFinding(p, f));
                                setFindingId(f.id);
                                setTab("Achados");
                              }}
                            >
                              Criar achado a partir deste item
                            </button>
                            {doc.findings
                              .filter((f) => f.itemIds.includes(item.id))
                              .map((f) => (
                                <button
                                  key={f.id}
                                  onClick={() => {
                                    setFindingId(f.id);
                                    setTab("Achados");
                                  }}
                                >
                                  {f.title}
                                </button>
                              ))}
                          </div>
                          <Gallery
                            owner={{
                              ids: item.evidenceIds,
                              links: (p) =>
                                p.sections
                                  .find((s) => s.id === section.id)!
                                  .items.find((i) => i.id === item.id)!
                                  .evidenceIds,
                              insert: (p, text) => {
                                p.sections
                                  .find((s) => s.id === section.id)!
                                  .items.find((i) => i.id === item.id)!.notes +=
                                  "\n\n" + text;
                              },
                            }}
                          />
                          <div className="tools">
                            <button
                              disabled={locked}
                              onClick={() =>
                                modify((s) => {
                                  const copy = structuredClone(item);
                                  copy.id = uid();
                                  copy.title += " (cópia)";
                                  copy.commands.forEach((c) => (c.id = uid()));
                                  copy.findingIds = [];
                                  copy.evidenceIds = [];
                                  copy.order = s.items.length;
                                  s.items.push(copy);
                                  setItemId(copy.id);
                                })
                              }
                            >
                              Duplicar item
                            </button>
                            {[-1, 1].map((d) => (
                              <button
                                key={d}
                                disabled={
                                  locked ||
                                  !section.items[
                                    section.items.indexOf(item) + d
                                  ]
                                }
                                onClick={() =>
                                  modify((s) =>
                                    move(
                                      s.items,
                                      s.items.findIndex(
                                        (i) => i.id === item.id,
                                      ),
                                      d,
                                    ),
                                  )
                                }
                              >
                                {d < 0 ? "Subir item" : "Descer item"}
                              </button>
                            ))}
                            <button
                              disabled={locked}
                              onClick={() => request("item")}
                            >
                              Excluir item
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
              {tab === "Engajamento" && (
                <Metadata
                  doc={doc}
                  disabled={locked}
                  onApply={(meta, scope) => {
                    edit((p) => {
                      p.meta = meta;
                      p.scope = scope;
                    });
                  }}
                />
              )}
              {tab === "Achados" && (
                <Findings selected={findingId} select={setFindingId} />
              )}
              {tab === "Evidências" && <Gallery focusId={evidenceId} />}
              {tab === "Busca" && <Search open={openResult} />}
              {tab === "Relatório" && (
                <ReportSettings
                  previewRequest={previewRequest}
                  consumeRequest={() => requestPreview(0)}
                  flush={flush}
                  run={run}
                />
              )}
              {tab === "Dashboard" && (
                <div className="box">
                  <h2>Progresso global · {pct}%</h2>
                  <progress value={pct} max={100} />
                  <div className="metrics">
                    {Object.entries(statuses).map(([k, v]) => (
                      <div key={k}>
                        <b>{items.filter((i) => i.status === k).length}</b>
                        <small>{v}</small>
                      </div>
                    ))}
                  </div>
                  <Counts
                    findings={doc.findings}
                    evidenceCount={doc.evidence.length}
                  />
                  <h3>Progresso por seção</h3>
                  {doc.sections.map((s) => (
                    <div className="line" key={s.id}>
                      {s.title}
                      <b>{progress(s.items)}%</b>
                    </div>
                  ))}
                </div>
              )}
              {tab === "Arquivo" && (
                <div className="box">
                  <h2>Arquivo do projeto</h2>
                  <div className="actions">
                    {storage.exportFile && (
                      <Button
                        variant="outline"
                        onClick={() =>
                          run(async () => {
                            await flush();
                            if (await storage.exportFile!(session.key))
                              setNotice("Pacote exportado.");
                          })
                        }
                      >
                        Exportar .falconops
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(async () => {
                          await flush();
                          await storage.duplicate(session.key);
                          setNotice("Cópia criada na lista de engajamentos.");
                        })
                      }
                    >
                      Duplicar projeto
                    </Button>
                    <Button
                      disabled={locked}
                      variant="outline"
                      onClick={() =>
                        edit((p) => {
                          p.meta.archived = !p.meta.archived;
                        })
                      }
                    >
                      {doc.meta.archived ? "Desarquivar" : "Arquivar"}
                    </Button>
                  </div>
                  <h3>Backups</h3>
                  {backups.length ? (
                    <>
                      <label>
                        Versão anterior
                        <select
                          value={backup}
                          onChange={(e) => setBackup(e.target.value)}
                        >
                          {backups.map((n) => (
                            <option key={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        className="text-action"
                        disabled={locked}
                        onClick={() => request("restore")}
                      >
                        Restaurar backup
                      </button>
                    </>
                  ) : (
                    <p>O primeiro backup aparece após salvar uma alteração.</p>
                  )}
                  <div className="actions">
                    <Button
                      variant="outline"
                      disabled={locked}
                      onClick={() => request("project")}
                    >
                      Excluir engajamento
                    </Button>
                  </div>
                </div>
              )}
            </fieldset>
          </div>
        </div>
      </div>
    </EvidenceContext.Provider>
  );
}
