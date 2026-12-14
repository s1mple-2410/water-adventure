import 'server-only';
import { NextResponse } from 'next/server';
import { getCrmSession, type CrmSession } from './crm-auth';

const DEFAULT_BRIDGE_SECRET = 'wad-internal-bridge-2026';

export async function requireCrmApi(): Promise<{ session: CrmSession } | { error: NextResponse }> {
  const session = await getCrmSession();
  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { session };
}

/**
 * Validates incoming storefront webhook requests for Water Adventure CRM.
 * Rejects missing/invalid secrets and foreign-store payloads (e.g. Solari).
 */
export async function parseAuthorizedIngestPayload(
  req: Request,
): Promise<{ body: Record<string, unknown> } | { error: NextResponse }> {
  const expected = process.env.CRM_WEBHOOK_SECRET || DEFAULT_BRIDGE_SECRET;
  const provided =
    req.headers.get('x-crm-secret') || req.headers.get('x-crm-webhook-secret') || '';
  if (provided !== expected) {
    return { error: NextResponse.json({ error: 'Unauthorized: invalid CRM webhook secret.' }, { status: 401 }) };
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return { error: NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 }) };
  }

  const record = body as Record<string, unknown>;
  const ref = String(record.reference ?? record.sourceRef ?? '').trim();
  const site = String(record.sourceApp ?? record.site ?? record.brand ?? '').trim();
  if (/^SOL-/i.test(ref) || /solari/i.test(site)) {
    return { error: NextResponse.json({ error: 'Forbidden: foreign store payload rejected.' }, { status: 403 }) };
  }

  return { body: record };
}
