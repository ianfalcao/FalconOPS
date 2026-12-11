import { expect, it } from "vitest";
import { createProject } from "../projects/model";
import { insertFinding, newFinding } from "../findings/model";
import { emptyFilters, indexProject, search } from "./index";
it("localiza notas, saída, ativos e evidências respeitando os filtros combinados", () => {
  const p = createProject("Busca", "Cliente", "api"),
    i = p.sections[0].items[0];
  i.notes = "Revisão do ambiente";
  i.tags = ["externo"];
  i.status = "done";
  i.commands.push({
    id: "c",
    language: "text",
    label: "Inventário",
    code: "consulta",
    output: "resultado único",
  });
  const f = newFinding(i);
  f.title = "Configuração de sessão";
  f.severity = "high";
  f.evidenceIds = ["e"];
  insertFinding(p, f);
  p.evidence.push({
    id: "e",
    file: "evidence/anexo.png",
    thumb: "",
    mime: "image/png",
    size: 10,
    sha256: "abc",
    source: "Ferramenta local",
    caption: "Print vinculado",
    order: 0,
    createdAt: "",
    includeInReport: true,
  });
  p.assets = [
    {
      id: "a",
      host: "servidor",
      ports: [{ port: 443, service: "https" }],
      technologies: ["Linux"],
    },
  ];
  p.scope.credentials = [
    { id: "s", label: "Acesso", password: "segredo-unico" },
  ];
  const index = indexProject(p),
    find = (query: string) => search(index, { ...emptyFilters, query });
  expect(find("revisao ambiente")[0].target.id).toBe(i.id);
  expect(find("resultado unico")[0].target.kind).toBe("item");
  expect(find("linux 443")[0].target.kind).toBe("asset");
  expect(find("segredo-unico")).toHaveLength(0);
  expect(
    search(index, {
      ...emptyFilters,
      query: "ferramenta",
      severity: "high",
      section: p.sections[0].id,
      tag: "externo",
      status: "finding:open",
    })[0].target.id,
  ).toBe("e");
  expect(
    search(index, {
      ...emptyFilters,
      query: "configuracao sessao",
      severity: "low",
    }),
  ).toHaveLength(0);
});
