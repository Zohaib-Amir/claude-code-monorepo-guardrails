import type { CreateNoteRequest, ListNotesResponse, Note } from '@notes/contract';

// In-memory store; this service is a stand-in and has no database.
const notes: Note[] = [];

export function listNotes(): ListNotesResponse {
  return { notes };
}

export function createNote(body: CreateNoteRequest): Note {
  const note: Note = {
    id: String(notes.length + 1),
    title: body.title,
    done: false,
    createdAt: new Date().toISOString(),
  };
  notes.push(note);
  return note;
}
