import { NextResponse } from 'next/server';
import { parseAuthorizedIngestPayload } from '@/lib/crm-api';
import { syncBookingToCrm } from '@/lib/crm-store';

export const runtime = 'nodejs';

/**
 * POST /api/crm/ingest/booking
 * Protected webhook ingestion endpoint for authorized Water Adventure storefronts.
 */
export async function POST(req: Request) {
  const parsed = await parseAuthorizedIngestPayload(req);
  if ('error' in parsed) return parsed.error;

  await syncBookingToCrm(parsed.body);
  return NextResponse.json({ ok: true }, { status: 201 });
}
