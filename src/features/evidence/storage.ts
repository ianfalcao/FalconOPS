import { invoke } from "@tauri-apps/api/core";
import type { Attachment } from "./model";

export interface EvidenceFiles {
  store(key: string, file: File, limit: number): Promise<Attachment>;
  clipboard?(key: string, limit: number): Promise<Attachment>;
  openOriginal?(key: string, path: string): Promise<void>;
  read(key: string, path: string): Promise<Blob>;
}
export const nativeEvidence: EvidenceFiles = {
  clipboard: (key, limit) => invoke("evidence_clipboard", { key, limit }),
  openOriginal: (key, path) => invoke("evidence_open", { key, path }),
  async store(key, file, limit) {
    const bytes = await file.arrayBuffer();
    return invoke("evidence_import", bytes, {
      headers: {
        "x-project": encodeURIComponent(key),
        "x-filename": encodeURIComponent(file.name),
        "x-limit-mib": String(limit),
      },
    });
  },
  async read(key, path) {
    return new Blob([
      await invoke<ArrayBuffer>("evidence_read", { key, path }),
    ]);
  },
};
export function previewEvidence(): EvidenceFiles {
  const blobs = new Map<string, Blob>();
  return {
    async store(_key, file, limit) {
      if (!file.size || file.size > limit * 1024 * 1024)
        throw new Error("Evidência vazia ou acima do limite.");
      const data = await file.arrayBuffer();
      const sha256 = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
        (b) => b.toString(16).padStart(2, "0"),
      ).join("");
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const mime = (
        {
          png: "image/png",
          jpg: "image/jpeg",
          jpeg: "image/jpeg",
          webp: "image/webp",
          gif: "image/gif",
          pdf: "application/pdf",
          txt: "text/plain",
          log: "text/plain",
          csv: "text/plain",
          json: "text/plain",
          md: "text/plain",
          xml: "text/plain",
        } as Record<string, string>
      )[ext];
      if (!mime) throw new Error("Formato de arquivo incompatível.");
      const path = "evidence/" + sha256 + "." + ext;
      let thumb = "",
        width: number | undefined,
        height: number | undefined;
      if (mime.startsWith("image/")) {
        const bitmap = await createImageBitmap(file);
        try {
          width = bitmap.width;
          height = bitmap.height;
          if (width * height > 32_000_000)
            throw new Error("Imagem acima de 32 megapixels.");
          const scale = Math.min(1, 480 / Math.max(width, height)),
            canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(scale * width));
          canvas.height = Math.max(1, Math.round(scale * height));
          canvas
            .getContext("2d")!
            .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const small = await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob(
              (b) =>
                b ? resolve(b) : reject(new Error("Falha ao gerar miniatura.")),
              "image/webp",
            ),
          );
          thumb = "evidence/" + sha256 + "_thumb." + small.type.split("/")[1];
          blobs.set(thumb, small);
        } finally {
          bitmap.close();
        }
      }
      blobs.set(path, file);
      return {
        file: path,
        mime,
        size: file.size,
        sha256,
        thumb,
        width,
        height,
      };
    },
    async read(_key, path) {
      const blob = blobs.get(path);
      if (!blob) throw new Error("Arquivo indisponível.");
      return blob;
    },
  };
}
