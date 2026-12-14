import { kinds, type Project } from "../projects/model";
import { findingStatuses, reportOrder, severities } from "../findings/model";
import type { Evidence } from "../evidence/model";

export const sections = {
  executive: "Resumo executivo",
  scope: "Escopo e regras de engajamento",
  methodology: "Metodologia e ferramentas",
  summary: "Resumo dos achados",
  findings: "Achados detalhados",
  evidence: "Evidências",
  conclusion: "Considerações finais",
};

export function selectedSections(report: Project["report"]) {
  // Documentos M2 usam [] para representar todas as seções.
  const keys = Object.keys(sections).filter(
    (key) => key !== "evidence" || report.includeEvidence !== false,
  );
  const saved = report.includeSections;
  return Array.isArray(saved) && saved.length
    ? keys.filter((key) => saved.includes(key))
    : keys;
}

type Block =
  | { kind: "heading"; text: string; number: string }
  | { kind: "finding"; text: string; severity: string; status: string }
  | { kind: "counts"; values: { label: string; count: number }[] }
  | { kind: "text"; text: string; label?: string }
  | { kind: "row"; cells: string[]; header: boolean }
  | { kind: "attachment"; text: string; evidence: Evidence };

export function compose(project: Project, date = new Date()) {
  const { meta, report, scope } = project;
  const enabled = selectedSections(report);
  const blocks: Block[] = [];
  const text = (key: string, fallback = "") => {
    const value = report[key];
    return typeof value === "string" && value.trim() ? value.trim() : fallback;
  };
  const indexed = new Map(project.findings.map((f) => [f.id, f]));
  const findings = reportOrder(project).map((id) => indexed.get(id)!);
  const attachments =
    report.includeEvidence === false || !enabled.includes("evidence")
      ? []
      : project.evidence
          .filter((e) => e.includeInReport)
          .sort((a, b) => a.order - b.order);
  const labels = new Map(
    attachments.map((e, i) => [
      encodeURIComponent(e.id),
      "Evidência " + (i + 1),
    ]),
  );
  function paragraph(value?: string, label?: string) {
    const cleaned = value
      ?.replace(
        /!\[(?:\\.|[^\]\\])*\]\(evidence:\/\/([^\s)]+)\)/g,
        (_, id) => labels.get(id) ?? "",
      )
      .trim();
    if (cleaned) blocks.push({ kind: "text", text: cleaned, label });
  }
  function field(label: string, value?: string) {
    if (value?.trim()) paragraph(value, label);
  }
  let sectionNumber = 0;
  function section(key: keyof typeof sections) {
    if (!enabled.includes(key)) return false;
    blocks.push({
      kind: "heading",
      text: sections[key],
      number: String(++sectionNumber).padStart(2, "0"),
    });
    return true;
  }
  if (section("executive")) {
    paragraph(text("executiveSummary"));
    blocks.push({
      kind: "counts",
      values: Object.entries(severities).map(([key, label]) => ({
        label,
        count: findings.filter((f) => f.severity === key).length,
      })),
    });
  }
  if (section("scope")) {
    field("Domínios", scope.domains.join(", "));
    field("IPs", scope.ips.join(", "));
    field("URLs", scope.urls.join(", "));
    field("Aplicativos", scope.apps.join(", "));
    field("Exclusões", scope.exclusions.join(", "));
    paragraph(scope.notes);
    if (blocks.at(-1)?.kind === "heading") paragraph("Escopo não informado.");
  }
  if (section("methodology"))
    paragraph(text("methodology", "Metodologia não informada."));
  if (section("summary")) {
    if (!findings.length) paragraph("Nenhum achado registrado.");
    else {
      blocks.push({
        kind: "row",
        header: true,
        cells: ["Achado", "Severidade", "Status"],
      });
      for (const f of findings)
        blocks.push({
          kind: "row",
          header: false,
          cells: [f.title, severities[f.severity], findingStatuses[f.status]],
        });
    }
  }
  if (section("findings")) {
    if (!findings.length) paragraph("Nenhum achado registrado.");
    for (const [index, f] of findings.entries()) {
      blocks.push({
        kind: "finding",
        text: index + 1 + ". " + f.title,
        severity: severities[f.severity],
        status: findingStatuses[f.status],
      });
      if (f.cvss)
        field(
          "CVSS " + f.cvss.version,
          [f.cvss.score, f.cvss.vector]
            .filter((v) => v !== undefined)
            .join(" "),
        );
      field("Ativo", f.asset);
      field("URL", f.url);
      field("Caminho", f.path);
      field("Descrição", f.description);
      field("Impacto", f.impact);
      field("Recomendação", f.recommendation);
      field("CWE", f.cwe.join(", "));
      field("OWASP", f.owasp.join(", "));
      field("Referências", f.references.join(", "));
      field(
        "Evidências",
        attachments
          .filter((e) => f.evidenceIds.includes(e.id))
          .map((e) => labels.get(encodeURIComponent(e.id)))
          .join(", "),
      );
    }
  }
  if (attachments.length && section("evidence")) {
    for (const evidence of attachments) {
      const label = labels.get(encodeURIComponent(evidence.id));
      blocks.push({
        kind: "attachment",
        evidence,
        text:
          label + " — " + (evidence.caption.trim() || evidence.name || "Anexo"),
      });
    }
  }
  const classification = text("classification", "Confidencial");
  if (section("conclusion")) {
    paragraph(text("conclusion"));
    field("Classificação", classification);
  }
  return {
    title: text("title", meta.name),
    client: meta.client,
    date: date.toISOString().slice(0, 10),
    author: text("author"),
    classification,
    type: kinds[meta.type],
    period: [meta.startDate, meta.endDate].filter(Boolean).join(" a "),
    blocks,
  };
}
export type Report = ReturnType<typeof compose>;

function escapeMarkdown(value: string) {
  return value
    .replace(/([\\`*_{}[\]<>|!#~])/g, "\\$1")
    .replace(/[\r\n]+/g, " ");
}

function displayDate(value: string) {
  return value.replace(/(\d{4})-(\d{2})-(\d{2})/g, "$3/$2/$1");
}
export function metadata(report: Report) {
  return [
    ["Cliente", report.client],
    ["Tipo de avaliação", report.type],
    ["Autor", report.author],
    ["Emissão", displayDate(report.date)],
    ["Período", displayDate(report.period)],
    ["Classificação", report.classification],
  ].filter(([, value]) => value);
}

export function markdown(report: Report) {
  const lines = [
    "---",
    "cliente: " + JSON.stringify(report.client),
    "data: " + report.date,
    "classificacao: " + JSON.stringify(report.classification),
    "---",
    "",
    "# " + escapeMarkdown(report.title),
    "",
    "| Campo | Informação |",
    "| --- | --- |",
    ...metadata(report).map(
      ([label, value]) => "| " + label + " | " + escapeMarkdown(value) + " |",
    ),
    "",
  ];
  for (const block of report.blocks) {
    if (block.kind === "row") {
      lines.push("| " + block.cells.map(escapeMarkdown).join(" | ") + " |");
      if (block.header) lines.push("| --- | --- | --- |");
      continue;
    }
    lines.push("");
    if (block.kind === "attachment") {
      const { file, mime } = block.evidence;
      if (
        !/^evidence\/[^/\\]+$/.test(file) ||
        file.endsWith("/.") ||
        file.endsWith("/..")
      )
        throw new Error("Caminho de evidência inválido.");
      const path =
        "../evidence/" +
        encodeURIComponent(file.slice(9))
          .replaceAll("(", "%28")
          .replaceAll(")", "%29");
      const label = escapeMarkdown(block.text);
      if (mime.startsWith("image/"))
        lines.push("![" + label + "](" + path + ")", "", label);
      else lines.push("[" + label + "](" + path + ")");
    } else if (block.kind === "text") {
      if (block.label)
        lines.push("**" + escapeMarkdown(block.label) + "**", "");
      lines.push(block.text.split(/\r?\n/).map(escapeMarkdown).join("  \n"));
    } else if (block.kind === "counts") {
      lines.push(
        "| " + block.values.map((v) => v.label).join(" | ") + " |",
        "| " + block.values.map(() => "---:").join(" | ") + " |",
        "| " + block.values.map((v) => v.count).join(" | ") + " |",
      );
    } else if (block.kind === "finding") {
      lines.push(
        "### " + escapeMarkdown(block.text),
        "",
        "**" + block.severity + "** · " + block.status,
      );
    } else lines.push("## " + block.number + " · " + block.text, "");
  }
  return lines.join("\n") + "\n";
}

export async function verifiedAttachment(evidence: Evidence, blob: Blob) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await blob.arrayBuffer(),
  );
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== evidence.sha256.toLowerCase()) {
    throw new Error(
      "O conteúdo da evidência foi alterado: " + evidence.caption,
    );
  }
  return blob;
}
