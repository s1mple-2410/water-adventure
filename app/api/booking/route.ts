import { NextResponse } from 'next/server';
import { getActivity } from '@/lib/activities';
import { clampGuests, durationLabel, formatAED, priceFor } from '@/lib/pricing';
import { timePrefs, validateChoice, validateDetails } from '@/lib/validation';
import { deliver } from '@/lib/delivery';
import { centreById } from '@/lib/centres';
import { forwardToCrm } from '@/lib/crm-forward';

export const runtime = 'nodejs';

/**
 * POST /api/booking
 * Creates a booking REQUEST (not a confirmed booking). The price is recomputed on the server from
 * lib/activities.ts, so the client can never set its own price. A confirmed booking only exists once a
 * live availability + payment backend reports success (see README "Connecting live booking and payment").
 */
export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }

  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  const activity = getActivity(String(body.activity ?? ''));
  const option = activity?.options.find((o) => o.id === body.option);
  if (!activity || !option) return NextResponse.json({ error: 'Unknown activity or package.' }, { status: 400 });

  const name = String(body.name ?? body.customer?.name ?? '').trim();
  const email = String(body.email ?? body.customer?.email ?? '').trim();
  const phone = String(body.phone ?? body.customer?.phone ?? '').trim();
  const notes = String(body.notes ?? body.customer?.notes ?? '').trim();
  const accepted = Boolean(body.accepted ?? body.customer?.accepted ?? true);

  const normalized = {
    ...body,
    name,
    email,
    phone,
    notes,
    accepted,
  };

  const guests = clampGuests(option, Number(body.guests));
  const errors = { ...validateChoice({ date: body.date, guests }), ...validateDetails(normalized) };
  if (!accepted) (errors as Record<string, string>).accepted = 'Please accept the booking conditions.';
  if (Object.keys(errors).length) return NextResponse.json({ error: 'Please fix the highlighted fields.', fields: errors }, { status: 422 });

  const pref = timePrefs.find((t) => t.id === body.timePref)?.label ?? 'Flexible';
  const total = priceFor(option, guests);
  const reference = `WAD-REQ-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  const centre = (body.centre ? centreById(String(body.centre)) : null) ?? centreById(activity.centre);
  const dur = durationLabel(option.durationMin) ?? 'duration to be confirmed';

  const summary = [
    `Reference: ${reference}`,
    `Activity: ${activity.name}: ${option.label} (${dur})`,
    `Date: ${body.date} · Preferred time: ${pref}${body.slot ? ` · Slot: ${body.slot}` : ''}`,
    `Participants: ${guests}`,
    `${option.fromPrice ? 'Estimated total (final price to be confirmed)' : 'Total'}: ${formatAED(total)}`,
    `Location: ${centre.name}`,
  ].join('\n');

  const billingLines = body.billing
    ? [
        `Billing Name: ${body.billing.firstName ?? ''} ${body.billing.lastName ?? ''}`.trim(),
        body.billing.company ? `Company: ${body.billing.company}` : '',
        body.billing.address ? `Address: ${body.billing.address}${body.billing.apartment ? `, ${body.billing.apartment}` : ''}, ${body.billing.city ?? ''}, ${body.billing.country ?? ''}` : '',
        body.billing.idType ? `ID Type: ${body.billing.idType}` : '',
      ].filter(Boolean).join('\n')
    : '';

  const record = {
    reference, status: 'request_received', activity: activity.slug, option: option.id, centre: centre.id, centreName: centre.name, date: body.date,
    timePref: body.timePref, slot: body.slot ?? null, guests, estimatedTotalAED: total,
    customer: { name, email, phone, notes },
    billing: body.billing ?? null,
  };

  try {
    const delivery = await deliver('booking', record, {
      subject: `New booking request ${reference}: ${activity.name}`,
      text: `${summary}\n\nCustomer: ${name}\nEmail: ${email}\nPhone: ${phone}\nNotes: ${notes}${billingLines ? `\n\n${billingLines}` : ''}`,
      customerEmail: email,
      customerSubject: `We received your request ${reference}`,
      customerText: `Hi ${name},\n\nThanks. We received your booking REQUEST. It is not confirmed yet. Our team will contact you to confirm availability${option.fromPrice ? ' and the final price' : ''}.\n\n${summary}\n\nQuestions? WhatsApp +971 54 411 5599 or reply to this email.`,
    });
    await forwardToCrm('booking', record);
    return NextResponse.json({ ok: true, status: 'request_received', reference, total, delivery: delivery.channel });
  } catch (err) {
    console.error('booking delivery failed', err);
    return NextResponse.json({ error: 'We could not send your request. Please try again or message us on WhatsApp.' }, { status: 502 });
  }
}
