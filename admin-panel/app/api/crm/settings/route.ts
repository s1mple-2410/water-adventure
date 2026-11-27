import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import {
  addStaffUser,
  getCrmDb,
  removeStaffUser,
  sanitizeCrmSettings,
  updateCrmSettings,
} from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({
    settings: sanitizeCrmSettings(db.settings),
    users: db.users,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });

  if (body.newPassword !== undefined && body.newPassword !== '' && String(body.newPassword).trim().length < 6) {
    return NextResponse.json({ error: 'New password must be at least 6 characters.' }, { status: 400 });
  }

  const settings = await updateCrmSettings(body);
  return NextResponse.json({ settings });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });

  if (body.action === 'add_user') {
    if (!String(body.name ?? '').trim() || !String(body.email ?? '').trim()) {
      return NextResponse.json({ error: 'Name and email are required.' }, { status: 400 });
    }
    const users = await addStaffUser({
      name: String(body.name),
      email: String(body.email),
      role: body.role || 'Operations',
    });
    return NextResponse.json({ users });
  }

  if (body.action === 'remove_user' && body.id) {
    const users = await removeStaffUser(String(body.id));
    return NextResponse.json({ users });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
