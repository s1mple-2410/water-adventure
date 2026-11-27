import { NextResponse } from 'next/server';
import { requireCrmApi } from '@/lib/crm-api';
import {
  applySafetyBulkAction,
  declareSafetyEvent,
  getCrmDb,
  logSafetyMessage,
  resolveSafetyEvent,
  updateSafetyImpactTracking,
} from '@/lib/crm-store';

export const runtime = 'nodejs';

export async function GET() {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const db = await getCrmDb();
  return NextResponse.json({
    events: db.safetyEvents ?? [],
    deals: db.deals,
  });
}

export async function POST(req: Request) {
  const auth = await requireCrmApi();
  if ('error' in auth) return auth.error;
  const body = await req.json().catch(() => null);
  if (!body?.action) return NextResponse.json({ error: 'Action is required.' }, { status: 400 });

  if (body.action === 'declare') {
    if (!body.date || !body.reason) {
      return NextResponse.json({ error: 'Date and reason are required.' }, { status: 400 });
    }
    const event = await declareSafetyEvent(
      {
        centres: Array.isArray(body.centres) ? body.centres : ['jbr-1'],
        date: String(body.date),
        timeWindow: body.timeWindow || 'all',
        reason: String(body.reason),
        severity: body.severity || 'Hold',
        notes: body.notes ? String(body.notes) : undefined,
      },
      auth.session.name,
    );
    return NextResponse.json({ event }, { status: 201 });
  }

  if (body.action === 'bulk') {
    if (!body.eventId || !Array.isArray(body.dealIds) || !body.bulkAction) {
      return NextResponse.json({ error: 'eventId, dealIds, and bulkAction are required.' }, { status: 400 });
    }
    const event = await applySafetyBulkAction(
      String(body.eventId),
      {
        dealIds: body.dealIds.map(String),
        action: body.bulkAction,
        newDate: body.newDate ? String(body.newDate) : undefined,
        newTimePref: body.newTimePref ? String(body.newTimePref) : undefined,
      },
      auth.session.name,
    );
    if (!event) return NextResponse.json({ error: 'Safety event not found.' }, { status: 404 });
    return NextResponse.json({ event });
  }

  if (body.action === 'message') {
    if (!body.eventId || !body.dealId || !body.channel) {
      return NextResponse.json({ error: 'eventId, dealId, and channel are required.' }, { status: 400 });
    }
    const event = await logSafetyMessage(
      String(body.eventId),
      String(body.dealId),
      body.channel === 'SMS' ? 'SMS' : 'WhatsApp',
      String(body.messageBody || ''),
      auth.session.name,
    );
    if (!event) return NextResponse.json({ error: 'Impact record not found.' }, { status: 404 });
    return NextResponse.json({ event });
  }

  if (body.action === 'acknowledge') {
    if (!body.eventId || !body.dealId) {
      return NextResponse.json({ error: 'eventId and dealId are required.' }, { status: 400 });
    }
    const event = await updateSafetyImpactTracking(String(body.eventId), String(body.dealId), {
      acknowledged: body.acknowledged,
      rebooked: body.rebooked,
    });
    if (!event) return NextResponse.json({ error: 'Impact record not found.' }, { status: 404 });
    return NextResponse.json({ event });
  }

  if (body.action === 'resolve') {
    if (!body.eventId) return NextResponse.json({ error: 'eventId is required.' }, { status: 400 });
    const event = await resolveSafetyEvent(String(body.eventId), body.status === 'Active' ? 'Active' : 'Resolved');
    if (!event) return NextResponse.json({ error: 'Safety event not found.' }, { status: 404 });
    return NextResponse.json({ event });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}
