import { useMemo, useState } from "react";
import { useEvidence } from "../evidence/context";
import { findingStatuses, severities } from "../findings/model";
import { statuses } from "../projects/model";
import {
  categories,
  emptyFilters,
  indexProject,
  search,
  type Target,
} from "./index";
export function Search({
  open,
  initialAsset = "",
}: {
  open: (t: Target) => void;
  initialAsset?: string;
}) {
  const { doc } = useEvidence(),
    index = useMemo(() => indexProject(doc), [doc]);
  const [filters, set] = useState(emptyFilters),
    [count, limit] = useState(50),
    [asset, showAsset] = useState(initialAsset);
  const results = useMemo(() => search(index, filters), [index, filters]);
  const tags = useMemo(
    () => [...new Set(index.flatMap((e) => e.tags))].filter(Boolean).sort(),
    [index],
  );
  const detail = index.find(
    (e) => e.target.kind === "asset" && e.target.id === asset,
  );
  function field(k: keyof typeof filters, v: string) {
    set({ ...filters, [k]: v });
    limit(50);
    showAsset("");
  }
  return (
    <section className="box">
      <h2>Busca no engajamento</h2>
      <label>
        Buscar no projeto
        <input
          autoFocus
          type="search"
          value={filters.query}
          onChange={(e) => field("query", e.target.value)}
          placeholder="Notas, comandos, achados, ativos e evidências"
        />
      </label>
      <div className="fields">
        <label>
          Tipo de resultado
          <select
            value={filters.kind}
            onChange={(e) => field("kind", e.target.value)}
          >
            <option value="">Todos</option>
            {Object.entries(categories).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Seção da busca
          <select
            value={filters.section}
            onChange={(e) => field("section", e.target.value)}
          >
            <option value="">Todas</option>
            {doc.sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Status da busca
          <select
            value={filters.status}
            onChange={(e) => field("status", e.target.value)}
          >
            <option value="">Todos</option>
            {[
              ["Item", statuses, "item"],
              ["Achado", findingStatuses, "finding"],
            ].map(([label, values, prefix]) => (
              <optgroup key={String(label)} label={String(label)}>
                {Object.entries(values).map(([k, v]) => (
                  <option key={k} value={prefix + ":" + k}>
                    {v}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <label>
          Severidade da busca
          <select
            value={filters.severity}
            onChange={(e) => field("severity", e.target.value)}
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
          Tag da busca
          <select
            value={filters.tag}
            onChange={(e) => field("tag", e.target.value)}
          >
            <option value="">Todas</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
      </div>
      <p role="status">
        {results.length
          ? results.length + " resultado(s)"
          : "Nenhum resultado. Ajuste a busca ou os filtros."}
      </p>
      {!results.length && (
        <button
          className="text-action"
          onClick={() => {
            set(emptyFilters);
            limit(50);
            showAsset("");
          }}
        >
          Limpar busca e filtros
        </button>
      )}
      {detail && (
        <div className="box">
          <h3>{detail.title}</h3>
          <p>{detail.detail}</p>
          <button className="text-action" onClick={() => showAsset("")}>
            Fechar detalhes
          </button>
        </div>
      )}
      <div className="project-list">
        {results.slice(0, count).map((e, i) => (
          <button
            key={e.target.kind + e.target.id + i}
            onClick={() =>
              e.target.kind === "asset"
                ? showAsset(e.target.id)
                : open(e.target)
            }
          >
            <span>
              <b>{e.title || "Sem título"}</b>
              <small>{e.detail}</small>
            </span>
            <span>{categories[e.target.kind]}</span>
          </button>
        ))}
      </div>
      {results.length > count && (
        <button className="text-action" onClick={() => limit(count + 50)}>
          Mostrar mais resultados
        </button>
      )}
    </section>
  );
}
