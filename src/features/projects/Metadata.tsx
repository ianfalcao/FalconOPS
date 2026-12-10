import { kinds, phases, uid, type Project } from "./model";

export function Metadata({
  doc,
  onApply,
  disabled,
}: {
  doc: Project;
  onApply: (meta: Project["meta"], scope: Project["scope"]) => void;
  disabled: boolean;
}) {
  const { meta, scope } = doc;
  const setMeta = (next: Project["meta"]) => onApply(next, scope);
  const setScope = (next: Project["scope"]) => onApply(meta, next);
  const scopeFields = {
    domains: "Domínios",
    ips: "IPs e CIDRs",
    urls: "URLs",
    apps: "Aplicações",
    exclusions: "Exclusões",
  } as const;
  return (
    <div className="box">
      <fieldset disabled={disabled}>
        <h2>Dados do engajamento</h2>
        <div className="fields">
          <label>
            Nome do projeto
            <input
              required
              pattern=".*\S.*"
              value={meta.name}
              onChange={(e) => setMeta({ ...meta, name: e.target.value })}
            />
          </label>
          <label>
            Cliente
            <input
              required
              value={meta.client}
              onChange={(e) => setMeta({ ...meta, client: e.target.value })}
            />
          </label>
          <label>
            Tipo
            <select
              value={meta.type}
              onChange={(e) =>
                setMeta({ ...meta, type: e.target.value as typeof meta.type })
              }
            >
              {Object.entries(kinds).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Status do projeto
            <select
              value={meta.status}
              onChange={(e) =>
                setMeta({
                  ...meta,
                  status: e.target.value as typeof meta.status,
                })
              }
            >
              {Object.entries(phases).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Início
            <input
              type="date"
              max={meta.endDate}
              value={meta.startDate ?? ""}
              onChange={(e) => setMeta({ ...meta, startDate: e.target.value })}
            />
          </label>
          <label>
            Término
            <input
              type="date"
              min={meta.startDate}
              value={meta.endDate ?? ""}
              onChange={(e) => setMeta({ ...meta, endDate: e.target.value })}
            />
          </label>
        </div>
        <label>
          Descrição
          <textarea
            value={meta.description ?? ""}
            onChange={(e) => setMeta({ ...meta, description: e.target.value })}
          />
        </label>
        <label>
          Tags do projeto
          <input
            value={meta.tags.join(",")}
            onChange={(e) =>
              setMeta({ ...meta, tags: e.target.value.split(",") })
            }
          />
        </label>
        <h3>Escopo</h3>
        <p>Use uma linha por entrada.</p>
        <div className="fields">
          {(Object.keys(scopeFields) as (keyof typeof scopeFields)[]).map(
            (k) => (
              <label key={k}>
                {scopeFields[k]}
                <textarea
                  value={scope[k].join("\n")}
                  onChange={(e) =>
                    setScope({ ...scope, [k]: e.target.value.split("\n") })
                  }
                />
              </label>
            ),
          )}
        </div>
        <label>
          Observações do escopo
          <textarea
            value={scope.notes}
            onChange={(e) => setScope({ ...scope, notes: e.target.value })}
          />
        </label>
        <details>
          <summary>Credenciais ({scope.credentials.length})</summary>
          <p>
            As senhas ficam em texto plano no projeto, nos backups e no pacote
            exportado.
          </p>
          {scope.credentials.map((c, i) => (
            <div className="fields" key={c.id}>
              {(["label", "username", "password"] as const).map((k, j) => (
                <label key={k}>
                  {["Identificação", "Usuário", "Senha"][j]}
                  <input
                    type={k === "password" ? "password" : "text"}
                    value={c[k] ?? ""}
                    onChange={(e) =>
                      setScope({
                        ...scope,
                        credentials: scope.credentials.map((v, n) =>
                          n === i ? { ...v, [k]: e.target.value } : v,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <button
                type="button"
                className="text-action"
                onClick={() =>
                  setScope({
                    ...scope,
                    credentials: scope.credentials.filter((v) => v.id !== c.id),
                  })
                }
              >
                Remover credencial
              </button>
            </div>
          ))}
          <button
            className="text-action"
            type="button"
            onClick={() =>
              setScope({
                ...scope,
                credentials: [...scope.credentials, { id: uid(), label: "" }],
              })
            }
          >
            Adicionar credencial
          </button>
        </details>
      </fieldset>
    </div>
  );
}
