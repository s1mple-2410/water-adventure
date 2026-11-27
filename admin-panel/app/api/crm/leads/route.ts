import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createLead, deleteLeads, getCrmDb } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ leads: db.leads });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.firstName ?? '').trim()) {
    return NextResponse.json({ error: 'First name is required.' }, { status: 400 });
  }
  const lead = await createLead(body, auth.session.name);
  return NextResponse.json({ lead }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids) ? body.ids.map(String) : [];
  if (!ids.length) return NextResponse.json({ error: 'No IDs provided.' }, { status: 400 });
  const deleted = await deleteLeads(ids);
  return NextResponse.json({ deleted });
}
