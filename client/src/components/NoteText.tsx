import { useMemo } from "react";
import DOMPurify from "dompurify";
import { Marked } from "marked";
import { Box } from "theme-ui";
import { richText } from "./richText";

const marked = new Marked({ gfm: true, breaks: true });

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName === "A") {
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noreferrer");
  }
});

export function NoteText({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => DOMPurify.sanitize(marked.parse(text, { async: false })), [text]);
  return <Box className={className} sx={{ ...richText, whiteSpace: "normal" }} dangerouslySetInnerHTML={{ __html: html }} />;
}
