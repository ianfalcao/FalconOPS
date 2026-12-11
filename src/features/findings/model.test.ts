import { expect, it } from "vitest";
import { createProject } from "../projects/model";
import {
  findingSchema,
  insertFinding,
  newFinding,
  removeFinding,
  reportOrder,
} from "./model";

it("mantém vínculos de item e evidência e separa a ordem do relatório", () => {
  const p = createProject("Teste", "Cliente", "web"),
    item = p.sections[0].items[0];
  item.evidenceIds = ["print"];
  const first = newFinding(item),
    second = newFinding();
  first.severity = "medium";
  second.severity = "critical";
  insertFinding(p, first);
  insertFinding(p, second);
  expect(first.evidenceIds).toEqual(["print"]);
  expect(item.findingIds).toEqual([first.id]);
  expect(reportOrder(p)).toEqual([second.id, first.id]);
  p.report.findingOrder = [first.id, second.id];
  expect(reportOrder(p)).toEqual([first.id, second.id]);
  removeFinding(p, first.id);
  expect(p.findings).toEqual([second]);
  expect(item.findingIds).toEqual([]);
  expect(item.evidenceIds).toEqual(["print"]);
  expect(p.report.findingOrder).toEqual([second.id]);
});
it("valida o score CVSS manual e preserva o vetor na gravação", () => {
  const f = newFinding();
  f.cvss = { version: "4.0", score: 7.1, vector: "CVSS:4.0/AV:N" };
  expect(findingSchema.parse(f).cvss).toEqual(f.cvss);
  expect(
    findingSchema.safeParse({ ...f, cvss: { ...f.cvss, score: 11 } }).success,
  ).toBe(false);
});
