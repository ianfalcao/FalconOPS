import { Confirmation } from "../../components/ui/Confirmation";
import { useState, lazy, Suspense } from "react";
import { Button } from "../../components/ui/button";
import { useEvidence } from "../evidence/context";
import { Gallery } from "../evidence/Gallery";
import {
  findingStatuses,
  insertFinding,
  newFinding,
  removeFinding,
  reportOrder,
  severities,
  type Finding,
} from "./model";

const NotesPreview = lazy(() => import("../projects/NotesPreview"));
export function Findings({
  selected,
  select,
}: {
  selected: string;
  select: (id: string) => void;
}) {
  const { doc, edit, locked } = useEvidence();
  const [preview, setPreview] = useState(false);
  const [severity, setSeverity] = useState(""),
    [status, setStatus] = useState(""),
    [sort, setSort] = useState("severity"),
    [deleting, setDeleting] = useState("");
  const f = doc.findings.find((x) => x.id === selected),
    order = reportOrder(doc);
  const visible = doc.findings.filter(
    (x) =>
      (!severity || x.severity === severity) &&
      (!status || x.status === status),
  );
  const ranks = Object.keys(severities);
  visible.sort((a, b) =>
    sort === "severity"
      ? ranks.indexOf(a.severity) - ranks.indexOf(b.severity) ||
        a.title.localeCompare(b.title)
      : sort === "report"
        ? order.indexOf(a.id) - order.indexOf(b.id)
        : a.title.localeCompare(b.title),
  );
  function patch(change: (draft: Finding) => void) {
    edit((p) => {
      const draft = p.findings.find((x) => x.id === selected)!;
      change(draft);
      draft.updatedAt = new Date().toISOString();
    });
  }
  function create(f: Finding) {
    edit((p) => insertFinding(p, f));
    setSeverity("");
    setStatus("");
    select(f.id);
  }
  return (
    <div className="findings">
      <div className="line">
        <h2>Achados ({doc.findings.length})</h2>
        <Button disabled={locked} onClick={() => create(newFinding())}>
          Novo achado
        </Button>
      </div>
      <div className="fields">
        <label>
          Filtrar severidade
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="">Todas</option>
            {Object.entries(severities).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Filtrar status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(findingStatuses).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ordenar achados
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="severity">Severidade</option>
            <option value="title">Título</option>
            <option value="report">Ordem do relatório</option>
          </select>
        </label>
      </div>
      {visible.length ? (
        <table className="findings-table">
          <thead>
            <tr>
              <th>Título</th>
              <th>Severidade</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((x) => (
              <tr key={x.id} aria-selected={x.id === selected}>
                <td>
                  <button
                    className="text-action"
                    onClick={() => {
                      select(x.id);
                      setDeleting("");
                    }}
                  >
                    {x.title || "Sem título"}
                  </button>
                </td>
                <td>
                  <span className="state-label" data-state={x.severity}>
                    {severities[x.severity]}
                  </span>
                </td>
                <td>{findingStatuses[x.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>
          {doc.findings.length
            ? "Nenhum achado corresponde aos filtros."
            : "Registre um achado ou crie um a partir do checklist."}
        </p>
      )}
      {f && (
        <>
          <section className="box">
            <fieldset disabled={locked}>
              <h3>Detalhes do achado</h3>
              <label>
                Título do achado
                <input
                  value={f.title}
                  onChange={(e) =>
                    patch((x) => {
                      x.title = e.target.value;
                    })
                  }
                />
              </label>
              <div className="fields">
                <label>
                  Severidade
                  <select
                    value={f.severity}
                    onChange={(e) =>
                      patch((x) => {
                        x.severity = e.target.value as Finding["severity"];
                      })
                    }
                  >
                    {Object.entries(severities).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Status do achado
                  <select
                    value={f.status}
                    onChange={(e) =>
                      patch((x) => {
                        x.status = e.target.value as Finding["status"];
                      })
                    }
                  >
                    {Object.entries(findingStatuses).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <h3>CVSS manual</h3>
              <div className="fields">
                <label>
                  Versão CVSS
                  <select
                    value={f.cvss?.version ?? ""}
                    onChange={(e) =>
                      patch((x) => {
                        if (!e.target.value) delete x.cvss;
                        else
                          x.cvss = {
                            ...x.cvss,
                            version: e.target.value as "3.1" | "4.0",
                          };
                      })
                    }
                  >
                    <option value="">Sem avaliação</option>
                    <option>3.1</option>
                    <option>4.0</option>
                  </select>
                </label>
                {f.cvss && (
                  <>
                    <label>
                      Score CVSS
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.1"
                        value={f.cvss.score ?? ""}
                        onChange={(e) => {
                          const n = e.target.valueAsNumber;
                          if (e.target.value === "" || (n >= 0 && n <= 10))
                            patch((x) => {
                              x.cvss!.score = Number.isNaN(n) ? undefined : n;
                            });
                        }}
                      />
                    </label>
                    <label>
                      Vetor CVSS
                      <input
                        value={f.cvss.vector ?? ""}
                        onChange={(e) =>
                          patch((x) => {
                            x.cvss!.vector = e.target.value;
                          })
                        }
                      />
                    </label>
                  </>
                )}
              </div>
              <div className="fields">
                {(
                  [
                    ["asset", "Ativo"],
                    ["url", "URL"],
                    ["path", "Caminho afetado"],
                  ] as const
                ).map(([k, v]) => (
                  <label key={k}>
                    {v}
                    <input
                      value={f[k] ?? ""}
                      onChange={(e) =>
                        patch((x) => {
                          x[k] = e.target.value;
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              {(
                [
                  ["description", "Descrição do achado"],
                  ["impact", "Impacto"],
                  ["recommendation", "Recomendação"],
                ] as const
              ).map(([k, v]) => (
                <label key={k}>
                  {v}
                  <textarea
                    value={f[k]}
                    onChange={(e) =>
                      patch((x) => {
                        x[k] = e.target.value;
                      })
                    }
                  />
                </label>
              ))}
              {(
                [
                  ["references", "Referências"],
                  ["cwe", "CWE"],
                  ["owasp", "OWASP"],
                ] as const
              ).map(([k, v]) => (
                <label key={k}>
                  {v} (uma por linha)
                  <textarea
                    value={f[k].join("\n")}
                    onChange={(e) =>
                      patch((x) => {
                        x[k] = e.target.value ? e.target.value.split("\n") : [];
                      })
                    }
                  />
                </label>
              ))}
              <details>
                <summary>Itens vinculados ({f.itemIds.length})</summary>
                <div className="link-items">
                  {doc.sections.map((s) => (
                    <div key={s.id}>
                      <strong>{s.title}</strong>
                      {s.items.map((i) => (
                        <label className="check" key={i.id}>
                          <input
                            type="checkbox"
                            checked={f.itemIds.includes(i.id)}
                            onChange={(e) =>
                              edit((p) => {
                                const other = p.sections
                                  .find((x) => x.id === s.id)!
                                  .items.find((x) => x.id === i.id)!;
                                const edited = p.findings.find(
                                  (x) => x.id === f.id,
                                )!;
                                edited.itemIds = edited.itemIds.filter(
                                  (id) => id !== i.id,
                                );
                                other.findingIds = other.findingIds.filter(
                                  (id) => id !== f.id,
                                );
                                if (e.target.checked) {
                                  edited.itemIds.push(i.id);
                                  other.findingIds.push(f.id);
                                }
                                edited.updatedAt = new Date().toISOString();
                              })
                            }
                          />
                          {i.title}
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </details>
              <div className="tools">
                <span>Posição no relatório: {order.indexOf(f.id) + 1}</span>
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    disabled={!order[order.indexOf(f.id) + d]}
                    onClick={() =>
                      edit((p) => {
                        const seq = reportOrder(p),
                          at = seq.indexOf(f.id);
                        seq.splice(at + d, 0, seq.splice(at, 1)[0]);
                        p.report.findingOrder = seq;
                      })
                    }
                  >
                    {d < 0 ? "Antecipar achado" : "Adiar achado"}
                  </button>
                ))}
              </div>
              <div className="tools">
                <button
                  onClick={() => {
                    const copy = structuredClone(f);
                    copy.id = crypto.randomUUID();
                    copy.title += " (cópia)";
                    copy.createdAt = copy.updatedAt = new Date().toISOString();
                    create(copy);
                  }}
                >
                  Duplicar achado
                </button>
                <button onClick={() => setDeleting(f.id)}>
                  Excluir achado
                </button>
              </div>
              {deleting === f.id && (
                <Confirmation
                  title="Excluir o achado e remover seus vínculos?"
                  disabled={locked}
                  action="Confirmar exclusão do achado"
                  onCancel={() => setDeleting("")}
                  onConfirm={() => {
                    edit((p) => removeFinding(p, f.id));
                    select("");
                    setDeleting("");
                  }}
                />
              )}
            </fieldset>
          </section>
          <div className="box">
            <button
              className="text-action"
              onClick={() => setPreview(!preview)}
            >
              {preview ? "Fechar prévia" : "Pré-visualizar descrição"}
            </button>
            {preview && (
              <div className="md">
                <Suspense fallback="Carregando…">
                  <NotesPreview text={f.description} />
                </Suspense>
              </div>
            )}
          </div>
          <Gallery
            key={f.id}
            owner={{
              ids: f.evidenceIds,
              insert: (p, text) => {
                const finding = p.findings.find((x) => x.id === f.id)!;
                finding.description += "\n\n" + text;
                finding.updatedAt = new Date().toISOString();
              },
              links: (p) => p.findings.find((x) => x.id === f.id)!.evidenceIds,
            }}
          />
        </>
      )}
    </div>
  );
}
