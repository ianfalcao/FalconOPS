import type { Project } from "../projects/model";

export function ReportSettings({
  project,
  edit,
  disabled,
}: {
  project: Project;
  edit: (change: (draft: Project) => void) => void;
  disabled: boolean;
}) {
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
      <fieldset disabled={disabled}>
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
      </fieldset>
    </section>
  );
}
