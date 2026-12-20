import { useEffect, useState } from 'react';
import type { Note } from '@notes/contract';
import { listNotes } from './api';
import { NoteList } from './NoteList';

export function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listNotes().then((res) => setNotes(res.notes), (err: unknown) => setError(String(err)));
  }, []);

  return error ? <p role="alert">{error}</p> : <NoteList notes={notes} />;
}
