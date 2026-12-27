import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Raw HTML in the source is ignored, so stored text can never inject markup. */
export function Markdown({ children }: { children: string }) {
  return <div className="prose break-words"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>;
}
