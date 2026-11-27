import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createNote, deleteNote, getCrmDb, updateNote } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ notes: db.notes });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.title ?? '').trim()) {
    return NextResponse.json({ error: 'Note title is required.' }, { status: 400 });
  }
  const note = await createNote({
    title: String(body.title).trim(),
    content: String(body.content ?? ''),
    author: auth.session.name,
    recordKind: body.recordKind || undefined,
    recordId: body.recordId || undefined,
    recordLabel: body.recordLabel || undefined,
  });
  return NextResponse.json({ note }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.id) return NextResponse.json({ error: 'Note ID is required.' }, { status: 400 });
  const { id, ...patch } = body;
  const note = await updateNote(String(id), patch);
  if (!note) return NextResponse.json({ error: 'Note not found.' }, { status: 404 });
  return NextResponse.json({ note });
}

export async function DELETE(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.id) return NextResponse.json({ error: 'Note ID is required.' }, { status: 400 });
  const ok = await deleteNote(String(body.id));
  return NextResponse.json({ ok });
}
