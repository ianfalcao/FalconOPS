import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { Editor } from "./Editor";
import { createProject } from "./model";
import { memoryProjects } from "./storage";

import "./dialogTestSetup";
afterEach(cleanup);

function editor(readOnly = false) {
  const project = createProject("Projeto", "Cliente", "web");
  render(
    <Editor
      session={{ key: "teste", project, readOnly, recovered: false }}
      storage={memoryProjects()}
      onClosed={() => {}}
    />,
  );
}
function palette() {
  fireEvent.keyDown(window, { ctrlKey: true, key: "k" });
  return screen.getByRole("combobox", { name: "Buscar ações e conteúdo" });
}

it("abre resultados e ações pelo teclado e informa pesquisas vazias", () => {
  editor();
  const input = palette();
  fireEvent.change(input, { target: { value: "sem-correspondencia-123" } });
  expect(screen.getByText(/Nenhum resultado/)).toBeTruthy();
  fireEvent.change(input, { target: { value: "revisar contrato" } });
  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByLabelText("Título do item")).toBeTruthy();
  const actions = palette();
  fireEvent.keyDown(actions, { key: "ArrowDown" });
  expect(
    within(screen.getByRole("listbox")).getByRole("option", { selected: true })
      .textContent,
  ).toContain("Evidências");
  fireEvent.change(actions, { target: { value: "nova secao" } });
  fireEvent.keyDown(actions, { key: "Enter" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(
    (screen.getByLabelText("Título da seção") as HTMLInputElement).value,
  ).toBe("Nova seção");
  fireEvent.keyDown(window, { ctrlKey: true, key: "n" });
  expect(
    (screen.getByLabelText("Título do item") as HTMLInputElement).value,
  ).toBe("Novo item");
});

it("mantém o projeto em leitura protegido de ações de criação", () => {
  editor(true);
  fireEvent.keyDown(window, { ctrlKey: true, shiftKey: true, key: "N" });
  expect(screen.queryByDisplayValue("Nova seção")).toBeNull();
  palette();
  expect(
    screen.queryByRole("option", {
      name: /Nova seção|Novo item|Salvar projeto/,
    }),
  ).toBeNull();
});

it("preserva a edição de texto e exige confirmação para excluir um item", () => {
  editor();
  fireEvent.keyDown(window, { ctrlKey: true, key: "n" });
  const title = screen.getByLabelText("Título do item");
  fireEvent.keyDown(title, { key: "Delete" });
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.keyDown(title, { ctrlKey: true, key: "Enter" });
  const status = screen.getByLabelText("Status do item") as HTMLSelectElement;
  expect(status.value).toBe("done");
  fireEvent.keyDown(title, { ctrlKey: true, key: "z" });
  expect(status.value).toBe("done");
  fireEvent.keyDown(window, { ctrlKey: true, key: "z" });
  expect(status.value).toBe("todo");
  fireEvent.keyDown(window, { ctrlKey: true, shiftKey: true, key: "Z" });
  expect(status.value).toBe("done");
  fireEvent.keyDown(window, { key: "Delete" });
  const dialog = screen.getByRole("dialog", {
    name: "Excluir o item selecionado?",
  });
  expect(document.activeElement).toBe(within(dialog).getByText("Cancelar"));
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(screen.getByLabelText("Título do item")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("insere uma tabela pelo menu da seção e mantém o conteúdo ao cancelar a exclusão", () => {
  editor();
  fireEvent.keyDown(window, { key: "/" });
  fireEvent.click(screen.getByRole("option", { name: "Tabela" }));
  const cell = screen.getByLabelText("Linha 1, coluna 1") as HTMLInputElement;
  fireEvent.change(cell, { target: { value: "Exemplo" } });
  fireEvent.click(screen.getByText("Adicionar coluna"));
  expect(screen.getByLabelText("Cabeçalho 3")).toBeTruthy();
  fireEvent.click(screen.getByText("Excluir bloco"));
  fireEvent.click(screen.getByText("Cancelar"));
  expect(cell.value).toBe("Exemplo");
  fireEvent.click(screen.getByText("Excluir bloco"));
  fireEvent.click(screen.getByText("Confirmar"));
  expect(screen.queryByText("Excluir bloco")).toBeNull();
});

it("mantém barras dentro de URLs e insere Markdown no cursor", () => {
  editor();
  fireEvent.keyDown(window, { ctrlKey: true, key: "n" });
  const notes = screen.getByLabelText("Notas Markdown") as HTMLTextAreaElement;
  fireEvent.change(notes, { target: { value: "https://example.org\n" } });
  notes.setSelectionRange(6, 6);
  expect(fireEvent.keyDown(notes, { key: "/" })).toBe(true);
  expect(screen.queryByRole("dialog")).toBeNull();
  notes.setSelectionRange(notes.value.length, notes.value.length);
  fireEvent.keyDown(notes, { key: "/" });
  fireEvent.click(screen.getByRole("option", { name: "Destaque" }));
  expect(notes.value).toBe("https://example.org\n> **Atenção** ");
});
