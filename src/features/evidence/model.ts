import { z } from "zod";

const record = z.looseObject({
  id: z.string().min(1),
  file: z.string(),
  thumb: z.string().default(""),
  mime: z.string(),
  size: z.number().nonnegative(),
  sha256: z.string(),
  caption: z.string(),
  source: z.string().optional(),
  command: z.string().optional(),
  name: z.string().optional(),
  width: z.number().nullish(),
  height: z.number().nullish(),
  includeInReport: z.boolean(),
  order: z.number(),
  createdAt: z.string(),
});
// M1 archives can contain a verified file and hash without gallery metadata.
export const evidenceSchema = z.preprocess((value) => {
  if (
    !value ||
    typeof value !== "object" ||
    !("file" in value) ||
    typeof value.file !== "string"
  )
    return value;
  const name = value.file.split("/").pop() ?? value.file;
  return {
    id: value.file,
    thumb: "",
    mime: "application/octet-stream",
    size: 0,
    caption: name,
    includeInReport: true,
    order: 0,
    createdAt: "",
    ...value,
  };
}, record);
export type Evidence = z.infer<typeof evidenceSchema>;
export type Attachment = Pick<
  Evidence,
  "file" | "thumb" | "mime" | "size" | "sha256" | "width" | "height"
>;
export const evidenceTypes =
  ".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.log,.csv,.json,.md,.xml";
export function reference(e: Evidence) {
  const label = e.caption.replace(/[\\[\]\r\n]/g, " ");
  return "![" + label + "](evidence://" + encodeURIComponent(e.id) + ")";
}
export function removeReferences(notes: string, id: string) {
  return notes.replace(
    /!\[(?:\\.|[^\]\\])*\]\(evidence:\/\/([^\s)]+)\)/g,
    (full, ref) =>
      ref === encodeURIComponent(id) ? "[Evidência removida]" : full,
  );
}
