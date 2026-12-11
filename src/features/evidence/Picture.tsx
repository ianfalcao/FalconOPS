import { useEffect, useRef, useState } from "react";
import { useEvidence } from "./context";
import type { Evidence } from "./model";
export function Picture({ e, full = false }: { e: Evidence; full?: boolean }) {
  const { files, projectKey } = useEvidence(),
    host = useRef<HTMLSpanElement>(null);
  const [image, setImage] = useState(""),
    [failed, setFailed] = useState(false);
  const path = full ? e.file : e.thumb;
  useEffect(() => {
    setImage("");
    setFailed(false);
    if (!path) return;
    let live = true,
      url = "";
    async function load() {
      try {
        const blob = await files.read(projectKey, path);
        if (!live) return;
        url = URL.createObjectURL(blob);
        setImage(url);
      } catch {
        if (live) setFailed(true);
      }
    }
    let observer: IntersectionObserver | undefined;
    if (full || !window.IntersectionObserver) {
      void load();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((x) => x.isIntersecting)) {
            observer?.disconnect();
            void load();
          }
        },
        { rootMargin: "160px" },
      );
      if (host.current) observer.observe(host.current);
    }
    return () => {
      live = false;
      observer?.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, projectKey, files, full]);
  return (
    <span className="evidence-picture" ref={host}>
      {image && !failed ? (
        <img src={image} alt={e.caption} onError={() => setFailed(true)} />
      ) : failed ? (
        "Imagem indisponível"
      ) : path ? (
        "Carregando imagem…"
      ) : (
        e.mime
      )}
    </span>
  );
}
