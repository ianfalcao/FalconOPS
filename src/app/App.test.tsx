import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { App } from "./App";
import {
  createPreviewStorage,
  type StorageAdapter,
} from "../lib/storage/vault";

afterEach(cleanup);

it("abre o vault demonstrativo em memória", async () => {
  render(<App adapter={createPreviewStorage()} />);
  const button = screen.getByRole("button", {
    name: /demonstração/,
  }) as HTMLButtonElement;
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
  expect(await screen.findByText("Vault conectado")).toBeTruthy();
  expect(screen.getByText("Demonstração/FalconOps")).toBeTruthy();
});

it("preserva a pasta restaurada quando o usuário cancela a troca", async () => {
  const adapter: StorageAdapter = {
    mode: "desktop",
    readVault: async () => ({ path: "/Área segura", accessible: true }),
    pickVault: vi.fn(async () => null),
  };
  render(<App adapter={adapter} />);
  await screen.findByText("/Área segura");
  const button = screen.getByRole("button", {
    name: /Trocar pasta/,
  }) as HTMLButtonElement;
  fireEvent.click(button);
  await waitFor(() => expect(button.disabled).toBe(false));
  expect(adapter.pickVault).toHaveBeenCalledOnce();
  expect(screen.getByText("/Área segura")).toBeTruthy();
});

it("revalida uma pasta que voltou a ficar disponível", async () => {
  const adapter: StorageAdapter = {
    mode: "desktop",
    readVault: vi
      .fn()
      .mockResolvedValueOnce({ path: "/cofre", accessible: false })
      .mockResolvedValueOnce({ path: "/cofre", accessible: true }),
    pickVault: async () => null,
  };
  render(<App adapter={adapter} />);
  await screen.findByText("Pasta indisponível");
  fireEvent.click(screen.getByRole("button", { name: "Verificar acesso" }));
  expect(await screen.findByText("Vault conectado")).toBeTruthy();
});

it("começa no escuro e restaura o tema escolhido ao reabrir", async () => {
  const adapter = createPreviewStorage();
  const first = render(<App adapter={adapter} />);
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", { name: /demonstração/ })
        .hasAttribute("disabled"),
    ).toBe(false),
  );
  expect(document.documentElement.dataset.theme).toBe("dark");
  fireEvent.click(screen.getByRole("button", { name: "Claro" }));
  first.unmount();
  render(<App adapter={adapter} />);
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", { name: /demonstração/ })
        .hasAttribute("disabled"),
    ).toBe(false),
  );
  expect(
    screen.getByRole("button", { name: "Claro" }).getAttribute("aria-pressed"),
  ).toBe("true");
  expect(document.documentElement.dataset.theme).toBe("light");
  fireEvent.click(screen.getByRole("button", { name: "Escuro" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
});
