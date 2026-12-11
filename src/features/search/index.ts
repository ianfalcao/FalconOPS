import { statuses, priorities, type Project } from "../projects/model";
import { findingStatuses, severities } from "../findings/model";
export type Target =
  | { kind: "item"; section: string; id: string }
  | { kind: "finding" | "evidence" | "asset" | "scope"; id: string };
export interface Entry {
  target: Target;
  title: string;
  detail: string;
  text: string;
  sections: string[];
  states: string[];
  severities: string[];
  tags: string[];
}
export const categories = {
  item: "Item",
  finding: "Achado",
  evidence: "Evidência",
  asset: "Ativo",
  scope: "Escopo",
};
export function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}
export function indexProject(p: Project) {
  const entries: Entry[] = [],
    byItem = new Map<string, Entry>(),
    byEvidence = new Map<string, Entry[]>();
  const add = (
    target: Target,
    title: string,
    detail: string,
    words: (string | number | undefined)[],
    sections: string[] = [],
    states: string[] = [],
    severity: string[] = [],
    tags: string[] = [],
  ) => {
    const entry = {
      target,
      title,
      detail,
      text: normalize([title, detail, ...words, ...tags].join(" ")),
      sections,
      states,
      severities: severity,
      tags,
    };
    entries.push(entry);
    return entry;
  };
  function link(id: string, entry: Entry) {
    const list = byEvidence.get(id) ?? [];
    if (!byEvidence.has(id)) byEvidence.set(id, list);
    list.push(entry);
  }
  for (const s of p.sections)
    for (const item of s.items) {
      const e = add(
        { kind: "item", section: s.id, id: item.id },
        item.title,
        s.title,
        [
          typeof item.description === "string" ? item.description : "",
          item.notes,
          statuses[item.status],
          priorities[item.priority],
          ...item.commands.flatMap((c) => [
            c.code,
            c.output,
            c.label,
            c.language,
          ]),
        ],
        [s.id],
        ["item:" + item.status],
        [],
        item.tags,
      );
      byItem.set(item.id, e);
      for (const id of item.evidenceIds) link(id, e);
    }
  for (const f of p.findings) {
    const items = f.itemIds
      .map((i) => byItem.get(i))
      .filter((v): v is Entry => !!v);
    for (const i of items) i.severities.push(f.severity);
    const entry = add(
      { kind: "finding", id: f.id },
      f.title,
      severities[f.severity] + " · " + findingStatuses[f.status],
      [
        f.description,
        f.impact,
        f.recommendation,
        f.asset,
        f.url,
        f.path,
        f.cvss?.vector,
        f.cvss?.score,
        ...f.references,
      ],
      items.flatMap((i) => i.sections),
      ["finding:" + f.status],
      [f.severity],
      [...f.cwe, ...f.owasp, ...items.flatMap((i) => i.tags)],
    );
    for (const id of f.evidenceIds) link(id, entry);
  }
  for (const e of p.evidence) {
    const parents = byEvidence.get(e.id) ?? [];
    add(
      { kind: "evidence", id: e.id },
      e.caption || e.name || e.file,
      e.mime,
      [e.name, e.source, e.command, e.sha256, e.createdAt],
      parents.flatMap((i) => i.sections),
      parents.flatMap((i) => i.states),
      parents.flatMap((i) => i.severities),
      parents.flatMap((i) => i.tags),
    );
  }
  for (const asset of p.assets) {
    if (
      !asset ||
      typeof asset !== "object" ||
      !("id" in asset) ||
      typeof asset.id !== "string"
    )
      continue;
    const a = asset as Record<string, unknown>,
      ports = Array.isArray(a.ports)
        ? a.ports.flatMap((port) =>
            port && typeof port === "object"
              ? [
                  port.port,
                  port.protocol,
                  port.state,
                  port.service,
                  port.version,
                ].filter((v) => typeof v === "string" || typeof v === "number")
              : [],
          )
        : [];
    const info = [
      a.ip,
      a.notes,
      ...(Array.isArray(a.technologies) ? a.technologies : []),
      ...ports,
    ]
      .filter((v) => typeof v === "string" || typeof v === "number")
      .join(" · ");
    add(
      { kind: "asset", id: asset.id },
      String(a.host ?? a.ip ?? asset.id),
      info,
      [],
    );
  }
  for (const key of ["domains", "ips", "urls", "apps", "exclusions"] as const)
    for (const value of p.scope[key].filter(Boolean))
      add(
        { kind: "scope", id: key + ":" + value },
        value,
        "Escopo do engajamento",
        [],
      );
  return entries;
}
export interface Filters {
  query: string;
  kind: string;
  section: string;
  status: string;
  severity: string;
  tag: string;
}
export const emptyFilters: Filters = {
  query: "",
  kind: "",
  section: "",
  status: "",
  severity: "",
  tag: "",
};
export function search(entries: Entry[], f: Filters) {
  const words = normalize(f.query.trim()).split(/\s+/).filter(Boolean);
  return entries.filter(
    (e) =>
      (!f.kind || e.target.kind === f.kind) &&
      (!f.section || e.sections.includes(f.section)) &&
      (!f.status || e.states.includes(f.status)) &&
      (!f.severity || e.severities.includes(f.severity)) &&
      (!f.tag || e.tags.includes(f.tag)) &&
      words.every((w) => e.text.includes(w)),
  );
}
