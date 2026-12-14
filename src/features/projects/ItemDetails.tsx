import { useEffect, useRef, useState, lazy, Suspense } from "react";
const NotesPreview = lazy(() => import("./NotesPreview"));
import { Button } from "../../components/ui/button";
import { priorities, statuses, uid, type Item } from "./model";

export function ItemDetails({
  item,
  edit,
  disabled,
}: {
  item: Item;
  edit: (change: (item: Item) => void) => void;
  disabled: boolean;
}) {
  const title = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      title.current?.focus();
      title.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [preview, setPreview] = useState(false),
    [copied, setCopied] = useState("");
  return (
    <section className="box detail-editor">
      <h3>Detalhes do item</h3>
      <fieldset disabled={disabled}>
        <label>
          Título do item
          <input
            ref={title}
            value={item.title}
            onChange={(e) =>
              edit((i) => {
                i.title = e.target.value;
              })
            }
          />
        </label>
        <div className="fields">
          <label>
            Status do item
            <select
              value={item.status}
              onChange={(e) =>
                edit((i) => {
                  i.status = e.target.value as Item["status"];
                })
              }
            >
              {Object.entries(statuses).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Prioridade
            <select
              value={item.priority}
              onChange={(e) =>
                edit((i) => {
                  i.priority = e.target.value as Item["priority"];
                })
              }
            >
              {Object.entries(priorities).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Tags (separadas por vírgula)
          <input
            value={item.tags.join(",")}
            onChange={(e) =>
              edit((i) => {
                i.tags = e.target.value.split(",");
              })
            }
            onBlur={() => {
              const clean = item.tags.map((t) => t.trim()).filter(Boolean);
              if (clean.join(",") !== item.tags.join(","))
                edit((i) => {
                  i.tags = clean;
                });
            }}
          />
        </label>
      </fieldset>
      <div className="line">
        <h3>Notas Markdown</h3>
        <button className="text-action" onClick={() => setPreview(!preview)}>
          {preview ? "Editar texto" : "Pré-visualizar"}
        </button>
      </div>
      {preview ? (
        <div className="md">
          <Suspense fallback="Carregando prévia…">
            <NotesPreview text={item.notes} />
          </Suspense>
        </div>
      ) : (
        <textarea
          aria-label="Notas Markdown"
          disabled={disabled}
          value={item.notes}
          onChange={(e) =>
            edit((i) => {
              i.notes = e.target.value;
            })
          }
        />
      )}
      <h3>Comandos registrados</h3>
      {item.commands.map((cmd, idx) => (
        <div className="command" key={cmd.id}>
          {(["label", "language", "code", "output"] as const).map((k, j) => (
            <label key={k}>
              {["Rótulo", "Linguagem", "Comando", "Saída"][j]}
              <textarea
                rows={j < 2 ? 1 : 2}
                disabled={disabled}
                value={cmd[k] ?? ""}
                onChange={(e) =>
                  edit((i) => {
                    i.commands[idx][k] = e.target.value;
                  })
                }
              />
            </label>
          ))}
          <button
            className="text-action"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(cmd.code);
                setCopied("Comando copiado.");
              } catch {
                setCopied("Selecione e copie o texto do comando.");
              }
            }}
          >
            Copiar
          </button>
          <button
            className="text-action"
            disabled={disabled}
            onClick={() =>
              edit((i) => {
                i.commands.splice(idx, 1);
              })
            }
          >
            Remover comando
          </button>
        </div>
      ))}
      {copied && <small role="status">{copied}</small>}
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() =>
          edit((i) => {
            i.commands.push({
              id: uid(),
              language: "text",
              label: "",
              code: "",
              output: "",
            });
          })
        }
      >
        Adicionar comando
      </Button>
    </section>
  );
}
