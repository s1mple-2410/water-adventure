import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { addRecordActivity, convertLeadToDeal, getCrmDb, updateLead } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const db = await getCrmDb();
  const lead = db.leads.find((l) => l.id === id);
  if (!lead) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
  return NextResponse.json({
    lead,
    activities: db.activities.filter((a) => a.recordKind === 'lead' && a.recordId === id),
    tasks: db.tasks.filter((t) => t.recordKind === 'lead' && t.recordId === id),
    notes: db.notes.filter((n) => n.recordKind === 'lead' && n.recordId === id),
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const lead = await updateLead(id, body, auth.session.name);
  if (!lead) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
  return NextResponse.json({ lead });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });

  if (body.action === 'convert') {
    const result = await convertLeadToDeal(id, body, auth.session.name);
    if (!result) return NextResponse.json({ error: 'Lead not found.' }, { status: 404 });
    return NextResponse.json(result);
  }

  if (body.action === 'activity') {
    const item = await addRecordActivity({
      recordKind: 'lead',
      recordId: id,
      type: body.type ?? 'comment',
      author: auth.session.name,
      title: String(body.title || 'Note added'),
      body: body.body ? String(body.body) : undefined,
    });
    return NextResponse.json({ activity: item }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
