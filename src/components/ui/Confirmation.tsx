import type { ReactNode } from "react";
import { Button } from "./button";

function show(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  dialog.querySelector<HTMLElement>("input,button:last-child")?.focus();
  return () => dialog.close();
}

export function Confirmation({
  title,
  children,
  onCancel,
  onConfirm,
  disabled = false,
  busy = false,
  action = "Confirmar",
}: {
  title: string;
  children?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  disabled?: boolean;
  busy?: boolean;
  action?: string;
}) {
  return (
    <dialog
      className="box confirmation"
      ref={show}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onPaste={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <h3>{title}</h3>
      {children}
      <div className="actions">
        <Button disabled={busy || disabled} onClick={onConfirm}>
          {action}
        </Button>
        <Button variant="outline" disabled={busy} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </dialog>
  );
}
