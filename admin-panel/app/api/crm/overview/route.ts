import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { getCrmDb } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json(db);
}
