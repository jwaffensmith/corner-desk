import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { type Editor, Extension } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Box, Button, Flex, Label } from "theme-ui";
import { richText } from "./richText";

export interface NoteEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  onBlur?: () => void;
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  rows?: number;
}

export default function RichEditor({ value, onChange, onBlur, label, ariaLabel, placeholder = "", rows = 3 }: NoteEditorProps) {
  const labelId = useId();
  const latest = useRef({ onChange, onBlur, placeholder });
  latest.current = { onChange, onBlur, placeholder };
  const emitted = useRef(value);

  const [extensions] = useState(() => [
    StarterKit.configure({
      heading: false,
      horizontalRule: false,
      underline: false,
      link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
    }),
    Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    Placeholder.configure({ placeholder: () => latest.current.placeholder }),
    Extension.create({
      name: "submitShortcut",
      addKeyboardShortcuts: () => ({
        "Mod-Enter": ({ editor }) => {
          const form = editor.view.dom.closest("form");
          form?.requestSubmit();
          return !!form;
        },
      }),
    }),
  ]);

  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        ...(label ? { "aria-labelledby": labelId } : { "aria-label": ariaLabel ?? "" }),
      },
    },
    onUpdate: ({ editor }) => {
      emitted.current = editor.isEmpty ? "" : editor.getMarkdown();
      latest.current.onChange(emitted.current);
    },
    onBlur: () => latest.current.onBlur?.(),
  });

  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  // The placeholder only repaints on a transaction, so nudge it when the text changes.
  useEffect(() => {
    if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr);
  }, [editor, placeholder]);

  return (
    <Box>
      {label && <Label id={labelId} onClick={() => editor.commands.focus()}>{label}</Label>}
      <Box
        sx={{
          border: "1px solid", borderColor: "border", borderRadius: 4, bg: "white",
          "&:focus-within": { outline: "2px solid", outlineColor: "accent", outlineOffset: 1 },
          "& .ProseMirror": {
            ...richText, px: 3, py: "10px", fontSize: "16px", lineHeight: "body", outline: "none", minHeight: rows * 24 + 20,
          },
          "& .ProseMirror p.is-editor-empty:first-of-type::before": {
            content: "attr(data-placeholder)", color: "secondary", float: "left", height: 0, pointerEvents: "none",
          },
        }}
      >
        <Toolbar editor={editor} />
        <EditorContent editor={editor} />
      </Box>
    </Box>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      link: e.isActive("link"),
    }),
  });

  function toggleLink() {
    if (active.link) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    const href = window.prompt("Link URL")?.trim();
    if (!href) return;
    const chain = editor.chain().focus();
    if (editor.state.selection.empty) {
      chain.insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      chain.setLink({ href }).run();
    }
  }

  return (
    <Flex role="toolbar" aria-label="Formatting" sx={{ gap: 1, px: 1, py: 1, borderBottom: "1px solid", borderColor: "muted" }}>
      <ToolButton label="Bold" shortcut="⌘B" pressed={active.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
        <b>B</b>
      </ToolButton>
      <ToolButton label="Italic" shortcut="⌘I" pressed={active.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
        <i>I</i>
      </ToolButton>
      <ToolButton label="Bulleted list" pressed={active.bulletList} onClick={() => editor.chain().focus().toggleBulletList().run()}>
        •
      </ToolButton>
      <ToolButton label="Numbered list" pressed={active.orderedList} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
        1.
      </ToolButton>
      <ToolButton label={active.link ? "Remove link" : "Link"} pressed={active.link} onClick={toggleLink}>
        Link
      </ToolButton>
    </Flex>
  );
}

interface ToolButtonProps {
  label: string;
  shortcut?: string;
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ToolButton({ label, shortcut, pressed, onClick, children }: ToolButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={label}
      aria-pressed={pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      sx={{ minWidth: 28, height: 28, px: 2, py: 0, fontSize: 1, color: pressed ? "primary" : "secondary", bg: pressed ? "muted" : "transparent" }}
    >
      {children}
    </Button>
  );
}
