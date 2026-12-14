import { version } from "../../package.json";
import { useNotifications } from "../components/ui/Notifications";
import { useEffect, useLayoutEffect, useState } from "react";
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
  Moon,
  Sun,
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

type Theme = "light" | "dark";
const themeKey = "falconops:theme";

function ThemeSwitch() {
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return localStorage.getItem(themeKey) === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#171c19" : "#f6f1e8");
  }, [theme]);

  function select(value: Theme) {
    setTheme(value);
    try {
      localStorage.setItem(themeKey, value);
    } catch {
      // A escolha continua válida nesta sessão quando o armazenamento está indisponível.
    }
  }

  return (
    <div className="theme-switch" role="group" aria-label="Tema">
      <button
        type="button"
        aria-pressed={theme === "light"}
        onClick={() => select("light")}
      >
        <Sun size={16} /> Claro
      </button>
      <button
        type="button"
        aria-pressed={theme === "dark"}
        onClick={() => select("dark")}
      >
        <Moon size={16} /> Escuro
      </button>
    </div>
  );
}

export function App({ adapter = storage }: { adapter?: StorageAdapter }) {
  const [vault, setVault] = useState<Vault | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  useNotifications(error);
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
          <ThemeSwitch />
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
            <section className="vault-panel" aria-labelledby="vault-title">
              <div className="vault-body">
                <div className="vault-copy">
                  <h1 id="vault-title">Vault local</h1>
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
                <div className="archive-art" aria-hidden="true">
                  <div className="archive-folder">
                    <div className="archive-sheet" />
                    <div className="archive-cover">
                      <img src="/falcon.svg" alt="" />
                    </div>
                  </div>
                </div>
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
            <section className="structure">
              <div className="structure-head">
                <h2>Estrutura de um engajamento</h2>
                <p>Cada projeto tem sua própria pasta dentro do vault.</p>
              </div>
              <ul>
                {files.map(({ name, detail, icon: Icon }) => (
                  <li key={name}>
                    <span className="file-icon">
                      <Icon size={20} />
                    </span>
                    <div>
                      <code>{name}</code>
                      <small>{detail}</small>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
      <footer>
        <div>
          <span>FalconOps</span>
          <code>v{version}</code>
        </div>
        <span>
          <HardDrive size={14} /> Armazenamento local
        </span>
      </footer>
    </div>
  );
}
