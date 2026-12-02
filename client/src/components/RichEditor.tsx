import { useEffect, useId, useRef, useState } from "react";
import { type Editor, Extension } from "@tiptap/core";
import { Markdown } from "@tiptap/markdown";
import { TextSelection } from "@tiptap/pm/state";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold, Code, Italic, Link as LinkIcon, List, ListIndentDecrease, ListIndentIncrease, ListOrdered, type LucideIcon, Quote,
  Redo2, Strikethrough, Underline as UnderlineIcon, Undo2, Unlink,
} from "lucide-react";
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
      link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
    }),
    Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    Placeholder.configure({ placeholder: () => latest.current.placeholder }),
    blockShortcuts,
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

function splitSelectedLines(editor: Editor) {
  const { state } = editor;
  const { from, to } = state.selection;
  const splits: number[] = [];
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (!node.isTextblock) return true;
    const breaks: number[] = [];
    node.forEach((child, offset) => { if (child.type.name === "hardBreak") breaks.push(pos + 1 + offset); });
    const first = breaks.findLast((b) => b < from) ?? -Infinity;
    const last = breaks.find((b) => b >= to) ?? Infinity;
    splits.push(...breaks.filter((b) => b >= first && b <= last));
    return false;
  });
  if (splits.length === 0) return;
  const tr = state.tr;
  for (const b of splits.reverse()) tr.delete(b, b + 1).split(b);
  // Keep each end on its own line, rather than letting it slide across the new paragraph boundary.
  const empty = from === to;
  tr.setSelection(TextSelection.create(tr.doc, tr.mapping.map(from, empty ? -1 : 1), tr.mapping.map(to, -1)));
  editor.view.dispatch(tr);
}

const toggleBlock = (editor: Editor, type: "bulletList" | "orderedList" | "blockquote") => {
  splitSelectedLines(editor);
  const chain = editor.chain().focus();
  if (type === "bulletList") return chain.toggleBulletList().run();
  if (type === "orderedList") return chain.toggleOrderedList().run();
  return chain.toggleBlockquote().run();
};

const blockShortcuts = Extension.create({
  name: "blockShortcuts",
  priority: 1000,
  addKeyboardShortcuts: () => ({
    "Mod-Shift-8": ({ editor }) => toggleBlock(editor, "bulletList"),
    "Mod-Shift-7": ({ editor }) => toggleBlock(editor, "orderedList"),
    "Mod-Shift-b": ({ editor }) => toggleBlock(editor, "blockquote"),
    // Inside a list, Tab never leaves the editor, even when the item can't move (a first item has
    // nothing above it to nest under). Outside a list it still moves focus, so keyboard users aren't trapped.
    Tab: ({ editor }) => editor.isActive("listItem") && (editor.commands.sinkListItem("listItem") || true),
    "Shift-Tab": ({ editor }) => editor.isActive("listItem") && (editor.commands.liftListItem("listItem") || true),
  }),
});

const MOD = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl+";

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      canIndent: e.can().sinkListItem("listItem"),
      canOutdent: e.isActive("listItem") && e.can().liftListItem("listItem"),
      code: e.isActive("code"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  function toggleLink() {
    if (state.link) {
      run().extendMarkRange("link").unsetLink().run();
      return;
    }
    const href = window.prompt("Link URL")?.trim();
    if (!href) return;
    if (editor.state.selection.empty) {
      run().insertContent({ type: "text", text: href, marks: [{ type: "link", attrs: { href } }] }).run();
    } else {
      run().setLink({ href }).run();
    }
  }

  return (
    <Flex
      role="toolbar"
      aria-label="Formatting"
      sx={{
        alignItems: "center", flexWrap: "wrap", gap: "2px", px: 1, py: 1,
        bg: "background", borderBottom: "1px solid", borderColor: "border", borderRadius: "4px 4px 0 0",
      }}
    >
      <ToolButton icon={Bold} label="Bold" shortcut={`${MOD}B`} pressed={state.bold} onClick={() => run().toggleBold().run()} />
      <ToolButton icon={Italic} label="Italic" shortcut={`${MOD}I`} pressed={state.italic} onClick={() => run().toggleItalic().run()} />
      <ToolButton icon={UnderlineIcon} label="Underline" shortcut={`${MOD}U`} pressed={state.underline} onClick={() => run().toggleUnderline().run()} />
      <ToolButton icon={Strikethrough} label="Strikethrough" shortcut={`${MOD}Shift+S`} pressed={state.strike} onClick={() => run().toggleStrike().run()} />
      <Divider />
      <ToolButton icon={List} label="Bulleted list" shortcut={`${MOD}Shift+8`} pressed={state.bulletList} onClick={() => toggleBlock(editor, "bulletList")} />
      <ToolButton icon={ListOrdered} label="Numbered list" shortcut={`${MOD}Shift+7`} pressed={state.orderedList} onClick={() => toggleBlock(editor, "orderedList")} />
      <ToolButton icon={ListIndentIncrease} label="Indent" shortcut="Tab" disabled={!state.canIndent} onClick={() => run().sinkListItem("listItem").run()} />
      <ToolButton icon={ListIndentDecrease} label="Outdent" shortcut="Shift+Tab" disabled={!state.canOutdent} onClick={() => run().liftListItem("listItem").run()} />
      <ToolButton icon={Quote} label="Quote" shortcut={`${MOD}Shift+B`} pressed={state.blockquote} onClick={() => toggleBlock(editor, "blockquote")} />
      <Divider />
      <ToolButton icon={Code} label="Code" shortcut={`${MOD}E`} pressed={state.code} onClick={() => run().toggleCode().run()} />
      <ToolButton icon={state.link ? Unlink : LinkIcon} label={state.link ? "Remove link" : "Link"} pressed={state.link} onClick={toggleLink} />
      <Box sx={{ ml: "auto", display: "flex", gap: "2px" }}>
        <ToolButton icon={Undo2} label="Undo" shortcut={`${MOD}Z`} disabled={!state.canUndo} onClick={() => run().undo().run()} />
        <ToolButton icon={Redo2} label="Redo" shortcut={`${MOD}Shift+Z`} disabled={!state.canRedo} onClick={() => run().redo().run()} />
      </Box>
    </Flex>
  );
}

function Divider() {
  return <Box aria-hidden sx={{ width: "1px", height: 18, bg: "border", mx: 1 }} />;
}

interface ToolButtonProps {
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolButton({ icon: Icon, label, shortcut, pressed, disabled, onClick }: ToolButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      title={shortcut ? `${label} (${shortcut})` : label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      sx={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30, height: 30, p: 0,
        color: pressed ? "primary" : "secondary", bg: pressed ? "muted" : "transparent",
        boxShadow: pressed ? "inset 0 0 0 1px #DCD5C5" : "none",
      }}
    >
      <Icon size={16} strokeWidth={pressed ? 2.5 : 2} aria-hidden />
    </Button>
  );
}
