import { useNotifications } from "../../components/ui/Notifications";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { Button } from "../../components/ui/button";
import { useEvidence } from "../evidence/context";
import { compose, markdown, sections, selectedSections } from "./engine";
import type { Project } from "../projects/model";

const Preview = lazy(() => import("./Preview"));

export function ReportSettings({
  previewRequest,
  consumeRequest,
  flush,
  run,
}: {
  previewRequest: number;
  consumeRequest: () => void;
  flush: () => Promise<void>;
  run: (action: () => Promise<void>) => Promise<void>;
}) {
  const { doc: project, files, projectKey, locked, edit } = useEvidence();
  const [preview, setPreview] = useState<{
    source: Project;
    file: Blob;
    md: string;
  }>();
  const [notice, setNotice] = useState("");
  useNotifications("", notice);
  const selected = selectedSections(project.report);
  const current = preview?.source === project ? preview : undefined;
  const desktop = isTauri();

  const generate = useCallback(async () => {
    setPreview(undefined);
    setNotice("");
    const report = compose(project);
    const md = markdown(report);
    const { generatePdf } = await import("./pdf");
    const file = await generatePdf(report, (e) =>
      files.read(projectKey, e.file),
    );
    setPreview({ source: project, file, md });
  }, [project, files, projectKey]);

  useEffect(() => {
    if (previewRequest) {
      consumeRequest();
      void run(generate);
    }
  }, [previewRequest, consumeRequest, run, generate]);

  async function save(format: "md" | "pdf") {
    if (!current) return;
    setNotice("");
    await flush();
    const bytes =
      format === "pdf"
        ? await current.file.arrayBuffer()
        : new TextEncoder().encode(current.md).buffer;
    await invoke("report_save", bytes, {
      headers: {
        "x-project": encodeURIComponent(projectKey),
        "x-format": format,
      },
    });
    setNotice("Arquivo salvo em report/report." + format);
  }
  function field(key: string, fallback = "") {
    const stored = project.report[key];
    return {
      value: typeof stored === "string" ? stored : fallback,
      onChange: (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
      ) => {
        const value = event.currentTarget.value;
        edit((draft) => {
          draft.report[key] = value;
        });
      },
    };
  }

  return (
    <section className="box">
      <h2>Configurações do relatório</h2>
      <fieldset disabled={locked}>
        <div className="fields">
          <label>
            Título do relatório
            <input {...field("title", project.meta.name)} />
          </label>
          <label>
            Autor
            <input {...field("author")} />
          </label>
          <label>
            Classificação
            <input {...field("classification", "Confidencial")} />
          </label>
        </div>
        <label>
          Resumo executivo
          <textarea rows={4} {...field("executiveSummary")} />
        </label>
        <label>
          Metodologia
          <textarea rows={4} {...field("methodology")} />
        </label>
        <label>
          Considerações finais
          <textarea {...field("conclusion")} />
        </label>
        <h3>Seções incluídas</h3>
        <div className="fields">
          {Object.entries(sections).map(([key, label]) => {
            const checked = selected.includes(key);
            return (
              <label key={key} className="check">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={checked && selected.length === 1}
                  onChange={() =>
                    edit((draft) => {
                      draft.report.includeSections = checked
                        ? selected.filter((item) => item !== key)
                        : [...selected, key];
                      if (key === "evidence")
                        draft.report.includeEvidence = !checked;
                    })
                  }
                />
                {label}
              </label>
            );
          })}
        </div>
      </fieldset>
      {!project.findings.length && <p>Nenhum achado registrado.</p>}
      {(!selected.includes("evidence") ||
        !project.evidence.some((e) => e.includeInReport)) && (
        <p>Nenhuma evidência selecionada para o relatório.</p>
      )}
      <div className="actions" role="group" aria-label="Prévia e exportação">
        <Button onClick={() => run(generate)}>Pré-visualizar relatório</Button>
        {current && desktop && (
          <>
            <Button
              autoFocus
              variant="outline"
              disabled={locked}
              onClick={() => run(() => save("md"))}
            >
              Exportar Markdown
            </Button>
            <Button disabled={locked} onClick={() => run(() => save("pdf"))}>
              Exportar PDF
            </Button>
          </>
        )}
      </div>
      {!desktop && (
        <p>
          A exportação para a pasta do projeto está disponível no aplicativo
          desktop.
        </p>
      )}
      {current && notice && <p role="status">{notice}</p>}
      {current && (
        <Suspense fallback={<p>Carregando prévia…</p>}>
          <Preview file={current.file} />
        </Suspense>
      )}
    </section>
  );
}
