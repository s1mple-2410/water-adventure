import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { getCrmDb, updateContact } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const db = await getCrmDb();
  const contact = db.contacts.find((c) => c.id === id);
  if (!contact) return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
  const deals = db.deals.filter((d) => d.contactId === id);
  const notes = db.notes.filter((n) => n.recordKind === 'contact' && n.recordId === id);
  const tasks = db.tasks.filter((t) => t.recordKind === 'contact' && t.recordId === id);
  return NextResponse.json({ contact, deals, notes, tasks });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const contact = await updateContact(id, body);
  if (!contact) return NextResponse.json({ error: 'Contact not found.' }, { status: 404 });
  return NextResponse.json({ contact });
}
