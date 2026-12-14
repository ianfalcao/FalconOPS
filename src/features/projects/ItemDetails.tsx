import { useEffect, useRef, useState, lazy, Suspense } from "react";
const NotesPreview = lazy(() => import("./NotesPreview"));
import { CommandPalette } from "./CommandPalette";
import { useEvidence } from "../evidence/context";
import { reference } from "../evidence/model";
import { Confirmation } from "../../components/ui/Confirmation";
import { Button } from "../../components/ui/button";
import { priorities, statuses, uid, type Item } from "./model";

export function ItemDetails({
  item,
  addItem,
  edit,
  disabled,
}: {
  item: Item;
  addItem: () => void;
  edit: (change: (item: Item) => void) => void;
  disabled: boolean;
}) {
  const { doc } = useEvidence();
  const notes = useRef<HTMLTextAreaElement>(null);
  const [menu, setMenu] = useState<"blocks" | "evidence">();
  const [removing, setRemoving] = useState<string>();
  function addCommand() {
    const id = uid();
    edit((i) =>
      i.commands.push({
        id,
        language: "text",
        label: "",
        code: "",
        output: "",
      }),
    );
    requestAnimationFrame(() =>
      document
        .getElementById("command-" + id)
        ?.querySelector("textarea")
        ?.focus(),
    );
  }
  function insert(text: string, evidenceId?: string) {
    const field = notes.current!;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    edit((draft) => {
      draft.notes = draft.notes.slice(0, start) + text + draft.notes.slice(end);
      if (evidenceId && !draft.evidenceIds.includes(evidenceId))
        draft.evidenceIds.push(evidenceId);
    });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + text.length, start + text.length);
    });
  }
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
          ref={notes}
          placeholder="Digite / no início de uma linha para inserir um bloco"
          onKeyDown={(e) => {
            if (
              e.key !== "/" ||
              e.nativeEvent.isComposing ||
              e.ctrlKey ||
              e.metaKey ||
              e.altKey ||
              disabled
            )
              return;
            const before = item.notes.slice(0, e.currentTarget.selectionStart);
            if (before && !before.endsWith("\n")) return;
            e.preventDefault();
            setMenu("blocks");
          }}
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
      {menu === "blocks" && (
        <CommandPalette
          title="Inserir no item"
          close={() => setMenu(undefined)}
          commands={[
            { label: "Item", execute: addItem },
            { label: "Nota", execute: () => insert("**Nota** ") },
            { label: "Comando", execute: addCommand },
            {
              label: "Tabela",
              execute: () =>
                insert("| Campo | Valor |\n| --- | --- |\n|  |  |\n"),
            },
            { label: "Destaque", execute: () => insert("> **Atenção** ") },
            { label: "Evidência", execute: () => setMenu("evidence") },
            { label: "Divisor", execute: () => insert("\n---\n\n") },
            { label: "Barra literal", execute: () => insert("/") },
          ]}
        />
      )}
      {menu === "evidence" && (
        <CommandPalette
          key="evidence"
          title="Inserir evidência"
          close={() => setMenu(undefined)}
          commands={
            doc.evidence.length
              ? doc.evidence.map((e) => ({
                  label: e.caption || e.name || "Anexo",
                  execute: () => insert(reference(e), e.id),
                }))
              : [
                  {
                    label: "Adicionar arquivos à galeria",
                    execute: () =>
                      document
                        .querySelector<HTMLInputElement>(
                          ".evidence-gallery input[type=file]",
                        )
                        ?.click(),
                  },
                ]
          }
        />
      )}
      <h3>Comandos registrados</h3>
      {item.commands.map((cmd, idx) => (
        <div className="command" id={"command-" + cmd.id} key={cmd.id}>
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
            onClick={() => setRemoving(cmd.id)}
          >
            Remover comando
          </button>
          {removing === cmd.id && (
            <Confirmation
              title="Remover este comando?"
              onCancel={() => setRemoving(undefined)}
              onConfirm={() => {
                edit((i) => i.commands.splice(idx, 1));
                setRemoving(undefined);
              }}
            />
          )}
        </div>
      ))}
      {copied && <small role="status">{copied}</small>}
      <Button variant="outline" disabled={disabled} onClick={addCommand}>
        Adicionar comando
      </Button>
    </section>
  );
}
