import { useState, useEffect, useRef } from "react";
import {
  GlobalWorkerOptions,
  getDocument,
  type RenderTask,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { message } from "../projects/model";
GlobalWorkerOptions.workerSrc = worker;

export default function Preview({ file }: { file: Blob }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [page, setPage] = useState(1);
  const [document, setDocument] = useState<PDFDocumentProxy>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    let task: ReturnType<typeof getDocument> | undefined;
    file
      .arrayBuffer()
      .then(async (data) => {
        if (!active) return;
        task = getDocument({ data });
        const doc = await task.promise;
        if (active) setDocument(doc);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
      void task?.destroy();
    };
  }, [file]);
  useEffect(() => {
    if (!document) return;
    let active = true;
    let task: RenderTask | undefined;
    async function draw() {
      const sheet = await document!.getPage(page);
      if (!active || !canvas.current) return;
      const viewport = sheet.getViewport({ scale: 1.6 });
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      task = sheet.render({ canvas: canvas.current, viewport });
      await task.promise;
    }
    void draw().catch((e) => {
      if (active) setError(message(e));
    });
    return () => {
      active = false;
      task?.cancel();
    };
  }, [document, page]);
  if (error)
    return (
      <p role="alert" className="error">
        {error}
      </p>
    );
  if (!document) return <p>Carregando páginas…</p>;
  return (
    <div>
      <div className="line">
        <button
          className="text-action"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          Anterior
        </button>
        <span>
          Página {page} de {document.numPages}
        </span>
        <button
          className="text-action"
          disabled={page === document.numPages}
          onClick={() => setPage(page + 1)}
        >
          Próxima
        </button>
      </div>
      <canvas
        className="w-full"
        ref={canvas}
        aria-label={"Prévia da página " + page}
      />
    </div>
  );
}
