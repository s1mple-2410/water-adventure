import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import { markNotificationsRead } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => ({}));
  await markNotificationsRead(body?.id ? String(body.id) : undefined);
  return NextResponse.json({ ok: true });
}
