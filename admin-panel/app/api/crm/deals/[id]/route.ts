import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { addRecordActivity, getCrmDb, updateDeal } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const db = await getCrmDb();
  const deal = db.deals.find((d) => d.id === id);
  if (!deal) return NextResponse.json({ error: 'Deal not found.' }, { status: 404 });
  const contact = db.contacts.find((c) => c.id === deal.contactId) ?? null;
  return NextResponse.json({
    deal,
    contact,
    activities: db.activities.filter((a) => a.recordKind === 'deal' && a.recordId === id),
    tasks: db.tasks.filter((t) => t.recordKind === 'deal' && t.recordId === id),
    notes: db.notes.filter((n) => n.recordKind === 'deal' && n.recordId === id),
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const deal = await updateDeal(id, body, auth.session.name);
  if (!deal) return NextResponse.json({ error: 'Deal not found.' }, { status: 404 });
  return NextResponse.json({ deal });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });

  if (body.action === 'activity') {
    const item = await addRecordActivity({
      recordKind: 'deal',
      recordId: id,
      type: body.type ?? 'comment',
      author: auth.session.name,
      title: String(body.title || 'Comment added'),
      body: body.body ? String(body.body) : undefined,
    });
    return NextResponse.json({ activity: item }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
