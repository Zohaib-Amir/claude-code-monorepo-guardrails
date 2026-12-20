import type { CreateNoteRequest, ListNotesResponse, Note } from '@notes/contract';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'content-type': 'application/json' },
  });
  if (!res.ok) throw new Error(`${init?.method ?? 'GET'} ${path} failed with ${res.status}`);
  return (await res.json()) as T;
}

export const listNotes = () => request<ListNotesResponse>('/notes');

export const createNote = (body: CreateNoteRequest) =>
  request<Note>('/notes', { method: 'POST', body: JSON.stringify(body) });
