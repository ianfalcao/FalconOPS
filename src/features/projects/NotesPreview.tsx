import Markdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEvidence } from "../evidence/context";
import { Picture } from "../evidence/Picture";
export default function NotesPreview({ text }: { text: string }) {
  const { doc } = useEvidence();
  return (
    <Markdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      urlTransform={(url) =>
        url.startsWith("evidence://") ? url : defaultUrlTransform(url)
      }
      components={{
        img: ({ src, alt }) => {
          if (typeof src !== "string" || !src.startsWith("evidence://"))
            return <span>{alt}</span>;
          const item = doc.evidence.find(
            (e) => encodeURIComponent(e.id) === src.slice(11),
          );
          return item ? (
            <Picture e={item} />
          ) : (
            <span>Evidência indisponível · {alt}</span>
          );
        },
        a: ({ children }) => <span>{children}</span>,
        input: () => null,
      }}
    >
      {text || "Nenhuma nota."}
    </Markdown>
  );
}
