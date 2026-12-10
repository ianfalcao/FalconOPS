import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
export default function NotesPreview({ text }: { text: string }) {
  return (
    <Markdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      components={{
        img: ({ alt }) => <span>{alt}</span>,
        a: ({ children }) => <span>{children}</span>,
        input: () => null,
      }}
    >
      {text || "Nenhuma nota."}
    </Markdown>
  );
}
