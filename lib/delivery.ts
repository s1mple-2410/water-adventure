import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * Delivers a booking request / contact message to the business.
 *  1. If RESEND_API_KEY + NOTIFY_EMAIL_TO are set -> emails the team (and customer acknowledgement for bookings).
 *  2. Otherwise appends to .data/*.jsonl (local/dev) and logs. Serverless hosts have ephemeral disks,
 *     so configure email (or swap in a database) before launch. See README.
 * Returns how it was delivered so the UI never over-claims.
 */
export type DeliveryResult = { channel: 'email' | 'local-file' | 'log-only' };

async function sendEmail(to: string, subject: string, text: string, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? 'Water Adventure Dubai <onboarding@resend.dev>';
  if (!key) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, reply_to: replyTo }),
  });
  if (!res.ok) throw new Error(`Email provider error ${res.status}`);
  return true;
}

export async function deliver(
  kind: 'booking' | 'contact',
  record: Record<string, unknown>,
  email: { subject: string; text: string; customerEmail?: string; customerSubject?: string; customerText?: string },
): Promise<DeliveryResult> {
  const to = process.env.NOTIFY_EMAIL_TO;
  if (process.env.RESEND_API_KEY && to) {
    await sendEmail(to, email.subject, email.text, email.customerEmail);
    if (email.customerEmail && email.customerText) {
      try { await sendEmail(email.customerEmail, email.customerSubject ?? email.subject, email.customerText); } catch { /* ack is best-effort */ }
    }
    return { channel: 'email' };
  }
  try {
    const dir = path.join(process.cwd(), '.data');
    await fs.mkdir(dir, { recursive: true });
    await fs.appendFile(path.join(dir, `${kind}-requests.jsonl`), JSON.stringify({ at: new Date().toISOString(), ...record }) + '\n');
    return { channel: 'local-file' };
  } catch {
    console.log(`[${kind}]`, JSON.stringify(record));
    return { channel: 'log-only' };
  }
}
