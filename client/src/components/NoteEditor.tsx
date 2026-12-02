import { lazy, Suspense } from "react";
import { Box } from "theme-ui";
import type { NoteEditorProps } from "./RichEditor";

const RichEditor = lazy(() => import("./RichEditor"));

export function NoteEditor(props: NoteEditorProps) {
  return (
    <Suspense fallback={<Box sx={{ minHeight: (props.rows ?? 3) * 24 + 80 }} />}>
      <RichEditor {...props} />
    </Suspense>
  );
}
