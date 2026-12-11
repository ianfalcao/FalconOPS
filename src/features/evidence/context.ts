import { createContext, useContext } from "react";
import type { Project } from "../projects/model";
import type { EvidenceFiles } from "./storage";
export type Edit = (change: (project: Project) => void) => void;
export interface EvidenceWorkspace {
  doc: Project;
  edit: Edit;
  files: EvidenceFiles;
  projectKey: string;
  locked: boolean;
  runImport: (action: () => Promise<void>) => Promise<void>;
}
export const EvidenceContext = createContext<EvidenceWorkspace | null>(null);
export function useEvidence() {
  const value = useContext(EvidenceContext);
  if (!value) throw new Error("Projeto indisponível.");
  return value;
}
