import 'server-only';

const DEFAULT_BRIDGE_SECRET = 'wad-internal-bridge-2026';

/**
 * Forwards storefront bookings and contact enquiries to the connected admin-panel CRM.
 * Non-fatal: storefront requests never fail if the CRM server is offline or unconfigured.
 */
export async function forwardToCrm(kind: 'booking' | 'contact', payload: Record<string, unknown>) {
  const baseUrl = (process.env.CRM_API_URL || 'http://localhost:3001').replace(/\/$/, '');
  const secret = process.env.CRM_WEBHOOK_SECRET || DEFAULT_BRIDGE_SECRET;
  try {
    await fetch(`${baseUrl}/api/crm/ingest/${kind}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-crm-secret': secret,
        'x-crm-webhook-secret': secret,
      },
      body: JSON.stringify({
        sourceApp: 'water-adventure-dubai',
        ...payload,
      }),
    });
  } catch (err) {
    console.error(`crm ${kind} forward failed`, err);
  }
}
