// @vitest-environment node
import { it, expect } from "vitest";
import { createProject } from "../projects/model";
import { newFinding } from "../findings/model";
import { evidenceSchema, reference } from "../evidence/model";
import { compose, markdown, verifiedAttachment } from "./engine";

function fixture() {
  const project = createProject("Revisão", "Cliente A", "web");
  const first = newFinding();
  const second = newFinding();
  first.title = "Análise | manual";
  second.title = "Outra seção";
  second.severity = "high";
  project.findings = [first, second];
  project.evidence = ["foto A", "omitida", "foto B"].map((caption, i) =>
    evidenceSchema.parse({
      id: String(i),
      file: "evidence/" + caption + ".png",
      mime: "image/png",
      sha256: "hash",
      caption,
      order: 3 - i,
      includeInReport: i !== 1,
    }),
  );
  first.evidenceIds = ["0", "1", "2"];
  first.description = project.evidence.map(reference).join("\n");
  project.scope.credentials.push({
    id: "1",
    label: "interna",
    password: "segredo",
  });
  return project;
}

it("ordena achados e evidências sem alterar o documento nem publicar credenciais", () => {
  const project = fixture();
  const before = structuredClone(project);
  const md = markdown(compose(project, new Date("2026-01-02")));
  expect(md).toContain("data: 2026-01-02");
  expect(md).toContain("Análise \\| manual");
  expect(md.indexOf("Outra seção")).toBeLessThan(md.indexOf("Análise"));
  expect(md).toContain("![Evidência 1 — foto B](../evidence/foto%20B.png)");
  expect(md).toContain("Evidência 2 — foto A");
  expect(md).not.toMatch(/omitida|evidence:\/\/|segredo/);
  expect(project).toEqual(before);
});

it("respeita a ordem manual e a seleção de seções", () => {
  const project = fixture();
  project.report.findingOrder = project.findings.map((f) => f.id);
  project.report.includeSections = ["findings"];
  const md = markdown(compose(project));
  expect(md.indexOf("Análise")).toBeLessThan(md.indexOf("Outra seção"));
  expect(md).not.toMatch(/Resumo executivo|Evidência|evidence|Metodologia/);
});

it("aceita projetos sem achados e rejeita caminhos fora da pasta de evidências", () => {
  expect(markdown(compose(createProject("Teste", "A", "other")))).toContain(
    "Nenhum achado registrado.",
  );
  const project = fixture();
  project.evidence[0].file = "evidence/../fora";
  expect(() => markdown(compose(project))).toThrow("Caminho");
});

it("verifica o hash original e recusa anexos alterados", async () => {
  const evidence = fixture().evidence[0];
  evidence.sha256 =
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
  const original = new Blob(["abc"]);
  await expect(verifiedAttachment(evidence, original)).resolves.toBe(original);
  await expect(verifiedAttachment(evidence, new Blob(["abd"]))).rejects.toThrow(
    "alterado",
  );
});

it("organiza os metadados, numera as seções selecionadas e preserva os totais", () => {
  const project = fixture();
  project.report.includeSections = ["executive", "summary", "findings"];
  project.report.author = "André";
  const report = compose(project, new Date("2026-12-14"));
  const md = markdown(report);
  expect(md).toContain("| Autor | André |");
  expect(md).toContain("| Emissão | 14/12/2026 |");
  expect(md).toContain("## 01 · Resumo executivo");
  expect(md).toContain("## 02 · Resumo dos achados");
  expect(md).toContain("## 03 · Achados detalhados");
  expect(md).toContain("| 0 | 1 | 0 | 0 | 1 |");
  expect(md).not.toContain("Metodologia");
});
