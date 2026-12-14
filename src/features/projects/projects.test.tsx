import "./dialogTestSetup";
import { afterEach, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ProjectArea } from "./ProjectArea";
import { createProject, progress, schema } from "./model";
import { memoryProjects } from "./storage";

afterEach(cleanup);

it("aplica o template como snapshot e exclui N/A do denominador", () => {
  const a = createProject("A", "Cliente", "web"),
    b = createProject("B", "Cliente", "web");
  expect(schema.parse(a).sections).toHaveLength(10);
  a.sections[0].items[0].status = "done";
  expect(b.sections[0].items[0].status).toBe("todo");
  expect(a.sections[0].items[0].id).not.toBe(b.sections[0].items[0].id);
  expect(
    progress([{ status: "done" }, { status: "doing" }, { status: "na" }]),
  ).toBe(75);
  expect(progress([{ status: "na" }])).toBe(0);
  expect(schema.safeParse({ ...a, schemaVersion: 2 }).success).toBe(false);
});

it("salva antes de voltar à lista e reabre as notas do item", async () => {
  const storage = memoryProjects();
  render(<ProjectArea storage={storage} path="Vault" back={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Novo engajamento" }));
  fireEvent.change(screen.getByLabelText("Nome do projeto"), {
    target: { value: "Revisão do portal" },
  });
  fireEvent.change(screen.getByLabelText("Cliente"), {
    target: { value: "Cliente A" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Criar e abrir" }));
  const item = await screen.findByRole("button", { name: /Revisar contrato/ });
  fireEvent.click(item);
  fireEvent.change(screen.getByLabelText("Notas Markdown"), {
    target: { value: "Escopo revisado." },
  });
  fireEvent.change(screen.getByLabelText("Status do item"), {
    target: { value: "done" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Engajamentos" }));
  fireEvent.click(
    await screen.findByRole("button", { name: /Revisão do portal/ }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: /Revisar contrato.*Feito/ }),
  );
  expect(
    (screen.getByLabelText("Notas Markdown") as HTMLTextAreaElement).value,
  ).toBe("Escopo revisado.");
  fireEvent.click(screen.getByRole("button", { name: "Arquivo" }));
  await waitFor(() =>
    expect(
      (
        screen.getByRole("button", {
          name: "Restaurar backup",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false),
  );
  fireEvent.click(screen.getByRole("button", { name: "Restaurar backup" }));
  fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));
  expect(await screen.findByText("Backup restaurado.")).toBeTruthy();
  const [summary] = await storage.list();
  expect(
    (await storage.open(summary.key)).project.sections[0].items[0].notes,
  ).toBe("");
});
