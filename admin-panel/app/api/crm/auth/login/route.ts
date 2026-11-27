import { NextResponse } from 'next/server';
import {
  CRM_SESSION_COOKIE,
  createSessionToken,
  getCrmSession,
  getStaffCredentials,
  verifyStaffLogin,
  verifyStaffPasswordHash,
} from '@/lib/crm-auth';
import { getCrmDb } from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const session = await getCrmSession();
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  return NextResponse.json({ authenticated: true, user: session });
}

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const email = String(body.email ?? '');
  const password = String(body.password ?? '');
  const db = await getCrmDb();
  const customHash = db.settings?.adminPasswordHash;
  const valid = customHash
    ? verifyStaffPasswordHash(email, password, customHash)
    : verifyStaffLogin(email, password);
  if (!valid) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const creds = getStaffCredentials();
  const token = createSessionToken({ email: creds.email, name: creds.name, role: 'Admin' });
  const isHttps = req.headers.get('x-forwarded-proto') === 'https' || req.url.startsWith('https://');
  const res = NextResponse.json({ ok: true, user: { email: creds.email, name: creds.name, role: 'Admin' } });
  res.cookies.set(CRM_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
