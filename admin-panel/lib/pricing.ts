import type { Activity, PriceOption } from './activity-data';

export const formatAED = (n: number) => `AED ${n.toLocaleString('en-US')}`;

export function guestLimits(opt: PriceOption) {
  return { min: opt.minGuests ?? 1, max: opt.maxGuests ?? 10 };
}

export function clampGuests(opt: PriceOption, guests: number) {
  const { min, max } = guestLimits(opt);
  return Math.min(max, Math.max(min, guests));
}

export function priceFor(opt: PriceOption, guests: number) {
  const g = clampGuests(opt, guests);
  switch (opt.unit) {
    case 'person': return opt.price * g;
    case 'jetski': return opt.price * Math.ceil(g / 2);
    case 'group': return opt.price;
  }
}

export function unitLabel(opt: PriceOption) {
  return opt.unit === 'person' ? 'per person' : opt.unit === 'jetski' ? 'per jet ski (up to 2 riders)' : 'per booking';
}

export function startingPrice(a: Activity) {
  return Math.min(...a.options.map((o) => o.price));
}

export function durationLabel(min: number | null) {
  if (min == null) return null;
  return min === 60 ? '1 hour' : `${min} min`;
}

/** Shortest published duration across options, or null if none is published. */
export function activityDuration(a: Activity) {
  const ds = a.options.map((o) => o.durationMin).filter((d): d is number => d != null);
  if (!ds.length) return null;
  const min = Math.min(...ds), max = Math.max(...ds);
  return min === max ? durationLabel(min)! : `${durationLabel(min)} – ${durationLabel(max)}`;
}

export const policyText: Record<Activity['policy'], string[]> = {
  standard: [
    'Payments are non-refundable once confirmed; no cancellation or refund applies.',
    'Date or time amendments are accepted up to 48 hours before your session (72 hours for group bookings), subject to availability, via booking@wateradventure.ae or WhatsApp.',
    'Late arrivals and no-shows are not refunded. Sessions are subject to weather and sea conditions.',
  ],
  jetski: [
    'Tickets are non-refundable once confirmed.',
    'Date or time amendments are accepted up to 48 hours in advance, subject to availability, via booking@wateradventure.ae or WhatsApp.',
    'Bookings are subject to weather and sea conditions.',
  ],
  jetboat: [
    'Tickets are non-refundable once confirmed.',
    'Date or time amendments are accepted up to 48 hours before, subject to availability, via booking@wateradventure.ae or WhatsApp.',
    'If the company cancels or postpones for weather or authority warnings, a full refund or free reschedule applies.',
  ],
};
