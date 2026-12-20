import type { Note } from '@notes/contract';

export function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) return <p>No notes yet.</p>;
  return (
    <ul>
      {notes.map((note) => (
        <li key={note.id}>
          <input type="checkbox" checked={note.done} readOnly /> {note.title}
        </li>
      ))}
    </ul>
  );
}
