import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createDeal, deleteDeals, getCrmDb } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ deals: db.deals });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.contactName ?? '').trim() || !String(body.activitySlug ?? '').trim()) {
    return NextResponse.json({ error: 'Guest name and activity are required.' }, { status: 400 });
  }
  const deal = await createDeal(body, auth.session.name);
  return NextResponse.json({ deal }, { status: 201 });
}

export async function DELETE(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids) ? body.ids.map(String) : [];
  if (!ids.length) return NextResponse.json({ error: 'No IDs provided.' }, { status: 400 });
  const deleted = await deleteDeals(ids);
  return NextResponse.json({ deleted });
}
