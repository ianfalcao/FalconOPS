import { afterEach, beforeEach, expect, it } from "vitest";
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

// jsdom ainda não implementa a abertura nativa de diálogos.
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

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
