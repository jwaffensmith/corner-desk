import { useState, type FormEvent } from "react";
import { Box, Button, Flex, Input, Label, Text } from "theme-ui";
import { type BookNote, errorMessage, useDeleteBookNote, useUpdateBookNote } from "../api";
import { Dialog } from "../components/Dialog";
import { NoteEditor } from "../components/NoteEditor";
import { KindPicker } from "./KindPicker";

export function NoteDialog({ note, onClose }: { note: BookNote; onClose: () => void }) {
  const update = useUpdateBookNote();
  const remove = useDeleteBookNote();
  const [text, setText] = useState(note.text);
  const [location, setLocation] = useState(note.location ?? "");
  const [kind, setKind] = useState(note.kind);
  const [answer, setAnswer] = useState(note.answer ?? "");
  const [error, setError] = useState<string | null>(null);
  const wondering = kind === "WONDERING";
  const noun = wondering ? "wondering" : "note";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!text.trim()) {
      setError(`Write the ${noun} first.`);
      return;
    }
    try {
      await update.mutateAsync({
        id: note.id, text, location: location.trim() || null, kind, answer: (wondering && answer.trim()) || null,
      });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog title={`Edit ${noun}`} onClose={onClose}>
      <Flex as="form" onSubmit={submit} sx={{ flexDirection: "column", gap: 3 }}>
        <NoteEditor label={wondering ? "Wondering" : "Note"} rows={4} value={text} onChange={setText} />
        <Box>
          <Label htmlFor="n-location">Chapter or page (optional)</Label>
          <Input id="n-location" value={location} onChange={(e) => setLocation(e.target.value)} />
        </Box>
        {wondering && (
          <NoteEditor label="What the book says (optional)" rows={3} value={answer} onChange={setAnswer} />
        )}
        <KindPicker value={kind} onChange={setKind} />
        {error && <Text role="alert" sx={{ color: "alert" }}>{error}</Text>}
        <Flex sx={{ gap: 2 }}>
          <Button type="submit">Save</Button>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            type="button"
            variant="ghost"
            sx={{ ml: "auto" }}
            onClick={() => window.confirm(`Delete this ${noun}?`) && remove.mutateAsync(note.id).then(onClose)}
          >
            Delete
          </Button>
        </Flex>
      </Flex>
    </Dialog>
  );
}
