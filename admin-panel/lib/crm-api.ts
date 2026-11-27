import 'server-only';
import { NextResponse } from 'next/server';
import { getCrmSession, type CrmSession } from './crm-auth';

export async function requireCrmApi(): Promise<{ session: CrmSession } | { error: NextResponse }> {
  const session = await getCrmSession();
  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { session };
}
