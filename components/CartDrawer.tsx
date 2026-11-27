'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from './CartProvider';
import { formatAED } from '@/lib/pricing';
import { site, whatsappLink } from '@/lib/site';
import { validateDetails } from '@/lib/validation';
import { trackEvent } from '@/lib/analytics';

export default function CartDrawer() {
  const { items, invoices, open, setOpen, removeItem, clearCart, saveInvoice } = useCart();
  const [d, setD] = useState({ name: '', email: '', phone: '', notes: '' });
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [refs, setRefs] = useState<string[] | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  if (!open) return null;

  const grandTotal = items.reduce((sum, i) => sum + i.total, 0);

  const submitAll = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = { ...validateDetails(d) };
    if (!accepted) errs.accepted = 'Please accept the booking conditions.';
    setErrors(errs);
    if (Object.keys(errs).length || !items.length) return;

    setBusy(true);
    setServerError('');
    try {
      const created: string[] = [];
      const invoicedItems: (typeof items[number] & { reference: string })[] = [];
      for (const item of items) {
        const res = await fetch('/api/booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            activity: item.slug,
            option: item.optionId,
            centre: item.centreId,
            guests: item.guests,
            date: item.date,
            timePref: item.timePref,
            slot: item.timeLabel,
            ...d,
            accepted,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `Could not submit ${item.name}`);
        created.push(data.reference);
        invoicedItems.push({ ...item, reference: data.reference });
      }
      const [firstName, ...rest] = d.name.trim().split(/\s+/);
      saveInvoice({
        invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`,
        issuedAt: new Date().toISOString(),
        status: 'request_received',
        items: invoicedItems,
        totalAED: grandTotal,
        billing: {
          firstName: firstName || d.name,
          lastName: rest.join(' ') || '-',
          country: 'United Arab Emirates',
          address: 'JBR Beach, Dubai',
          city: 'Dubai',
          phone: d.phone,
          email: d.email,
          notes: d.notes,
        },
        paymentMethod: 'pay_at_centre',
      });
      trackEvent('trip_cart_request_submitted', { count: items.length, total_aed: grandTotal });
      setRefs(created);
      clearCart();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong. Please try again or use WhatsApp.');
    } finally {
      setBusy(false);
    }
  };

  const waSummary = items
    .map((i) => `- ${i.name} (${i.optionLabel}) · ${i.date} · ${i.timeLabel} · ${i.guests} guests`)
    .join('\n');

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/60 backdrop-blur-xs" onClick={() => setOpen(false)}>
      <aside
        aria-label="Trip booking cart"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col bg-white shadow-lift"
      >
        <div className="flex items-center justify-between border-b border-navy-800/10 bg-navy-800 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag size={20} className="text-sun-500" />
            <h2 className="font-display text-lg font-extrabold !text-white">Your trip cart ({items.length})</h2>
          </div>
          <button
            type="button"
            onClick={() => { setOpen(false); setRefs(null); }}
            aria-label="Close trip cart"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {refs ? (
            <div className="space-y-4 rounded-2xl bg-ice-100 p-5" role="status">
              <div className="flex gap-3">
                <CheckCircle2 size={28} className="shrink-0 text-aqua-500" />
                <div>
                  <h3 className="text-lg font-extrabold text-navy-800">Trip requests received</h3>
                  <p className="mt-1 text-sm text-ink-600">
                    <strong>Not confirmed yet.</strong> Our team will confirm availability and final prices for each activity.
                  </p>
                </div>
              </div>
              <ul className="space-y-1 rounded-xl bg-white p-3 text-sm font-bold text-navy-800">
                {refs.map((r) => <li key={r}>{r}</li>)}
              </ul>
              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-cta w-full">
                View invoice &amp; checkout
              </Link>
              <Link href="/activities" onClick={() => setOpen(false)} className="btn-primary w-full">
                Browse more activities
              </Link>
            </div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag size={36} className="mx-auto text-aqua-500" />
              <p className="mt-3 font-display text-lg font-bold text-navy-800">Your trip cart is empty</p>
              <p className="mt-1 text-sm text-ink-600">
                Pick an activity, choose your date and time, and tap &ldquo;Add to trip cart&rdquo; to combine multiple rides.
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <Link href="/activities" onClick={() => setOpen(false)} className="btn-cta w-full">
                  Explore activities
                </Link>
                {invoices.length > 0 && (
                  <Link href="/checkout" onClick={() => setOpen(false)} className="btn-ghost w-full">
                    View bookings &amp; invoices ({invoices.length})
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 rounded-2xl border border-navy-800/10 bg-ice-50 p-3.5">
                    <div>
                      <p className="font-display text-sm font-extrabold text-navy-800">{item.name}</p>
                      <p className="text-xs text-ink-600">{item.optionLabel}</p>
                      <p className="mt-1 text-xs font-medium text-aqua-700">
                        {item.date} · {item.timeLabel} · {item.guests} {item.guests === 1 ? 'guest' : 'guests'}
                      </p>
                      {item.centreName && <p className="text-[11px] text-ink-600">{item.centreName}</p>}
                      <p className="mt-1 font-display text-sm font-extrabold text-navy-800">
                        {formatAED(item.total)}{item.isFrom ? ' est.' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-white hover:text-coral-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between rounded-xl bg-ice-100 px-4 py-3">
                <span className="text-sm font-bold text-navy-800">Estimated total</span>
                <span className="font-display text-xl font-extrabold text-navy-800">{formatAED(grandTotal)}</span>
              </div>

              <Link href="/checkout" onClick={() => setOpen(false)} className="btn-cta w-full">
                Proceed to Checkout &amp; Billing
              </Link>

              <form onSubmit={submitAll} className="space-y-3 border-t border-navy-800/10 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-aqua-600">Or quick-send without full billing</p>
                <input
                  type="text"
                  placeholder="Full name *"
                  value={d.name}
                  onChange={(e) => setD({ ...d, name: e.target.value })}
                  className={`field ${errors.name ? 'field-error' : ''}`}
                />
                {errors.name && <p className="text-xs text-coral-600">{errors.name}</p>}
                <input
                  type="email"
                  placeholder="Email *"
                  value={d.email}
                  onChange={(e) => setD({ ...d, email: e.target.value })}
                  className={`field ${errors.email ? 'field-error' : ''}`}
                />
                {errors.email && <p className="text-xs text-coral-600">{errors.email}</p>}
                <input
                  type="tel"
                  placeholder="Phone / WhatsApp * (+971...)"
                  value={d.phone}
                  onChange={(e) => setD({ ...d, phone: e.target.value })}
                  className={`field ${errors.phone ? 'field-error' : ''}`}
                />
                {errors.phone && <p className="text-xs text-coral-600">{errors.phone}</p>}

                <label className="flex cursor-pointer gap-2.5 text-xs text-ink-600">
                  <input
                    type="checkbox"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#22A5B3]"
                  />
                  <span>
                    I accept the <Link href="/terms-conditions" onClick={() => setOpen(false)} className="font-semibold text-aqua-600 underline">booking conditions &amp; terms</Link>. Nothing is charged now.
                  </span>
                </label>
                {errors.accepted && <p className="text-xs text-coral-600">{errors.accepted}</p>}
                {serverError && (
                  <p role="alert" className="flex gap-2 rounded-xl bg-coral-500/10 p-3 text-xs text-coral-600">
                    <AlertCircle size={15} className="shrink-0" />
                    {serverError}
                  </p>
                )}

                <button type="submit" disabled={busy} className="btn-cta w-full">
                  {busy ? 'Sending…' : `Send trip request (${items.length})`}
                </button>
                <a
                  href={whatsappLink(`Hi Water Adventure Dubai! I'd like to book:\n${waSummary}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost w-full !text-sm"
                >
                  Send via WhatsApp instead ({site.phone})
                </a>
              </form>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
