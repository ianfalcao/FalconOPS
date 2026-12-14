import { useNotifications } from "../../components/ui/Notifications";
import { Confirmation } from "../../components/ui/Confirmation";
import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/button";
import { message, type Project } from "../projects/model";
import { useEvidence } from "./context";
import { Picture } from "./Picture";
import {
  evidenceTypes,
  reference,
  removeReferences,
  type Evidence,
} from "./model";

export interface EvidenceOwner {
  ids: string[];
  links: (p: Project) => string[];
  insert?: (p: Project, text: string) => void;
}
function erase(p: Project, id: string) {
  p.evidence = p.evidence.filter((e) => e.id !== id);
  for (const s of p.sections) {
    for (const i of s.items) {
      i.evidenceIds = i.evidenceIds.filter((v) => v !== id);
      i.notes = removeReferences(i.notes, id);
    }
    s.blocks = s.blocks.map((b) => {
      if (!b || typeof b !== "object") return b;
      if ("evidenceId" in b && b.evidenceId === id)
        return {
          id: "id" in b ? b.id : crypto.randomUUID(),
          type: "markdown",
          content: "[Evidência removida]",
        };
      if ("content" in b && typeof b.content === "string")
        return { ...b, content: removeReferences(b.content, id) };
      return b;
    });
  }
  for (const f of p.findings) {
    f.evidenceIds = f.evidenceIds.filter((v) => v !== id);
    for (const k of ["description", "impact", "recommendation"] as const)
      f[k] = removeReferences(f[k], id);
  }
}
export function Gallery({
  owner,
  focusId,
}: {
  owner?: EvidenceOwner;
  focusId?: string;
}) {
  const { doc, edit, files, projectKey, locked, runImport } = useEvidence();
  const notify = useNotifications();
  const [selected, setSelected] = useState(""),
    [deleting, setDeleting] = useState<string[]>([]),
    [marked, setMarked] = useState<string[]>([]),
    [view, setView] = useState(""),
    [zoom, setZoom] = useState(false),
    [existing, setExisting] = useState(""),
    [query, setQuery] = useState(""),
    [reportOnly, setReportOnly] = useState(false);
  const [batch, setBatch] = useState<{ completed: number; total: number }>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (view && dialog.current && !dialog.current.open)
      dialog.current.showModal();
  }, [view]);
  const input = useRef<HTMLInputElement>(null);
  const limit = doc.evidenceLimitMiB ?? 25;
  const all = [...doc.evidence].sort((a, b) => a.order - b.order);
  const linked = owner ? all.filter((e) => owner.ids.includes(e.id)) : all;
  const shown = linked.filter(
    (e) =>
      (!reportOnly || e.includeInReport) &&
      [e.caption, e.name, e.source, e.createdAt]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query.toLocaleLowerCase()),
  );
  const chosen = linked.find((e) => e.id === selected),
    opened = doc.evidence.find((e) => e.id === view);
  useEffect(() => {
    if (focusId) {
      setSelected(focusId);
      setQuery("");
      setReportOnly(false);
    }
  }, [focusId]);
  function patch(id: string, change: (e: Evidence) => void) {
    edit((p) => {
      const e = p.evidence.find((e) => e.id === id);
      if (e) change(e);
    });
  }
  function attach(stored: import("./model").Attachment, name: string) {
    const id = crypto.randomUUID();
    edit((p) => {
      p.evidence.push({
        ...stored,
        id,
        name,
        caption: name,
        includeInReport: true,
        order: p.evidence.reduce((n, e) => Math.max(n, e.order + 1), 0),
        createdAt: new Date().toISOString(),
      });
      owner?.links(p).push(id);
    });
    setSelected(id);
  }
  function nativePaste() {
    if (!locked && files.clipboard)
      void runImport(async () => {
        const a = await files.clipboard!(projectKey, limit);
        attach(a, "Print " + new Date().toLocaleTimeString("pt-BR") + ".png");
        notify({ text: "Imagem importada." });
      });
  }
  async function add(incoming: File[]) {
    if (locked || !incoming.length) return;
    await runImport(async () => {
      const total = incoming.length;
      try {
        for (const [completed, file] of incoming.entries()) {
          setBatch({ completed, total });
          try {
            if (file.size > limit * 1024 * 1024)
              throw new Error(
                "Use um arquivo de até " +
                  limit +
                  " MiB ou ajuste o limite na aba Evidências.",
              );
            const stored = await files.store(projectKey, file, limit);
            attach(stored, file.name);
          } catch (error) {
            throw new Error(
              "Importação interrompida em " +
                file.name +
                ". " +
                completed +
                " de " +
                total +
                " arquivos importados. " +
                message(error),
            );
          }
        }
        notify({
          text:
            total === 1
              ? "Evidência importada."
              : total + " evidências importadas.",
        });
      } finally {
        setBatch(undefined);
      }
    });
  }
  function reorder(id: string, other: string) {
    edit((p) => {
      const list = [...p.evidence].sort((a, b) => a.order - b.order);
      const from = list.findIndex((e) => e.id === id),
        to = list.findIndex((e) => e.id === other);
      if (from < 0 || to < 0) return;
      list.splice(to, 0, list.splice(from, 1)[0]);
      list.forEach((e, i) => (e.order = i));
    });
  }
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (locked || event.defaultPrevented) return;
      const pasted = Array.from(event.clipboardData?.files ?? []).filter((f) =>
        f.type.startsWith("image/"),
      );
      if (pasted.length) {
        event.preventDefault();
        void add(pasted);
      } else if (
        files.clipboard &&
        !event.clipboardData?.getData("text/plain") &&
        !event.clipboardData?.getData("text/html")
      ) {
        event.preventDefault();
        nativePaste();
      }
    };
    const hotkey = (e: KeyboardEvent) => {
      if (
        files.clipboard &&
        !locked &&
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "v"
      ) {
        e.preventDefault();
        nativePaste();
      }
    };
    window.addEventListener("keydown", hotkey);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", hotkey);
      window.removeEventListener("paste", paste);
    };
  });
  const alternatives = all.filter((e) => !owner?.ids.includes(e.id));
  return (
    <section
      className="box evidence-gallery"
      aria-label="Galeria de evidências"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        void add(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="line">
        <h3>
          Evidências {owner ? "vinculadas" : "do projeto"} ({linked.length})
        </h3>
        <Button
          disabled={locked}
          variant="outline"
          onClick={() => input.current?.click()}
        >
          Adicionar arquivos
        </Button>
        {files.clipboard && (
          <Button disabled={locked} variant="outline" onClick={nativePaste}>
            Colar print
          </Button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        hidden
        multiple
        accept={evidenceTypes}
        aria-label="Selecionar evidências"
        disabled={locked}
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {batch && (
        <div role="status" className="line">
          Importando arquivo {batch.completed + 1} de {batch.total}
          <progress
            aria-label="Importação de evidências"
            value={batch.completed}
            max={batch.total}
          />
        </div>
      )}
      <p>
        Cole um print ou solte arquivos aqui. Limite de {limit} MiB por arquivo.
      </p>
      {doc.evidence.reduce((sum, e) => sum + e.size, 0) > 100 * 1024 * 1024 && (
        <p>As evidências deste projeto somam mais de 100 MiB.</p>
      )}
      {!owner && (
        <label>
          Limite por arquivo (MiB)
          <input
            type="number"
            min="1"
            max="128"
            disabled={locked}
            defaultValue={limit}
            onBlur={(e) => {
              const n = e.target.valueAsNumber;
              if (Number.isInteger(n) && n >= 1 && n <= 128)
                edit((p) => {
                  p.evidenceLimitMiB = n;
                });
              else e.target.value = String(limit);
            }}
          />
        </label>
      )}
      {owner && alternatives.length > 0 && (
        <div className="attach-existing">
          <label>
            Vincular evidência existente
            <select
              disabled={locked}
              value={existing}
              onChange={(e) => setExisting(e.target.value)}
            >
              <option value="">Selecione</option>
              {alternatives.map((e) => (
                <option value={e.id} key={e.id}>
                  {e.caption}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="outline"
            disabled={locked || !alternatives.some((e) => e.id === existing)}
            onClick={() => {
              edit((p) => owner.links(p).push(existing));
              setSelected(existing);
              setExisting("");
            }}
          >
            Vincular
          </Button>
        </div>
      )}
      {linked.length > 0 && (
        <>
          <label>
            Filtrar galeria
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Legenda, ferramenta ou data"
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={reportOnly}
              onChange={(e) => setReportOnly(e.target.checked)}
            />
            Somente incluídas no relatório
          </label>
        </>
      )}
      {marked.length > 0 && (
        <div className="tools">
          <span>{marked.length} selecionada(s)</span>
          {[true, false].map((include) => (
            <button
              key={String(include)}
              disabled={locked}
              onClick={() => {
                edit((p) => {
                  for (const e of p.evidence)
                    if (marked.includes(e.id)) e.includeInReport = include;
                });
                setMarked([]);
              }}
            >
              {include
                ? "Incluir selecionadas no relatório"
                : "Retirar selecionadas do relatório"}
            </button>
          ))}
          <button disabled={locked} onClick={() => setDeleting(marked)}>
            Excluir selecionadas
          </button>
          <button onClick={() => setMarked([])}>Limpar seleção</button>
        </div>
      )}
      {linked.length > 0 && !shown.length && (
        <div className="line">
          <p role="status">Nenhuma evidência corresponde aos filtros.</p>
          <button
            className="text-action"
            onClick={() => {
              setQuery("");
              setReportOnly(false);
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
      <div className="evidence-grid">
        {shown.map((e) => (
          <div key={e.id}>
            <button
              key={e.id}
              aria-pressed={selected === e.id}
              draggable={!locked}
              onDragStart={(event) =>
                event.dataTransfer.setData(
                  "application/x-falconops-evidence",
                  e.id,
                )
              }
              onDragOver={(ev) => ev.preventDefault()}
              onDrop={(ev) => {
                const id = ev.dataTransfer.getData(
                  "application/x-falconops-evidence",
                );
                if (id && !locked) {
                  ev.preventDefault();
                  ev.stopPropagation();
                  reorder(id, e.id);
                }
              }}
              onClick={() => setSelected(e.id)}
            >
              <Picture e={e} />
              <span>{e.caption || e.name}</span>
            </button>
            <label className="check">
              <input
                type="checkbox"
                disabled={locked}
                checked={marked.includes(e.id)}
                onChange={(ev) =>
                  setMarked(
                    ev.target.checked
                      ? [...marked, e.id]
                      : marked.filter((id) => id !== e.id),
                  )
                }
              />
              Selecionar
            </label>
          </div>
        ))}
      </div>
      {chosen && (
        <div className="evidence-detail">
          <fieldset disabled={locked}>
            <div className="fields">
              <label>
                Legenda
                <input
                  value={chosen.caption}
                  onChange={(e) =>
                    patch(chosen.id, (a) => {
                      a.caption = e.target.value;
                    })
                  }
                />
              </label>
              <label>
                Ferramenta de origem
                <input
                  value={chosen.source ?? ""}
                  onChange={(e) =>
                    patch(chosen.id, (a) => {
                      a.source = e.target.value;
                    })
                  }
                />
              </label>
              <label>
                Comando de origem
                <input
                  value={chosen.command ?? ""}
                  onChange={(e) =>
                    patch(chosen.id, (a) => {
                      a.command = e.target.value;
                    })
                  }
                />
              </label>
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={chosen.includeInReport}
                onChange={(e) =>
                  patch(chosen.id, (a) => {
                    a.includeInReport = e.target.checked;
                  })
                }
              />
              Incluir no relatório
            </label>
          </fieldset>
          <p>
            {chosen.mime} · {chosen.size.toLocaleString("pt-BR")} bytes ·{" "}
            {chosen.createdAt
              ? new Date(chosen.createdAt).toLocaleString("pt-BR")
              : "Data não registrada"}
          </p>
          <small>
            SHA-256 <code>{chosen.sha256}</code>
          </small>
          <div className="tools">
            {files.openOriginal && (
              <button
                onClick={() =>
                  runImport(() => files.openOriginal!(projectKey, chosen.file))
                }
              >
                Abrir original no sistema
              </button>
            )}
            {chosen.mime.startsWith("image/") && (
              <button
                onClick={() => {
                  setView(chosen.id);
                  setZoom(false);
                }}
              >
                Ampliar
              </button>
            )}
            {owner?.insert && (
              <button
                disabled={locked}
                onClick={() => edit((p) => owner.insert!(p, reference(chosen)))}
              >
                Inserir nas notas
              </button>
            )}
            {[-1, 1].map((d) => {
              const other = all[all.findIndex((e) => e.id === chosen.id) + d];
              return (
                <button
                  key={d}
                  disabled={locked || !other}
                  onClick={() => reorder(chosen.id, other.id)}
                >
                  {d < 0 ? "Antecipar" : "Adiar"} no relatório
                </button>
              );
            })}
            {owner && (
              <button
                disabled={locked}
                onClick={() =>
                  edit((p) => {
                    const ids = owner.links(p);
                    const i = ids.indexOf(chosen.id);
                    if (i >= 0) ids.splice(i, 1);
                  })
                }
              >
                Desvincular
              </button>
            )}
            <button disabled={locked} onClick={() => setDeleting([chosen.id])}>
              Excluir evidência
            </button>
          </div>
        </div>
      )}
      {deleting.length > 0 && (
        <Confirmation
          title={"Excluir evidências do projeto (" + deleting.length + ")?"}
          disabled={locked}
          action="Confirmar exclusão"
          onCancel={() => setDeleting([])}
          onConfirm={() => {
            edit((p) => deleting.forEach((id) => erase(p, id)));
            setMarked((ids) => ids.filter((id) => !deleting.includes(id)));
            setDeleting([]);
          }}
        >
          <p>
            Os vínculos serão removidos e as referências nas notas serão
            substituídas.
          </p>
        </Confirmation>
      )}
      {opened && (
        <dialog
          ref={dialog}
          onCancel={() => setView("")}
          className="lightbox"
          aria-label="Visualizar evidência"
          onKeyDown={(e) => {
            if (e.key === "Escape") setView("");
          }}
        >
          <div className="tools">
            <button autoFocus onClick={() => setView("")}>
              Fechar
            </button>
            <button onClick={() => setZoom(!zoom)}>
              {zoom ? "Ajustar" : "Zoom"}
            </button>
            {[-1, 1].map((d) => {
              const images = shown.filter((e) => e.mime.startsWith("image/"));
              const next =
                images[images.findIndex((e) => e.id === opened.id) + d];
              return (
                <button
                  key={d}
                  disabled={!next}
                  onClick={() => setView(next.id)}
                >
                  {d < 0 ? "Anterior" : "Próxima"}
                </button>
              );
            })}
          </div>
          <div className={zoom ? "zoomed" : ""}>
            <Picture e={opened} full />
          </div>
          <p>{opened.caption}</p>
        </dialog>
      )}
    </section>
  );
}
