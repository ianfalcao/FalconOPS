import { useState, lazy, Suspense } from "react";
import { z } from "zod";
import { Confirmation } from "../../components/ui/Confirmation";
import { Picture } from "../evidence/Picture";
import { useEvidence } from "../evidence/context";
import { command, uid, type Section } from "./model";
import { CommandPalette } from "./CommandPalette";

const NotesPreview = lazy(() => import("./NotesPreview"));
const labels = {
  markdown: "Nota",
  callout: "Destaque",
  command: "Comando",
  table: "Tabela",
  evidence: "Evidência",
  divider: "Divisor",
};
const id = z.string();
const blockSchema = z.discriminatedUnion("type", [
  z.looseObject({ id, type: z.literal("markdown"), content: z.string() }),
  z.looseObject({
    id,
    type: z.literal("callout"),
    tone: z.enum(["info", "warn", "tip"]),
    content: z.string(),
  }),
  z.looseObject({ id, type: z.literal("command"), command }),
  z.looseObject({
    id,
    type: z.literal("table"),
    columns: z.array(z.string()),
    rows: z.array(z.array(z.string())),
  }),
  z.looseObject({ id, type: z.literal("evidence"), evidenceId: z.string() }),
  z.looseObject({ id, type: z.literal("divider") }),
]);
type Block = z.infer<typeof blockSchema>;

function newBlock(type: Block["type"]): Block {
  const id = uid();
  switch (type) {
    case "markdown":
      return { id, type, content: "" };
    case "callout":
      return { id, type, tone: "info", content: "" };
    case "command":
      return {
        id,
        type,
        command: {
          id: uid(),
          label: "",
          language: "text",
          code: "",
          output: "",
        },
      };
    case "table":
      return { id, type, columns: ["Campo", "Valor"], rows: [["", ""]] };
    case "evidence":
      return { id, type, evidenceId: "" };
    case "divider":
      return { id, type };
  }
}

function BlockFields({
  block,
  update,
}: {
  block: Block;
  update: (next: Block) => void;
}) {
  const { doc } = useEvidence();
  const [preview, setPreview] = useState(false);
  switch (block.type) {
    case "divider":
      return <hr />;
    case "markdown":
    case "callout":
      return (
        <>
          {block.type === "callout" && (
            <label>
              Tipo de destaque
              <select
                value={block.tone}
                onChange={(event) =>
                  update({
                    ...block,
                    tone: event.target.value as typeof block.tone,
                  })
                }
              >
                <option value="info">Informação</option>
                <option value="warn">Atenção</option>
                <option value="tip">Dica</option>
              </select>
            </label>
          )}
          {preview ? (
            <div className="md">
              <Suspense fallback="Carregando…">
                <NotesPreview text={block.content} />
              </Suspense>
            </div>
          ) : (
            <label>
              {labels[block.type]} da seção
              <textarea
                value={block.content}
                onChange={(e) => update({ ...block, content: e.target.value })}
              />
            </label>
          )}
          <button className="text-action" onClick={() => setPreview(!preview)}>
            {preview ? "Editar bloco" : "Visualizar bloco"}
          </button>
        </>
      );
    case "command":
      return (
        <>
          {(["label", "language", "code", "output"] as const).map((key, i) => (
            <label key={key}>
              {["Rótulo", "Linguagem", "Comando", "Saída"][i]}
              <textarea
                rows={2}
                value={block.command[key] ?? ""}
                onChange={(e) =>
                  update({
                    ...block,
                    command: { ...block.command, [key]: e.target.value },
                  })
                }
              />
            </label>
          ))}
        </>
      );
    case "table":
      return (
        <>
          <div className="block-table">
            <table>
              <tbody>
                {[block.columns, ...block.rows].map((row, i) => (
                  <tr key={i}>
                    {row.map((value, j) => (
                      <td key={j}>
                        <input
                          aria-label={
                            i
                              ? "Linha " + i + ", coluna " + (j + 1)
                              : "Cabeçalho " + (j + 1)
                          }
                          value={value}
                          onChange={(e) => {
                            const next = structuredClone(block);
                            const cells =
                              i === 0 ? next.columns : next.rows[i - 1];
                            cells[j] = e.target.value;
                            update(next);
                          }}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="tools">
            <button
              onClick={() =>
                update({
                  ...block,
                  rows: [...block.rows, block.columns.map(() => "")],
                })
              }
            >
              Adicionar linha
            </button>
            <button
              onClick={() =>
                update({
                  ...block,
                  columns: [...block.columns, ""],
                  rows: block.rows.map((row) => [...row, ""]),
                })
              }
            >
              Adicionar coluna
            </button>
          </div>
        </>
      );
    case "evidence": {
      const selected = doc.evidence.find((e) => e.id === block.evidenceId);
      return (
        <>
          {doc.evidence.length ? (
            <label>
              Evidência da seção
              <select
                value={block.evidenceId}
                onChange={(e) =>
                  update({ ...block, evidenceId: e.target.value })
                }
              >
                <option value="">Selecione uma evidência</option>
                {doc.evidence.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.caption}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p>
              Adicione um arquivo na aba Evidências para vinculá-lo à seção.
            </p>
          )}
          {selected && <Picture e={selected} />}
        </>
      );
    }
  }
}

export function SectionBlocks({
  section,
  modify,
  addItem,
  open,
  close,
}: {
  section: Section;
  modify: (change: (s: Section) => void) => void;
  addItem: () => void;
  open: boolean;
  close: () => void;
}) {
  const { locked } = useEvidence();
  const [deleting, setDeleting] = useState<string>();
  function insert(type: Block["type"]) {
    const block = newBlock(type);
    modify((s) => s.blocks.push(block));
    requestAnimationFrame(() =>
      document
        .getElementById("block-" + block.id)
        ?.querySelector<HTMLElement>("textarea,input,select,button")
        ?.focus(),
    );
  }
  return (
    <>
      {open && (
        <CommandPalette
          title="Inserir na seção"
          close={close}
          commands={[
            { label: "Item", execute: addItem },
            ...Object.entries(labels).map(([type, label]) => ({
              label,
              execute: () => insert(type as Block["type"]),
            })),
          ]}
        />
      )}
      {section.blocks.map((raw, index) => {
        const parsed = blockSchema.safeParse(raw);
        if (!parsed.success)
          return <p key={index}>Bloco incompatível com esta versão.</p>;
        const block = parsed.data;
        return (
          <fieldset
            key={block.id}
            className="command"
            id={"block-" + block.id}
            disabled={locked}
          >
            <legend>{labels[block.type]}</legend>
            <BlockFields
              block={block}
              update={(next) =>
                modify((s) => {
                  s.blocks[index] = next;
                })
              }
            />
            <button
              className="text-action"
              onClick={() => setDeleting(block.id)}
            >
              Excluir bloco
            </button>
            {deleting === block.id && (
              <Confirmation
                title="Excluir este bloco?"
                onCancel={() => setDeleting(undefined)}
                onConfirm={() => {
                  modify((s) => s.blocks.splice(index, 1));
                  setDeleting(undefined);
                }}
              />
            )}
          </fieldset>
        );
      })}
    </>
  );
}
