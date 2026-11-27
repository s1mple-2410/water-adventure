import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createContact, getCrmDb } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ contacts: db.contacts, deals: db.deals });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.fullName ?? '').trim()) {
    return NextResponse.json({ error: 'Full name is required.' }, { status: 400 });
  }
  const contact = await createContact(body);
  return NextResponse.json({ contact }, { status: 201 });
}
