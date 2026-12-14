import { useNotifications } from "../../components/ui/Notifications";
import { useCallback, useEffect, useRef, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { message, type Project } from "./model";
import type { Opened, Projects } from "./storage";

export function useDocument(storage: Projects, session: Opened) {
  const notify = useNotifications();
  const [doc, setDoc] = useState(session.project),
    current = useRef(doc),
    saved = useRef(doc);
  const [status, setStatus] = useState(
    session.readOnly ? "Somente leitura" : "Salvo",
  );
  const [error, setError] = useState(""),
    queue = useRef(Promise.resolve()),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const past = useRef<Project[]>([]),
    future = useRef<Project[]>([]);
  const importing = useRef<Promise<void>>(Promise.resolve());
  function trackImport(task: Promise<void>) {
    importing.current = task.catch(() => {});
    return task;
  }
  const flush = useCallback(
    (announce = false) => {
      clearTimeout(timer.current);
      const task = queue.current
        .catch(() => {})
        .then(async () => {
          await importing.current;
          while (current.current !== saved.current) {
            const snapshot = current.current;
            setStatus("Salvando…");
            try {
              await storage.save(session.key, snapshot);
              saved.current = snapshot;
              setError("");
            } catch (e) {
              setStatus("Falha ao salvar");
              setError(message(e));
              throw e;
            }
          }
          if (!session.readOnly) {
            setStatus("Salvo");
            if (announce) notify({ text: "Projeto salvo." });
          }
        });
      queue.current = task;
      return task;
    },
    [session.key, session.readOnly, storage, notify],
  );
  function mark(next: Project) {
    next = { ...next, updatedAt: new Date().toISOString() };
    current.current = next;
    setDoc(next);
    setStatus("Alterações pendentes");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void flush().catch(() => {});
    }, 800);
  }
  function edit(change: (draft: Project) => void) {
    if (session.readOnly) return;
    const previous = current.current,
      next = structuredClone(previous);
    change(next);
    next.sections.forEach((section, index) => {
      section.order = index;
      section.items.forEach((item, position) => {
        item.order = position;
      });
    });
    past.current = [...past.current.slice(-29), previous];
    future.current = [];
    mark(next);
  }
  function undo(redo = false) {
    const source = redo ? future : past,
      dest = redo ? past : future;
    const previous = source.current.pop();
    if (!previous) return;
    dest.current.push(current.current);
    mark(previous);
  }
  function restored(next: Project) {
    saved.current = current.current = next;
    setDoc(next);
    past.current = [];
    future.current = [];
    setStatus("Salvo");
    setError("");
  }
  useEffect(() => {
    const unload = (ev: BeforeUnloadEvent) => {
      if (current.current !== saved.current) {
        ev.preventDefault();
        ev.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    let active = true;
    const unlisten = isTauri()
      ? getCurrentWindow().onCloseRequested(async (event) => {
          event.preventDefault();
          if (!active) return;
          try {
            await flush();
            await getCurrentWindow().destroy();
          } catch (e) {
            setError(message(e));
          }
        })
      : undefined;
    return () => {
      active = false;
      clearTimeout(timer.current);
      window.removeEventListener("beforeunload", unload);
      void unlisten?.then((fn) => fn());
    };
  }, [flush]);
  return {
    doc,
    trackImport,
    edit,
    flush,
    status,
    error,
    restored,
    undo,
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  };
}
