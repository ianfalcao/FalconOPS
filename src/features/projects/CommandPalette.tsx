import { useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import {
  categories,
  emptyFilters,
  indexProject,
  normalize,
  search,
  type Target,
} from "../search";
import type { Project } from "./model";

export interface Command {
  label: string;
  hint?: string;
  execute: () => void;
}

export function CommandPalette({
  project,
  title = "Paleta de comandos",
  commands,
  openResult,
  close,
}: {
  project?: Project;
  title?: string;
  commands: Command[];
  openResult?: (target: Target) => void;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const index = useMemo(
    () => (project ? indexProject(project) : []),
    [project],
  );
  const term = normalize(query.trim());
  const choices = commands.filter((command) =>
    normalize(command.label).includes(term),
  );
  if (term && openResult) {
    const matches = search(index, { ...emptyFilters, query });
    for (const result of matches.slice(0, 30)) {
      choices.push({
        label: result.title || "Sem título",
        hint: categories[result.target.kind],
        execute: () => openResult(result.target),
      });
    }
  }
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    dialog.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, query]);
  function choose(command: Command) {
    dialog.current?.close();
    close();
    command.execute();
  }
  return (
    <dialog
      ref={dialog}
      className="command-palette"
      aria-label={title}
      onCancel={close}
      onPaste={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <div className="line">
        <Search size={18} aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-label={project ? "Buscar ações e conteúdo" : title}
          aria-expanded="true"
          aria-controls="palette-options"
          aria-autocomplete="list"
          aria-activedescendant={
            choices.length ? "option-" + active : undefined
          }
          placeholder={project ? "Buscar ações e conteúdo do projeto" : title}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || !choices.length) return;
            if (event.key === "Enter") {
              event.preventDefault();
              choose(choices[active]);
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive((active + step + choices.length) % choices.length);
            }
          }}
        />
        <button
          className="text-action"
          aria-label="Fechar paleta"
          onClick={close}
        >
          <X size={20} />
        </button>
      </div>
      <ul id="palette-options" role="listbox" aria-label="Resultados">
        {choices.map((command, i) => (
          <li
            key={i}
            id={"option-" + i}
            role="option"
            aria-selected={i === active}
            onClick={() => choose(command)}
          >
            <span>{command.label}</span>
            <small>{command.hint}</small>
          </li>
        ))}
      </ul>
      {!choices.length && (
        <p role="status">Nenhum resultado. Tente outra palavra.</p>
      )}
      <p>↑ ↓ Navegar · Enter Abrir · Esc Fechar</p>
    </dialog>
  );
}
