import { NextResponse } from 'next/server';
import { syncBookingToCrm } from '@/lib/crm-store';

export const runtime = 'nodejs';

/**
 * POST /api/crm/ingest/booking
 * Public/webhook ingestion endpoint so any storefront (apps/website, Shopify, WooCommerce, etc.)
 * can push orders or booking requests into this standalone CRM Admin Panel.
 */
export async function POST(req: Request) {
  const expectedSecret = process.env.CRM_WEBHOOK_SECRET || '';
  if (expectedSecret) {
    const provided = req.headers.get('x-crm-secret') || '';
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: 'Invalid webhook secret.' }, { status: 401 });
    }
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  await syncBookingToCrm(body as Record<string, unknown>);
  return NextResponse.json({ ok: true }, { status: 201 });
}
