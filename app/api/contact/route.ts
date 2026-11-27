import { NextResponse } from 'next/server';
import { validateContact } from '@/lib/validation';
import { deliver } from '@/lib/delivery';
import { forwardToCrm } from '@/lib/crm-forward';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid request.' }, { status: 400 }); }
  if (body.website) return NextResponse.json({ ok: true }); // honeypot

  const errors = validateContact(body);
  if (Object.keys(errors).length) return NextResponse.json({ error: 'Please fix the highlighted fields.', fields: errors }, { status: 422 });

  try {
    const reference = `WAD-ENQ-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const record = { reference, name: body.name, email: body.email, phone: body.phone ?? '', message: body.message };
    const delivery = await deliver('contact', record, {
      subject: `Website enquiry from ${body.name}`,
      text: `Name: ${body.name}\nEmail: ${body.email}\nPhone: ${body.phone ?? ''}\n\n${body.message}`,
      customerEmail: body.email,
    });
    await forwardToCrm('contact', record);
    return NextResponse.json({ ok: true, delivery: delivery.channel });
  } catch (err) {
    console.error('contact delivery failed', err);
    return NextResponse.json({ error: 'We could not send your message. Please email info@wateradventure.ae or use WhatsApp.' }, { status: 502 });
  }
}
