import { invoke } from "@tauri-apps/api/core";
import { schema, uid, progress, type Project } from "./model";

import {
  nativeEvidence,
  previewEvidence,
  type EvidenceFiles,
} from "../evidence/storage";

export interface Summary {
  key: string;
  name: string;
  client: string;
  status: Project["meta"]["status"];
  archived: boolean;
  updatedAt: string;
  id?: string;
  progress?: number;
  problem?: string;
}
export interface Opened {
  key: string;
  project: Project;
  readOnly: boolean;
  recovered: boolean;
}
export interface Projects {
  files: EvidenceFiles;
  list(): Promise<Summary[]>;
  create(project: Project): Promise<string>;
  open(key: string): Promise<Opened>;
  close(key: string): Promise<void>;
  save(key: string, project: Project): Promise<void>;
  backups(key: string): Promise<string[]>;
  restore(key: string, name: string): Promise<Project>;
  duplicate(key: string): Promise<string>;
  remove(key: string, name: string): Promise<void>;
  exportFile?(key: string): Promise<boolean>;
  importFile?(): Promise<string | null>;
}

export const desktopProjects: Projects = {
  files: nativeEvidence,
  list: () => invoke("projects_list"),
  create: (document) => invoke("project_create", { document }),
  async open(key) {
    const result = await invoke<Opened>("project_open", { key });
    try {
      return { ...result, project: schema.parse(result.project) };
    } catch {
      await invoke("project_close", { key });
      throw new Error("Estrutura do documento incompatível.");
    }
  },
  close: (key) => invoke("project_close", { key }),
  save: (key, document) =>
    invoke("project_save", { key, document: schema.parse(document) }),
  backups: (key) => invoke("backup_list", { key }),
  async restore(key, name) {
    return schema.parse(await invoke("backup_restore", { key, name }));
  },
  duplicate: (key) => invoke("project_duplicate", { key }),
  remove: (key, name) => invoke("project_delete", { key, name }),
  exportFile: (key) => invoke("project_export", { key }),
  importFile: () => invoke("project_import"),
};
export function memoryProjects(): Projects {
  const docs = new Map<string, Project>(),
    backups = new Map<string, Map<string, Project>>();
  function get(key: string) {
    const value = docs.get(key);
    if (!value) throw new Error("Projeto indisponível.");
    return structuredClone(value);
  }
  function save(key: string, doc: Project) {
    const validated = schema.parse(doc);
    const old = get(key);
    const history = backups.get(key)!;
    history.set(new Date().toISOString() + " " + uid().slice(0, 4), old);
    if (history.size > 20) history.delete(history.keys().next().value!);
    docs.set(key, validated);
  }
  return {
    files: previewEvidence(),
    async list() {
      return Array.from(docs, ([key, p]) => ({
        key,
        ...p.meta,
        id: p.id,
        progress: progress(p.sections.flatMap((s) => s.items)),
        archived: !!p.meta.archived,
        updatedAt: p.updatedAt,
      })).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async create(p) {
      const key = uid();
      docs.set(key, schema.parse(p));
      backups.set(key, new Map());
      return key;
    },
    async open(key) {
      return { key, project: get(key), readOnly: false, recovered: false };
    },
    async close() {},
    async save(key, p) {
      save(key, p);
    },
    async backups(key) {
      return [...backups.get(key)!.keys()].reverse();
    },
    async restore(key, name) {
      const p = backups.get(key)?.get(name);
      if (!p) throw new Error("Backup indisponível.");
      save(key, p);
      return get(key);
    },
    async duplicate(key) {
      const p = get(key);
      p.id = "fpt_" + uid();
      p.meta.name += " (cópia)";
      p.createdAt = p.updatedAt = new Date().toISOString();
      return this.create(p);
    },
    async remove(key, name) {
      if (get(key).meta.name !== name)
        throw new Error("Confirme o nome do projeto.");
      docs.delete(key);
      backups.delete(key);
    },
  };
}
