import { invoke, isTauri } from "@tauri-apps/api/core";

export interface Vault {
  path: string;
  accessible: boolean;
}

export interface StorageAdapter {
  mode: "desktop" | "preview";
  readVault(): Promise<Vault | null>;
  pickVault(): Promise<Vault | null>;
}

export function createPreviewStorage(): StorageAdapter {
  let vault: Vault | null = null;
  return {
    mode: "preview",
    async readVault() {
      return vault;
    },
    async pickVault() {
      vault = { path: "Demonstração/FalconOps", accessible: true };
      return vault;
    },
  };
}

export const storage: StorageAdapter = isTauri()
  ? {
      mode: "desktop",
      readVault: () => invoke("vault_info"),
      pickVault: () => invoke("vault_pick"),
    }
  : createPreviewStorage();
