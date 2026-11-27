import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * GET /api/availability?activity=jet-ski&option=30&date=2026-12-01&guests=2
 *
 * Adapter for a live availability system. With AVAILABILITY_API_URL unset (the default) it returns
 * { source: 'none' } and the UI shows "preferred time window" instead of fake slots.
 *
 * Expected upstream response: { slots: [{ time: "10:00", remaining: 4 }] }
 * Edit the mapping below to match your booking system (FareHarbor, Bókun, Rezdy, custom...).
 */
export async function GET(req: Request) {
  const base = process.env.AVAILABILITY_API_URL;
  if (!base) return NextResponse.json({ source: 'none', slots: [] });

  const url = new URL(req.url);
  const upstream = new URL(base);
  for (const k of ['activity', 'option', 'date', 'guests']) {
    const v = url.searchParams.get(k);
    if (v) upstream.searchParams.set(k, v);
  }
  try {
    const res = await fetch(upstream, {
      headers: { Authorization: `Bearer ${process.env.AVAILABILITY_API_KEY ?? ''}` },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    return NextResponse.json({ source: 'live', slots: Array.isArray(data.slots) ? data.slots : [] });
  } catch {
    return NextResponse.json({ source: 'error', slots: [] });
  }
}
