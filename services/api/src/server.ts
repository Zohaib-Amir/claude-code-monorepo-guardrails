import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { CreateNoteRequest } from '@notes/contract';
import { createNote, listNotes } from './notes.js';

function isCreateNoteRequest(value: unknown): value is CreateNoteRequest {
  return typeof value === 'object' && value !== null && typeof (value as { title?: unknown }).title === 'string';
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

function send(res: ServerResponse, status: number, payload: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(payload));
}

export const server = createServer(async (req, res) => {
  if (req.url !== '/notes') return send(res, 404, { error: 'not found' });
  if (req.method === 'GET') return send(res, 200, listNotes());
  if (req.method !== 'POST') return send(res, 405, { error: 'method not allowed' });

  const body = await readJson(req).catch(() => undefined);
  if (!isCreateNoteRequest(body)) return send(res, 400, { error: 'title must be a string' });
  return send(res, 201, createNote(body));
});
