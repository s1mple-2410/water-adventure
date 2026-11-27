import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import {
  getCrmDb,
  sanitizePaymentConfig,
  updatePaymentGatewayConfig,
} from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({
    config: sanitizePaymentConfig(db.paymentConfig),
    deals: db.deals,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  const config = await updatePaymentGatewayConfig(body);
  return NextResponse.json({ config });
}
