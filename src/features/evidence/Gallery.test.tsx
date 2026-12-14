import "../projects/dialogTestSetup";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { useState } from "react";
import { EvidenceContext } from "./context";
import { Gallery } from "./Gallery";
import { createProject } from "../projects/model";

afterEach(cleanup);
it("cola três prints no item, insere a referência e confirma sua remoção", async () => {
  const store = vi.fn(async (_key: string, file: File) => ({
    file: "evidence/" + file.name,
    thumb: "",
    mime: "image/png",
    size: 10,
    sha256: "abc",
  }));
  function Harness() {
    const [doc, setDoc] = useState(() =>
      createProject("Projeto", "Cliente", "web"),
    );
    const item = doc.sections[0].items[0];
    return (
      <EvidenceContext.Provider
        value={{
          doc,
          edit: (fn) =>
            setDoc((prev) => {
              const draft = structuredClone(prev);
              fn(draft);
              return draft;
            }),
          projectKey: "p",
          files: { store, read: async () => new Blob() },
          locked: false,
          runImport: (fn) => fn(),
        }}
      >
        <Gallery
          owner={{
            ids: item.evidenceIds,
            links: (p) => p.sections[0].items[0].evidenceIds,
            insert: (p, t) => {
              p.sections[0].items[0].notes = t;
            },
          }}
        />
        <output>{item.notes}</output>
      </EvidenceContext.Provider>
    );
  }
  render(<Harness />);
  fireEvent.paste(window, {
    clipboardData: {
      files: ["a", "b", "c"].map(
        (n) => new File(["img"], n + ".png", { type: "image/png" }),
      ),
    },
  });
  await screen.findByText("Evidências vinculadas (3)");
  const filter = screen.getByLabelText("Filtrar galeria");
  fireEvent.change(filter, { target: { value: "inexistente" } });
  expect(
    screen.getByText("Nenhuma evidência corresponde aos filtros."),
  ).toBeTruthy();
  fireEvent.click(screen.getByText("Limpar filtros"));
  expect((filter as HTMLInputElement).value).toBe("");
  fireEvent.click(screen.getByText("Inserir nas notas"));
  expect(screen.getByRole("status").textContent).toContain("evidence://");
  fireEvent.click(screen.getByText("Excluir evidência"));
  fireEvent.click(screen.getByText("Confirmar exclusão"));
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toBe("[Evidência removida]"),
  );
  expect(screen.getByText("Evidências vinculadas (2)")).toBeTruthy();
});
