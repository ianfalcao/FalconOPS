import { z } from "zod";
import type { Project, Item } from "../projects/model";
export const severities = {
  critical: "Crítica",
  high: "Alta",
  medium: "Média",
  low: "Baixa",
  info: "Informativa",
};
export const findingStatuses = {
  open: "Aberto",
  confirmed: "Confirmado",
  false_positive: "Falso positivo",
  fixed: "Corrigido",
  risk_accepted: "Risco aceito",
  retest: "Reteste",
};
const list = z.array(z.string()).default([]);
export const findingSchema = z.looseObject({
  id: z.string().min(1),
  title: z.string(),
  severity: z.enum(["info", "low", "medium", "high", "critical"]),
  status: z
    .enum([
      "open",
      "confirmed",
      "false_positive",
      "fixed",
      "risk_accepted",
      "retest",
    ])
    .default("open"),
  cvss: z
    .looseObject({
      version: z.enum(["3.1", "4.0"]),
      score: z.number().min(0).max(10).optional(),
      vector: z.string().optional(),
    })
    .optional(),
  asset: z.string().optional(),
  url: z.string().optional(),
  path: z.string().optional(),
  description: z.string().default(""),
  impact: z.string().default(""),
  recommendation: z.string().default(""),
  references: list,
  cwe: list,
  owasp: list,
  evidenceIds: list,
  itemIds: list,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Finding = z.infer<typeof findingSchema>;
export function newFinding(item?: Item): Finding {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title: item?.title ?? "Novo achado",
    severity: "info",
    status: "open",
    description: "",
    impact: "",
    recommendation: "",
    references: [],
    cwe: [],
    owasp: [],
    evidenceIds: [...(item?.evidenceIds ?? [])],
    itemIds: item ? [item.id] : [],
    createdAt: now,
    updatedAt: now,
  };
}
export function insertFinding(p: Project, f: Finding) {
  p.findings.push(f);
  for (const s of p.sections)
    for (const i of s.items)
      if (f.itemIds.includes(i.id) && !i.findingIds.includes(f.id))
        i.findingIds.push(f.id);
  if (Array.isArray(p.report.findingOrder) && p.report.findingOrder.length)
    p.report.findingOrder.push(f.id);
}
export function removeFinding(p: Project, id: string) {
  p.findings = p.findings.filter((f) => f.id !== id);
  for (const s of p.sections)
    for (const i of s.items)
      i.findingIds = i.findingIds.filter((v) => v !== id);
  if (Array.isArray(p.report.findingOrder))
    p.report.findingOrder = p.report.findingOrder.filter((v) => v !== id);
}
export function reportOrder(p: Project) {
  const saved = Array.isArray(p.report.findingOrder)
    ? p.report.findingOrder
    : [];
  const valid = new Set(p.findings.map((f) => f.id));
  const order = new Set(
    saved.filter((id): id is string => typeof id === "string" && valid.has(id)),
  );
  const ranks = Object.keys(severities);
  for (const f of [...p.findings].sort(
    (a, b) => ranks.indexOf(a.severity) - ranks.indexOf(b.severity),
  ))
    order.add(f.id);
  return [...order];
}
