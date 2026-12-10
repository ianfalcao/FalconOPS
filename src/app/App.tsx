import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  HardDrive,
  Images,
  Layers3,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { storage, type StorageAdapter, type Vault } from "../lib/storage/vault";

import { ProjectArea } from "../features/projects/ProjectArea";
import { desktopProjects, memoryProjects } from "../features/projects/storage";

const files = [
  { name: "project.json", detail: "Documento do engajamento", icon: FileJson },
  { name: "evidence/", detail: "Arquivos de evidência", icon: Images },
  { name: "backups/", detail: "Versões anteriores", icon: Layers3 },
  { name: "report/", detail: "Relatórios exportados", icon: FileText },
];

export function App({ adapter = storage }: { adapter?: StorageAdapter }) {
  const [vault, setVault] = useState<Vault | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState(false);
  const [demoProjects] = useState(memoryProjects);
  const preview = adapter.mode === "preview";

  useEffect(() => {
    let current = true;
    adapter
      .readVault()
      .then((value) => {
        if (current) setVault(value);
      })
      .catch(() => {
        if (current)
          setError(
            "Falha ao ler a configuração. Tente novamente ou escolha outra pasta.",
          );
      })
      .finally(() => {
        if (current) setBusy(false);
      });
    return () => {
      current = false;
    };
  }, [adapter]);

  async function access(pick: boolean) {
    setBusy(true);
    setError("");
    try {
      const result = await (pick ? adapter.pickVault() : adapter.readVault());
      if (result || !pick) setVault(result);
    } catch (cause) {
      setError(
        typeof cause === "string"
          ? cause
          : "Falha ao acessar o vault. Verifique as permissões da pasta e tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <header className="top">
        <div className="top-inner">
          <div className="brand">
            <img src="/falcon.svg" alt="" width="40" height="40" />
            <span>
              Falcon<span className="amber">Ops</span>
            </span>
          </div>
          <span className="tagline">do recon ao relatório</span>
          <span className="mode">
            <i />
            {preview ? "Prévia no navegador" : "Modo local"}
          </span>
        </div>
      </header>
      <main>
        {projects && vault?.accessible ? (
          <ProjectArea
            path={vault.path}
            storage={preview ? demoProjects : desktopProjects}
            back={() => setProjects(false)}
          />
        ) : (
          <>
            <div className="crumb">
              <HardDrive size={16} /> Área de trabalho <span>/</span>{" "}
              <strong>Vault</strong>
            </div>
            <div className="page-title">
              <h1>Vault local</h1>
              <p>
                A pasta que reúne seus engajamentos, evidências e relatórios.
              </p>
            </div>
            <div className="workspace">
              <section className="vault-panel">
                <div className="panel-label">
                  <HardDrive size={17} /> Armazenamento
                </div>
                <div className="vault-body">
                  <div className="folder-art" aria-hidden="true">
                    <div className="folder-drawing">
                      <i />
                      <b />
                      <span>
                        <img src="/falcon.svg" alt="" />
                      </span>
                    </div>
                  </div>
                  <h2>
                    {vault
                      ? vault.accessible
                        ? "Vault conectado"
                        : "Pasta indisponível"
                      : "Escolha seu vault"}
                  </h2>
                  <p>
                    {vault
                      ? vault.accessible
                        ? "Sua área de trabalho está pronta nesta pasta."
                        : "Reconecte a unidade ou selecione outra pasta para continuar."
                      : "Selecione ou crie uma pasta no computador para guardar seus projetos."}
                  </p>
                  {vault && (
                    <code className="path">
                      <Folder size={16} />
                      {vault.path}
                    </code>
                  )}
                  <div className="actions">
                    {vault?.accessible && (
                      <Button disabled={busy} onClick={() => setProjects(true)}>
                        <FolderOpen size={17} /> Abrir engajamentos
                      </Button>
                    )}
                    <Button
                      variant={vault?.accessible ? "outline" : "default"}
                      disabled={busy}
                      onClick={() => access(true)}
                    >
                      <FolderOpen size={17} />
                      {preview
                        ? "Usar vault de demonstração"
                        : vault
                          ? "Trocar pasta"
                          : "Escolher pasta"}{" "}
                      <ArrowUpRight size={15} />
                    </Button>
                    {(vault || error) && (
                      <Button
                        disabled={busy}
                        variant="outline"
                        onClick={() => access(false)}
                      >
                        <RefreshCw size={15} />
                        Verificar acesso
                      </Button>
                    )}
                  </div>
                  {error && (
                    <p className="error" role="alert">
                      <CircleAlert size={17} />
                      {error}
                    </p>
                  )}
                </div>
                <div className="panel-foot" role="status">
                  {vault?.accessible ? (
                    <Check size={16} />
                  ) : (
                    <ShieldCheck size={16} />
                  )}
                  {busy
                    ? "Verificando acesso…"
                    : preview
                      ? "A demonstração usa apenas a memória desta aba."
                      : vault?.accessible
                        ? "Pasta salva para a próxima abertura."
                        : "Os dados ficam neste computador."}
                </div>
              </section>
              <aside>
                <div className="panel-label">
                  <Layers3 size={17} /> Organização
                </div>
                <div className="structure">
                  <h2>Estrutura de um engajamento</h2>
                  <p>Cada projeto tem sua própria pasta dentro do vault.</p>
                  <div className="tree-root">
                    <FolderOpen size={19} /> Engajamento/
                  </div>
                  <ul>
                    {files.map(({ name, detail, icon: Icon }) => (
                      <li key={name}>
                        <Icon size={18} />
                        <div>
                          <code>{name}</code>
                          <small>{detail}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
      <footer>
        <div>
          <span>FalconOps</span>
          <code>v0.1.0</code>
        </div>
        <span>
          <HardDrive size={14} /> Armazenamento local
        </span>
      </footer>
    </div>
  );
}
