'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  FileText,
  Info,
  MapPin,
  MessageCircle,
  Printer,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCart, type InvoiceBilling, type InvoiceRecord } from './CartProvider';
import { formatAED } from '@/lib/pricing';
import { site, whatsappLink } from '@/lib/site';
import { validateDetails } from '@/lib/validation';
import { trackEvent } from '@/lib/analytics';

const COUNTRIES = [
  'United Arab Emirates',
  'Saudi Arabia',
  'United Kingdom',
  'United States',
  'India',
  'France',
  'Germany',
  'Russia',
  'Other',
];

export default function CheckoutClient() {
  const { items, invoices, removeItem, clearCart, saveInvoice } = useCart();

  const [billing, setBilling] = useState<InvoiceBilling>({
    firstName: '',
    lastName: '',
    company: '',
    country: 'United Arab Emirates',
    address: '',
    apartment: '',
    city: 'Dubai',
    phone: '',
    email: '',
    idType: 'Tourist (Original Passport)',
    notes: '',
  });
  const [paymentMethod, setPaymentMethod] = useState<'pay_at_centre' | 'online_card'>('pay_at_centre');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);

  const subtotal = items.reduce((sum, i) => sum + i.total, 0);
  const hasFrom = items.some((i) => i.isFrom);

  const setField = (k: keyof InvoiceBilling, val: string) => {
    setBilling((b) => ({ ...b, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }));
  };

  const validateBilling = () => {
    const e: Record<string, string> = {};
    if (!billing.firstName.trim() || billing.firstName.trim().length < 2) e.firstName = 'Please enter your first name.';
    if (!billing.lastName.trim() || billing.lastName.trim().length < 2) e.lastName = 'Please enter your last name.';
    if (!billing.address.trim() || billing.address.trim().length < 3) e.address = 'Please enter your street address or JBR hotel.';
    if (!billing.city.trim()) e.city = 'Please enter your city / emirate.';

    const contactErrs = validateDetails({
      name: `${billing.firstName} ${billing.lastName}`.trim(),
      email: billing.email,
      phone: billing.phone,
    });
    if (contactErrs.email) e.email = contactErrs.email;
    if (contactErrs.phone) e.phone = contactErrs.phone;
    if (!accepted) e.accepted = 'Please accept the booking conditions and terms to continue.';
    return e;
  };

  const placeOrder = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e = validateBilling();
    setErrors(e);
    if (Object.keys(e).length || !items.length) return;

    setBusy(true);
    setServerError('');
    const fullName = `${billing.firstName.trim()} ${billing.lastName.trim()}`;

    try {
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
            name: fullName,
            email: billing.email,
            phone: billing.phone,
            notes: billing.notes,
            billing,
            accepted,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `Could not submit ${item.name}`);
        invoicedItems.push({ ...item, reference: data.reference });
      }

      const inv: InvoiceRecord = {
        invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`,
        issuedAt: new Date().toISOString(),
        status: 'request_received',
        items: invoicedItems,
        totalAED: subtotal,
        billing: { ...billing },
        paymentMethod,
      };
      saveInvoice(inv);
      clearCart();
      setActiveInvoice(inv);
      trackEvent('checkout_invoice_generated', { invoice: inv.invoiceNumber, total_aed: subtotal, items: invoicedItems.length });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Something went wrong. Please try again or contact WhatsApp.');
    } finally {
      setBusy(false);
    }
  };

  const viewInvoice = activeInvoice ?? null;

  return (
    <div className="container-x py-10 sm:py-14">
      {/* ACTIVE / GENERATED INVOICE VIEW */}
      {viewInvoice && (
        <section id="invoice-view" aria-label="Booking invoice" className="mb-12 rounded-bento border border-navy-800/15 bg-white p-6 shadow-lift sm:p-10">
          <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-navy-800/10 pb-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={28} className="shrink-0 text-aqua-500" />
              <div>
                <p className="font-display text-lg font-extrabold text-navy-800">Booking Request &amp; Invoice Ready</p>
                <p className="text-xs text-ink-600">Not confirmed yet — our JBR team will confirm availability and final payment.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} className="btn-primary !min-h-[42px] !px-4 !text-sm">
                <Printer size={16} />Print / Save PDF Invoice
              </button>
              <a
                href={whatsappLink(
                  `Hi Water Adventure Dubai! Invoice ${viewInvoice.invoiceNumber} (${formatAED(viewInvoice.totalAED)}): ${viewInvoice.items.map((i) => `${i.name} [${i.reference}]`).join(', ')}`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-teal !min-h-[42px] !px-4 !text-sm"
              >
                <MessageCircle size={16} />Send on WhatsApp
              </a>
              <button type="button" onClick={() => setActiveInvoice(null)} className="btn-ghost !min-h-[42px] !px-4 !text-sm">
                Close invoice
              </button>
            </div>
          </div>

          {/* Printable Proforma Invoice Header */}
          <div className="flex flex-wrap items-start justify-between gap-6 border-b border-navy-800/10 pb-6">
            <div>
              <p className="eyebrow">Proforma Invoice / Booking Request</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-navy-800">{site.name}</h2>
              <p className="mt-1 text-sm text-ink-600">JBR The Beach, Dubai, United Arab Emirates</p>
              <p className="text-sm text-ink-600">Phone: {site.phone} · Email: {site.bookingEmail}</p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-2xl bg-ice-100 p-4 text-sm">
              <dt className="text-ink-400">Invoice #</dt>
              <dd className="font-display font-extrabold text-navy-800">{viewInvoice.invoiceNumber}</dd>
              <dt className="text-ink-400">Date issued</dt>
              <dd className="font-semibold">{new Date(viewInvoice.issuedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</dd>
              <dt className="text-ink-400">Status</dt>
              <dd className="font-semibold text-aqua-700">Request received (pending confirmation)</dd>
              <dt className="text-ink-400">Payment</dt>
              <dd className="font-semibold">{viewInvoice.paymentMethod === 'pay_at_centre' ? 'Pay at JBR Centre / Confirmation' : 'Online Payment'}</dd>
            </dl>
          </div>

          {/* Billing To Details */}
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-aqua-600">Billed To</p>
              <p className="mt-1 font-display text-base font-bold text-navy-800">
                {viewInvoice.billing.firstName} {viewInvoice.billing.lastName}
              </p>
              {viewInvoice.billing.company && <p className="text-sm font-medium text-ink-600">{viewInvoice.billing.company}</p>}
              <p className="text-sm text-ink-600">
                {viewInvoice.billing.address}
                {viewInvoice.billing.apartment ? `, ${viewInvoice.billing.apartment}` : ''}
              </p>
              <p className="text-sm text-ink-600">
                {viewInvoice.billing.city}, {viewInvoice.billing.country}
              </p>
              <p className="mt-1 text-sm text-ink-600">{viewInvoice.billing.phone} · {viewInvoice.billing.email}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-aqua-600">Arrival &amp; Requirements</p>
              <p className="mt-1 text-sm text-ink-600">ID Type: <strong className="text-navy-800">{viewInvoice.billing.idType || 'Original Passport / Emirates ID'}</strong></p>
              <p className="mt-1 text-sm text-ink-600">Please arrive 15 minutes early at your assigned JBR Beach centre.</p>
              {viewInvoice.billing.notes && (
                <p className="mt-2 rounded-xl bg-ice-50 p-2.5 text-xs text-ink-600">
                  <strong>Notes:</strong> {viewInvoice.billing.notes}
                </p>
              )}
            </div>
          </div>

          {/* Itemized Invoice Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-navy-800/15 text-xs uppercase tracking-wider text-ink-400">
                  <th className="py-3 pr-4">Activity &amp; Package</th>
                  <th className="py-3 pr-4">Date &amp; Time</th>
                  <th className="py-3 pr-4">Guests</th>
                  <th className="py-3 pr-4">Booking Ref</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800/10">
                {viewInvoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-bold text-navy-800">{item.name}</p>
                      <p className="text-xs text-ink-600">{item.optionLabel}</p>
                      {item.centreName && <p className="text-[11px] text-aqua-700">{item.centreName}</p>}
                    </td>
                    <td className="py-3.5 pr-4 text-ink-600">
                      {item.date} · {item.timeLabel}
                    </td>
                    <td className="py-3.5 pr-4 font-medium">{item.guests}</td>
                    <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-aqua-700">{item.reference}</td>
                    <td className="py-3.5 text-right font-display font-bold text-navy-800">
                      {formatAED(item.total)}{item.isFrom ? ' est.' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-navy-800/15">
                  <td colSpan={4} className="py-3 text-right text-ink-600">UAE VAT (5%)</td>
                  <td className="py-3 text-right font-medium text-ink-600">Included</td>
                </tr>
                <tr className="border-t border-navy-800/20 text-base">
                  <td colSpan={4} className="py-4 text-right font-display font-extrabold text-navy-800">Estimated Total (Not Charged Online)</td>
                  <td className="py-4 text-right font-display text-xl font-extrabold text-navy-800">{formatAED(viewInvoice.totalAED)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}

      {/* CHECKOUT FORM + ORDER SUMMARY */}
      {items.length > 0 ? (
        <form onSubmit={placeOrder} noValidate className="grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-start">
          {/* Left: Billing Details */}
          <div className="rounded-bento border border-navy-800/10 bg-white p-6 shadow-card sm:p-8">
            <h2 className="font-display text-2xl font-extrabold text-navy-800">Billing details</h2>
            <p className="mt-1 text-sm text-ink-600">Enter your billing and contact details for your booking invoice.</p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-fn" className="mb-1 block text-sm font-bold">First name *</label>
                <input id="chk-fn" type="text" autoComplete="given-name" value={billing.firstName} onChange={(e) => setField('firstName', e.target.value)} className={`field ${errors.firstName ? 'field-error' : ''}`} />
                {errors.firstName && <p className="mt-1 text-xs text-coral-600">{errors.firstName}</p>}
              </div>
              <div>
                <label htmlFor="chk-ln" className="mb-1 block text-sm font-bold">Last name *</label>
                <input id="chk-ln" type="text" autoComplete="family-name" value={billing.lastName} onChange={(e) => setField('lastName', e.target.value)} className={`field ${errors.lastName ? 'field-error' : ''}`} />
                {errors.lastName && <p className="mt-1 text-xs text-coral-600">{errors.lastName}</p>}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-company" className="mb-1 block text-sm font-bold">Company name <span className="font-normal text-ink-400">(optional)</span></label>
                <input id="chk-company" type="text" autoComplete="organization" value={billing.company} onChange={(e) => setField('company', e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="chk-country" className="mb-1 block text-sm font-bold">Country / Region *</label>
                <select id="chk-country" value={billing.country} onChange={(e) => setField('country', e.target.value)} className="field">
                  {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="chk-addr" className="mb-1 block text-sm font-bold">Street address or JBR hotel *</label>
              <input id="chk-addr" type="text" autoComplete="street-address" placeholder="House number, street name, or hotel at JBR" value={billing.address} onChange={(e) => setField('address', e.target.value)} className={`field ${errors.address ? 'field-error' : ''}`} />
              {errors.address && <p className="mt-1 text-xs text-coral-600">{errors.address}</p>}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-apt" className="mb-1 block text-sm font-bold">Apartment, suite, room <span className="font-normal text-ink-400">(optional)</span></label>
                <input id="chk-apt" type="text" value={billing.apartment} onChange={(e) => setField('apartment', e.target.value)} className="field" />
              </div>
              <div>
                <label htmlFor="chk-city" className="mb-1 block text-sm font-bold">Town / City / Emirate *</label>
                <input id="chk-city" type="text" autoComplete="address-level2" value={billing.city} onChange={(e) => setField('city', e.target.value)} className={`field ${errors.city ? 'field-error' : ''}`} />
                {errors.city && <p className="mt-1 text-xs text-coral-600">{errors.city}</p>}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="chk-phone" className="mb-1 block text-sm font-bold">Phone / WhatsApp *</label>
                <input id="chk-phone" type="tel" autoComplete="tel" placeholder="+971 50 123 4567" value={billing.phone} onChange={(e) => setField('phone', e.target.value)} className={`field ${errors.phone ? 'field-error' : ''}`} />
                {errors.phone && <p className="mt-1 text-xs text-coral-600">{errors.phone}</p>}
              </div>
              <div>
                <label htmlFor="chk-email" className="mb-1 block text-sm font-bold">Email address *</label>
                <input id="chk-email" type="email" autoComplete="email" placeholder="name@example.com" value={billing.email} onChange={(e) => setField('email', e.target.value)} className={`field ${errors.email ? 'field-error' : ''}`} />
                {errors.email && <p className="mt-1 text-xs text-coral-600">{errors.email}</p>}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="chk-id" className="mb-1 block text-sm font-bold">ID type for arrival check-in</label>
              <select id="chk-id" value={billing.idType} onChange={(e) => setField('idType', e.target.value)} className="field">
                <option value="Tourist (Original Passport)">Tourist (Original Passport required at JBR)</option>
                <option value="UAE Resident (Emirates ID)">UAE Resident (Original Emirates ID)</option>
              </select>
            </div>

            <div className="mt-4">
              <label htmlFor="chk-notes" className="mb-1 block text-sm font-bold">Order notes <span className="font-normal text-ink-400">(optional)</span></label>
              <textarea id="chk-notes" rows={3} placeholder="Notes about your booking, e.g. special requests or ages of children…" value={billing.notes} onChange={(e) => setField('notes', e.target.value)} className="field py-3" />
            </div>
          </div>

          {/* Right: Order & Invoice Summary */}
          <div className="rounded-bento border border-navy-800/10 bg-ice-50 p-6 shadow-card sm:p-8 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-extrabold text-navy-800">Your booking</h2>
              <Link href="/activities" className="text-xs font-bold text-aqua-600 underline">+ Add activity</Link>
            </div>

            <ul className="mt-5 divide-y divide-navy-800/10 rounded-2xl border border-navy-800/10 bg-white px-4">
              {items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-4">
                  <div>
                    <p className="font-display text-sm font-extrabold text-navy-800">{item.name}</p>
                    <p className="text-xs text-ink-600">{item.optionLabel}</p>
                    <p className="mt-1 text-xs font-medium text-aqua-700">
                      {item.date} · {item.timeLabel} · {item.guests} {item.guests === 1 ? 'guest' : 'guests'}
                    </p>
                    {item.centreName && <p className="text-[11px] text-ink-600">{item.centreName}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-extrabold text-navy-800">
                      {formatAED(item.total)}{item.isFrom ? ' est.' : ''}
                    </span>
                    <button type="button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-ice-100 hover:text-coral-600">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-sm border border-navy-800/10">
              <div className="flex justify-between">
                <dt className="text-ink-600">Subtotal</dt>
                <dd className="font-bold text-navy-800">{formatAED(subtotal)}{hasFrom ? ' est.' : ''}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-600">UAE VAT (5%)</dt>
                <dd className="text-ink-600">Included in price</dd>
              </div>
              <div className="flex justify-between border-t border-navy-800/10 pt-2.5 text-base">
                <dt className="font-display font-extrabold text-navy-800">Total</dt>
                <dd className="font-display text-xl font-extrabold text-navy-800">{formatAED(subtotal)}{hasFrom ? ' est.' : ''}</dd>
              </div>
            </dl>

            {/* Payment Method */}
            <fieldset className="mt-5 space-y-2">
              <legend className="mb-1 text-sm font-bold text-navy-800">Payment method</legend>
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm ${paymentMethod === 'pay_at_centre' ? 'border-aqua-500 bg-white ring-2 ring-aqua-500/20' : 'border-navy-800/15 bg-white/60'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'pay_at_centre'} onChange={() => setPaymentMethod('pay_at_centre')} className="mt-0.5 h-4 w-4 accent-[#22A5B3]" />
                <span>
                  <span className="block font-bold text-navy-800">Confirm slot &amp; pay at JBR Centre</span>
                  <span className="mt-0.5 block text-xs text-ink-600">Nothing is charged online now. Team confirms availability and final price first.</span>
                </span>
              </label>
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm ${paymentMethod === 'online_card' ? 'border-aqua-500 bg-white ring-2 ring-aqua-500/20' : 'border-navy-800/15 bg-white/60'}`}>
                <input type="radio" name="pay" checked={paymentMethod === 'online_card'} onChange={() => setPaymentMethod('online_card')} className="mt-0.5 h-4 w-4 accent-[#22A5B3]" />
                <span>
                  <span className="flex items-center gap-1.5 font-bold text-navy-800"><CreditCard size={15} className="text-aqua-500" />Card payment link on confirmation</span>
                  <span className="mt-0.5 block text-xs text-ink-600">Receive a secure UAE payment link once your time slot is confirmed.</span>
                </span>
              </label>
            </fieldset>

            <p className="mt-4 flex gap-2 rounded-xl bg-ice-100 p-3 text-xs text-navy-800">
              <Info size={15} className="mt-0.5 shrink-0 text-aqua-600" />
              <span>Your booking request generates an official proforma invoice immediately; nothing is charged yet.</span>
            </p>

            <label className="mt-4 flex cursor-pointer gap-2.5 text-xs text-ink-600">
              <input type="checkbox" checked={accepted} onChange={(e) => { setAccepted(e.target.checked); setErrors((x) => ({ ...x, accepted: '' })); }} className="mt-0.5 h-4 w-4 shrink-0 accent-[#22A5B3]" />
              <span>
                I have read and accept the <Link href="/terms-conditions" className="font-semibold text-aqua-600 underline">terms &amp; cancellation conditions</Link> and <Link href="/privacy-policy" className="font-semibold text-aqua-600 underline">privacy policy</Link>.
              </span>
            </label>
            {errors.accepted && <p className="mt-1 text-xs text-coral-600">{errors.accepted}</p>}
            {serverError && <p role="alert" className="mt-3 flex gap-2 rounded-xl bg-coral-500/10 p-3 text-xs text-coral-600"><AlertCircle size={15} className="shrink-0" />{serverError}</p>}

            <button type="submit" disabled={busy} className="btn-cta mt-5 w-full">
              {busy ? 'Generating invoice…' : `Place booking & get invoice · ${formatAED(subtotal)}`}
            </button>
          </div>
        </form>
      ) : !viewInvoice && (
        <div className="rounded-bento border border-dashed border-navy-800/20 bg-ice-50 p-10 text-center">
          <ShoppingBag size={40} className="mx-auto text-aqua-500" />
          <h2 className="mt-3 font-display text-2xl font-extrabold text-navy-800">No active items in checkout</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-600">
            Add one or more watersports activities to your trip cart, then come here to enter billing details and download your invoice.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/activities" className="btn-cta">Browse activities</Link>
            <Link href="/locations" className="btn-ghost"><MapPin size={16} />View JBR centres</Link>
          </div>
        </div>
      )}

      {/* ALL SUBMITTED BOOKINGS & INVOICES HISTORY */}
      {invoices.length > 0 && (
        <section className="no-print mt-14" aria-label="Submitted bookings and invoices">
          <h2 className="font-display text-2xl font-extrabold text-navy-800">All Bookings &amp; Invoices ({invoices.length})</h2>
          <p className="mt-1 text-sm text-ink-600">View or print the invoice for any booking request submitted on this browser.</p>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {invoices.map((inv) => (
              <div key={inv.invoiceNumber} className="flex flex-col justify-between gap-4 rounded-bento border border-navy-800/10 bg-white p-5 shadow-card sm:flex-row sm:items-center">
                <div>
                  <p className="font-mono text-xs font-bold text-aqua-600">{inv.invoiceNumber}</p>
                  <p className="mt-0.5 font-display text-base font-extrabold text-navy-800">
                    {inv.items.map((x) => x.name).join(', ')}
                  </p>
                  <p className="mt-1 text-xs text-ink-600">
                    {inv.billing.firstName} {inv.billing.lastName} · {new Date(inv.issuedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} · <strong>{formatAED(inv.totalAED)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveInvoice(inv);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-primary shrink-0 !min-h-[42px] !px-4 !text-sm"
                >
                  <FileText size={15} />View invoice
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
