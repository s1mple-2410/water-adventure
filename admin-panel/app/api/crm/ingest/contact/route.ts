import { NextResponse } from 'next/server';
import { parseAuthorizedIngestPayload } from '@/lib/crm-api';
import { syncContactEnquiryToCrm } from '@/lib/crm-store';

export const runtime = 'nodejs';

/**
 * POST /api/crm/ingest/contact
 * Protected webhook ingestion endpoint for authorized Water Adventure storefronts.
 */
export async function POST(req: Request) {
  const parsed = await parseAuthorizedIngestPayload(req);
  if ('error' in parsed) return parsed.error;

  await syncContactEnquiryToCrm(parsed.body);
  return NextResponse.json({ ok: true }, { status: 201 });
}
