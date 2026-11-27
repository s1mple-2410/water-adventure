import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { createInvoice, getCrmDb, updateInvoice } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({ invoices: db.invoices ?? [] });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body || !String(body.customerName ?? '').trim() || !Array.isArray(body.items) || !body.items.length) {
    return NextResponse.json({ error: 'Customer name and at least one line item are required.' }, { status: 400 });
  }
  const invoice = await createInvoice(body);
  return NextResponse.json({ invoice }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.id) return NextResponse.json({ error: 'Invoice ID is required.' }, { status: 400 });
  const { id, ...patch } = body;
  const invoice = await updateInvoice(String(id), patch);
  if (!invoice) return NextResponse.json({ error: 'Invoice not found.' }, { status: 404 });
  return NextResponse.json({ invoice });
}
