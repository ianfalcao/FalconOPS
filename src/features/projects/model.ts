import { z } from "zod";
import { evidenceSchema } from "../evidence/model";
import { findingSchema } from "../findings/model";
import web from "./web-template.json";

export const kinds = {
  web: "Web",
  infra: "Infraestrutura",
  api: "API",
  mobile: "Mobile",
  ad: "Active Directory",
  cloud: "Cloud",
  other: "Em branco",
};
export const statuses = {
  todo: "A fazer",
  doing: "Em andamento",
  done: "Feito",
  blocked: "Bloqueado",
  na: "Não aplicável",
};
export const priorities = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  critical: "Crítica",
};
export const phases = {
  planned: "Planejado",
  in_progress: "Em andamento",
  paused: "Pausado",
  completed: "Concluído",
  retest: "Reteste",
};
const strings = z.array(z.string());
export const command = z.looseObject({
  id: z.string(),
  label: z.string(),
  language: z.string(),
  code: z.string(),
  output: z.string().optional(),
});
const itemSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  status: z.enum(["todo", "doing", "done", "blocked", "na"]),
  priority: z.enum(["low", "medium", "high", "critical"]),
  tags: strings,
  notes: z.string(),
  commands: z.array(command),
  evidenceIds: strings,
  findingIds: strings,
  timeSpentSec: z.number(),
  order: z.number(),
});
const section = z.looseObject({
  id: z.string(),
  title: z.string(),
  kind: z.string(),
  collapsed: z.boolean(),
  order: z.number(),
  items: z.array(itemSchema),
  blocks: z.array(z.unknown()),
});
const credential = z.looseObject({
  id: z.string(),
  label: z.string(),
  username: z.string().optional(),
  password: z.string().optional(),
});
export const schema = z.looseObject({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  createdAt: z.string(),
  updatedAt: z.string(),
  templateId: z.string().optional(),
  meta: z.looseObject({
    name: z
      .string()
      .refine((v) => v.trim().length > 0, "Informe o nome do projeto."),
    client: z.string(),
    type: z.enum(["web", "infra", "api", "mobile", "ad", "cloud", "other"]),
    status: z.enum(["planned", "in_progress", "paused", "completed", "retest"]),
    tags: strings,
    description: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    archived: z.boolean().optional(),
  }),
  scope: z.looseObject({
    domains: strings,
    ips: strings,
    urls: strings,
    apps: strings,
    exclusions: strings,
    notes: z.string(),
    credentials: z.array(credential),
  }),
  sections: z.array(section),
  findings: z.array(findingSchema),
  evidence: z.array(evidenceSchema),
  evidenceLimitMiB: z.number().int().min(1).max(128).optional(),
  assets: z.array(z.unknown()),
  activity: z.array(z.unknown()),
  report: z.record(z.string(), z.unknown()),
});
export type Project = z.infer<typeof schema>;
export type Item = z.infer<typeof itemSchema>;
export type Section = z.infer<typeof section>;
export type Kind = keyof typeof kinds;
export const uid = () => crypto.randomUUID();
export function newItem(title: string, order: number): Item {
  return {
    id: uid(),
    title,
    order,
    status: "todo",
    priority: "medium",
    tags: [],
    notes: "",
    commands: [],
    evidenceIds: [],
    findingIds: [],
    timeSpentSec: 0,
  };
}
export function newSection(title: string, order: number): Section {
  return {
    id: uid(),
    title,
    kind: "custom",
    collapsed: false,
    order,
    items: [],
    blocks: [],
  };
}
const focus: Record<Kind, string[]> = {
  web: [],
  other: [],
  infra: ["Revisar inventário de rede", "Documentar segmentação e serviços"],
  api: [
    "Revisar documentação da API",
    "Registrar controles de autenticação e autorização",
  ],
  mobile: [
    "Registrar versões e plataformas",
    "Revisar armazenamento e transporte de dados",
  ],
  ad: ["Documentar estrutura do diretório", "Revisar grupos e permissões"],
  cloud: ["Registrar contas e recursos", "Revisar políticas de acesso e logs"],
};
export function createProject(
  name: string,
  client: string,
  type: Kind,
): Project {
  const now = new Date().toISOString();
  const outline =
    type === "web"
      ? web
      : type === "other"
        ? []
        : [
            {
              title: "Preparação e escopo",
              kind: "preparation",
              items: [
                "Confirmar o escopo",
                "Registrar contatos e autorizações",
              ],
            },
            { title: kinds[type], kind: "testing", items: focus[type] },
            {
              title: "Relatório",
              kind: "reporting",
              items: ["Consolidar evidências", "Revisar recomendações"],
            },
          ];
  return {
    schemaVersion: 1,
    id: "fpt_" + uid(),
    meta: {
      name: name.trim(),
      client: client.trim(),
      type,
      status: "planned",
      tags: [],
    },
    scope: {
      domains: [],
      ips: [],
      urls: [],
      apps: [],
      credentials: [],
      exclusions: [],
      notes: "",
    },
    templateId: type + "-v1",
    sections: outline.map((s, i) => ({
      ...newSection(s.title, i),
      kind: s.kind,
      items: s.items.map(newItem),
    })),
    findings: [],
    evidence: [],
    assets: [],
    activity: [],
    report: {
      executiveSummary: "",
      methodology: "",
      includeSections: [],
      findingOrder: [],
      includeEvidence: true,
      includeAssets: false,
    },
    createdAt: now,
    updatedAt: now,
  };
}
export function progress(items: Pick<Item, "status">[]) {
  const applicable = items.filter((i) => i.status !== "na");
  return applicable.length
    ? Math.round(
        (100 *
          applicable.reduce(
            (sum, i) =>
              sum + (i.status === "done" ? 1 : i.status === "doing" ? 0.5 : 0),
            0,
          )) /
          applicable.length,
      )
    : 0;
}
export const message = (e: unknown) =>
  e instanceof Error ? e.message : String(e);
