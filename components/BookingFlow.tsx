'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  FileText,
  Info,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import DateBarPicker from './DateBarPicker';
import { useCart } from './CartProvider';
import { trackEvent } from '@/lib/analytics';
import type { Activity } from '@/lib/activity-data';
import {
  clampGuests,
  durationLabel,
  formatAED,
  guestLimits,
  policyText,
  priceFor,
  startingPrice,
  unitLabel,
} from '@/lib/pricing';
import { centreById, centres } from '@/lib/centres';
import { site, whatsappLink } from '@/lib/site';
import { timePrefs, todayISO, validateChoice, validateDetails } from '@/lib/validation';

type Initial = { option?: string; date?: string; guests?: number; time?: string };
type Avail = { source: 'none' | 'live' | 'error' | 'loading'; slots: { time: string; remaining?: number }[] };
type Result = { reference: string; total: number; delivery: string };

const steps = ['Options', 'Guest Details', 'Confirm'];

const COUNTRY_CODES = [
  { code: 'AE', name: 'UAE', dial: '+971', flag: '🇦🇪', format: '50 123 4567' },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦', format: '50 123 4567' },
  { code: 'GB', name: 'UK', dial: '+44', flag: '🇬🇧', format: '7123 456789' },
  { code: 'US', name: 'USA / Canada', dial: '+1', flag: '🇺🇸', format: '555 123 4567' },
  { code: 'RU', name: 'Russia', dial: '+7', flag: '🇷🇺', format: '912 345 6789' },
  { code: 'DE', name: 'Germany', dial: '+49', flag: '🇩🇪', format: '151 23456789' },
  { code: 'FR', name: 'France', dial: '+33', flag: '🇫🇷', format: '6 12 34 56 78' },
  { code: 'IN', name: 'India', dial: '+91', flag: '🇮🇳', format: '98765 43210' },
  { code: 'PK', name: 'Pakistan', dial: '+92', flag: '🇵🇰', format: '300 1234567' },
  { code: 'QA', name: 'Qatar', dial: '+974', flag: '🇶🇦', format: '3312 3456' },
  { code: 'KW', name: 'Kuwait', dial: '+965', flag: '🇰🇼', format: '9123 4567' },
  { code: 'OM', name: 'Oman', dial: '+968', flag: '🇴🇲', format: '9123 4567' },
  { code: 'BH', name: 'Bahrain', dial: '+973', flag: '🇧🇭', format: '3612 3456' },
  { code: 'CN', name: 'China', dial: '+86', flag: '🇨🇳', format: '138 0013 8000' },
  { code: 'AU', name: 'Australia', dial: '+61', flag: '🇦🇺', format: '412 345 678' },
  { code: 'IT', name: 'Italy', dial: '+39', flag: '🇮🇹', format: '312 345 6789' },
  { code: 'ES', name: 'Spain', dial: '+34', flag: '🇪🇸', format: '612 345 678' },
  { code: 'CH', name: 'Switzerland', dial: '+41', flag: '🇨🇭', format: '79 123 45 67' },
  { code: 'NL', name: 'Netherlands', dial: '+31', flag: '🇳🇱', format: '6 12345678' },
  { code: 'TR', name: 'Turkey', dial: '+90', flag: '🇹🇷', format: '532 123 4567' },
] as const;

export default function BookingFlow({
  activity,
  initial,
}: {
  activity: Activity;
  initial: Initial;
}) {
  const firstOpt = activity.options.find((o) => o.id === initial.option) ?? activity.options[0];
  const validInitialTime = timePrefs.some((t) => t.id === initial.time) ? initial.time! : 'flexible';

  const [step, setStep] = useState(0);
  const [optionId, setOptionId] = useState(firstOpt.id);
  const [centreId, setCentreId] = useState<'jbr-1' | 'jbr-2'>(activity.centre);
  const centre = centreById(centreId);
  const [guests, setGuests] = useState(clampGuests(firstOpt, initial.guests ?? 2));
  const [date, setDate] = useState(initial.date || todayISO());
  const [timePref, setTimePref] = useState<string>(validInitialTime);
  const [slot, setSlot] = useState('');
  const [avail, setAvail] = useState<Avail>({ source: 'none', slots: [] });
  const [countryCode, setCountryCode] = useState('+971');
  const [localPhone, setLocalPhone] = useState('');
  const currentCountry = COUNTRY_CODES.find((c) => c.dial === countryCode) ?? COUNTRY_CODES[0];
  const [d, setD] = useState({ name: '', email: '', phone: '', notes: '' });
  const [accepted, setAccepted] = useState(true);
  const [website, setWebsite] = useState(''); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const panel = useRef<HTMLElement>(null);
  const { addItem, saveInvoice } = useCart();

  const option = activity.options.find((o) => o.id === optionId)!;
  const { min, max } = guestLimits(option);
  const total = priceFor(option, guests);
  const dur = durationLabel(option.durationMin);
  const isFrom = !!option.fromPrice;

  // live availability (when configured)
  useEffect(() => {
    setSlot('');
    if (!date) return setAvail({ source: 'none', slots: [] });
    const ctl = new AbortController();
    setAvail({ source: 'loading', slots: [] });
    fetch(
      `/api/availability?activity=${activity.slug}&option=${optionId}&date=${date}&guests=${guests}`,
      { signal: ctl.signal }
    )
      .then((r) => r.json())
      .then(setAvail)
      .catch(() => {});
    return () => ctl.abort();
  }, [date, optionId, guests, activity.slug]);

  const scrollTop = () => {
    panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const go = (n: number) => {
    setStep(n);
    setServerError('');
    scrollTop();
  };

  const pickOption = (id: string) => {
    const o = activity.options.find((x) => x.id === id)!;
    setOptionId(id);
    setGuests((g) => clampGuests(o, g));
  };

  const liveSlots = avail.source === 'live' && avail.slots.length > 0;
  const choiceErrors = () => {
    const e: Record<string, string> = { ...validateChoice({ date, guests }) };
    if (liveSlots && !slot) e.slot = 'Pick one of the available times.';
    return e;
  };

  const next1 = () => {
    const e = choiceErrors();
    setErrors(e);
    if (Object.keys(e).length) return;
    go(1);
  };

  const next2 = () => {
    setTouched({ name: true, email: true, phone: true });
    const fullPhone = `${countryCode} ${localPhone}`.trim();
    const updatedD = { ...d, phone: fullPhone };
    setD(updatedD);
    const e = validateDetails(updatedD);
    if (!localPhone || localPhone.replace(/[^\d]/g, '').length < 6) {
      e.phone = `Enter your phone number (e.g. ${currentCountry.format}).`;
    }
    setErrors(e);
    if (Object.keys(e).length) return;
    go(2);
  };

  const blur = (k: 'name' | 'email' | 'phone') => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors((e) => ({ ...e, [k]: (validateDetails(d) as Record<string, string | undefined>)[k] ?? '' }));
  };

  const submit = async () => {
    if (!accepted) {
      setAccepted(true);
    }
    setBusy(true);
    setServerError('');
    try {
      const fullPhone = d.phone || `${countryCode} ${localPhone}`.trim();
      const customerData = {
        name: d.name.trim(),
        email: d.email.trim(),
        phone: fullPhone,
        notes: d.notes?.trim() || '',
      };
      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activity: activity.slug,
          option: optionId,
          centre: centreId,
          date,
          timePref,
          slot,
          guests,
          name: customerData.name,
          email: customerData.email,
          phone: customerData.phone,
          notes: customerData.notes,
          customer: customerData,
          accepted: true,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Server error');
      setResult({ reference: data.reference, total: data.total, delivery: data.delivery });
      const [firstName, ...rest] = d.name.trim().split(/\s+/);
      saveInvoice({
        invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`,
        issuedAt: new Date().toISOString(),
        status: 'request_received',
        items: [
          {
            id: `${activity.slug}-${optionId}-${Date.now().toString(36)}`,
            slug: activity.slug,
            name: activity.name,
            optionId,
            optionLabel: option.label,
            date,
            timePref,
            timeLabel: slot || prefLabel,
            guests,
            total: data.total,
            isFrom,
            centreId,
            centreName: centre.name,
            reference: data.reference,
          },
        ],
        totalAED: data.total,
        billing: {
          firstName: firstName || d.name,
          lastName: rest.join(' ') || '-',
          country: 'United Arab Emirates',
          address: centre.name,
          city: 'Dubai',
          phone: customerData.phone,
          email: customerData.email,
          notes: customerData.notes,
        },
        paymentMethod: 'pay_at_centre',
      });
      trackEvent('booking_request_submitted', { activity: activity.slug, total_aed: data.total, guests });
      scrollTop();
    } catch (err: any) {
      setServerError(err?.message || 'Network problem. Your selections are saved here. Please try again, or message us on WhatsApp.');
    } finally {
      setBusy(false);
    }
  };

  const prefLabel = timePrefs.find((t) => t.id === timePref)!.label;
  const dateNice = date
    ? new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const waText = `Hi Water Adventure Dubai! I'd like to book ${activity.name} (${option.label}) at ${centre.name} for ${guests} ${guests === 1 ? 'person' : 'people'} on ${dateNice || '[date]'}, ${(slot || prefLabel).toLowerCase()}.${result ? ` Request ref: ${result.reference}` : ''}`;

  return (
    <>
      {/* Mobile Floating Bar: Smooth scroll to static booking card, NO POPUP MODAL */}
      {!result && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-navy-800/10 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-md lg:hidden"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Total Price</p>
              <p className="font-display text-2xl font-black text-navy-900 leading-tight">
                {formatAED(total)}
              </p>
              <p className="text-[11px] font-semibold text-emerald-700">Pay at centre</p>
            </div>
            <button
              type="button"
              className="btn-cta flex-1 !min-h-[46px] !px-6 text-sm font-bold shadow-md"
              onClick={() => {
                document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Select &amp; Book
            </button>
          </div>
        </div>
      )}

      {/* STATIC POLISHED BOOKING CARD WITH DEDICATED SEPARATE SCROLL */}
      <aside
        ref={panel}
        id="booking"
        aria-label={`Book ${activity.name}`}
        className="relative flex w-full flex-col overflow-hidden rounded-3xl border border-navy-800/10 bg-white shadow-xl shadow-navy-950/5 transition lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)]"
      >
        {/* SLEEK CARD HEADER - PINNED AT TOP */}
        <div className="shrink-0 border-b border-navy-800/10 bg-gradient-to-b from-sand-50/70 to-white p-5 sm:p-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-aqua-600">
              {result ? 'Booking Summary' : 'Reserve Experience'}
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-display text-3xl font-black tracking-tight text-navy-900" aria-live="polite">
                {result ? formatAED(result.total) : formatAED(total)}
              </span>
              <span className="text-xs font-semibold text-ink-600">
                {unitLabel(option)}
                {option.unit === 'person' ? ` · ${formatAED(option.price)} each` : ''}
              </span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-600">
            <span className="flex items-center gap-1 font-semibold text-emerald-700">
              <CheckCircle2 size={13} className="text-emerald-600" />
              Pay at Centre
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-semibold text-emerald-700">
              <CheckCircle2 size={13} className="text-emerald-600" />
              Free Reschedule
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 font-semibold text-emerald-700">
              <ShieldCheck size={13} className="text-emerald-600" />
              DMCA Approved
            </span>
          </div>

          {!result && (
            <ol className="mt-4 flex gap-1.5" aria-label="Booking steps">
              {steps.map((s, i) => (
                <li key={s} aria-current={i === step ? 'step' : undefined} className="flex-1">
                  <div
                    className={`h-1.5 rounded-full transition-colors ${
                      i <= step ? 'bg-aqua-500' : 'bg-navy-800/10'
                    }`}
                  />
                  <p
                    className={`mt-1 text-[10px] font-bold uppercase tracking-wider ${
                      i === step ? 'text-navy-900' : 'text-ink-400'
                    }`}
                  >
                    {i + 1}. {s}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* CARD CONTENT BODY - INDEPENDENT SCROLLBAR */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 overscroll-contain scrollbar-thin scrollbar-thumb-navy-800/20 hover:scrollbar-thumb-navy-800/40">
          {result ? (
            <Confirmation
              result={result}
              activity={activity}
              summary={{ option: option.label, dur, dateNice, prefLabel, slot, guests }}
              wa={whatsappLink(waText)}
              centreName={centre.name}
              mapsLink={centre.mapsLink}
            />
          ) : step === 0 ? (
            <div className="space-y-6">
              {/* 1. PACKAGE SELECTOR */}
              {activity.options.length > 1 && (
                <fieldset>
                  <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-600">
                    Select Package / Duration
                  </legend>
                  <div className="space-y-2">
                    {activity.options.map((o) => {
                      const selected = o.id === optionId;
                      return (
                        <label
                          key={o.id}
                          className={`flex min-h-[54px] cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                            selected
                              ? 'border-aqua-500 bg-ice-50 ring-2 ring-aqua-500/20 shadow-sm'
                              : 'border-navy-800/15 bg-white hover:border-aqua-400 hover:bg-sand-50/50'
                          }`}
                        >
                          <span className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="option"
                              checked={selected}
                              onChange={() => pickOption(o.id)}
                              className="h-4 w-4 accent-[#22A5B3]"
                            />
                            <div>
                              <span className="text-sm font-bold text-navy-900">{o.label}</span>
                              {o.durationMin && (
                                <span className="ml-2 rounded-full bg-navy-800/10 px-2 py-0.5 text-[10px] font-bold text-navy-800">
                                  {o.durationMin} min
                                </span>
                              )}
                            </div>
                          </span>
                          <span className="shrink-0 font-display text-base font-black text-navy-900">
                            {formatAED(o.price)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {/* 2. COMPACT EASY DATE & TIME BAR */}
              <DateBarPicker
                date={date}
                onDateChange={(iso) => {
                  setDate(iso);
                  setErrors((e) => ({ ...e, date: '' }));
                }}
                timePref={timePref}
                onTimePrefChange={setTimePref}
                liveSlots={liveSlots ? avail.slots : undefined}
                slot={slot}
                onSlotChange={setSlot}
                error={errors.date || errors.slot}
              />

              {/* 3. DEPARTURE POINT SELECTION */}
              <fieldset>
                <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-600">
                  Select Departure Point
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {centres.map((c) => {
                    const selected = c.id === centreId;
                    const isDefault = c.id === activity.centre;
                    return (
                      <label
                        key={c.id}
                        className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-3 transition ${
                          selected
                            ? 'border-aqua-500 bg-ice-50 ring-2 ring-aqua-500/20 shadow-sm'
                            : 'border-navy-800/15 bg-white hover:border-aqua-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-navy-900">{c.short}</span>
                          <input
                            type="radio"
                            name="centre"
                            checked={selected}
                            onChange={() => setCentreId(c.id)}
                            className="h-3.5 w-3.5 accent-[#22A5B3]"
                          />
                        </div>
                        <span className="mt-1 block text-[11px] text-ink-600 truncate">{c.landmark}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* 4. PARTICIPANTS STEPPER */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-ink-600">Participants</span>
                  <span className="text-xs font-medium text-ink-400">
                    {option.unit === 'jetski'
                      ? 'Up to 2 riders per jet ski'
                      : min > 1
                      ? `Min ${min} people`
                      : `Max ${max} per slot`}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-navy-800/15 bg-sand-50/40 p-2">
                  <button
                    type="button"
                    onClick={() => setGuests(clampGuests(option, guests - 1))}
                    disabled={guests <= min}
                    aria-label="Remove a participant"
                    className="grid h-10 w-10 place-items-center rounded-xl bg-white border border-navy-800/10 text-navy-900 shadow-sm transition hover:bg-ice-50 disabled:opacity-40"
                  >
                    <Minus size={16} />
                  </button>
                  <div className="text-center">
                    <span className="font-display text-xl font-black text-navy-900" aria-live="polite">
                      {guests}
                    </span>
                    <span className="block text-[10px] font-semibold text-ink-400 uppercase">
                      {guests === 1 ? 'Guest' : 'Guests'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGuests(clampGuests(option, guests + 1))}
                    disabled={guests >= max}
                    aria-label="Add a participant"
                    className="grid h-10 w-10 place-items-center rounded-xl bg-white border border-navy-800/10 text-navy-900 shadow-sm transition hover:bg-ice-50 disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {/* 5. TRANSPARENT PRICE BREAKDOWN */}
              <div className="rounded-2xl border border-navy-800/10 bg-ice-50/60 p-4 text-xs space-y-2">
                <div className="flex justify-between text-ink-600">
                  <span>
                    {option.label} × {guests} {guests === 1 ? 'guest' : 'guests'}
                  </span>
                  <span className="font-semibold text-navy-900">{formatAED(total)}</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span className="flex items-center gap-1">
                    <Check size={13} className="text-emerald-600" /> Life Jackets &amp; Gear
                  </span>
                  <span className="font-semibold text-emerald-700">Included</span>
                </div>
                <div className="flex justify-between text-ink-600">
                  <span className="flex items-center gap-1">
                    <Check size={13} className="text-emerald-600" /> Instructor Safety Briefing
                  </span>
                  <span className="font-semibold text-emerald-700">Included</span>
                </div>
                <div className="border-t border-navy-800/10 pt-2 flex justify-between text-sm font-black text-navy-900">
                  <span>Total Due at JBR Beach</span>
                  <span>{formatAED(total)}</span>
                </div>
              </div>

              {/* 6. PRIMARY & SECONDARY ACTIONS */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  className="btn-cta w-full !min-h-[50px] !text-base font-extrabold shadow-md"
                  onClick={next1}
                >
                  Proceed to Guest Details
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={whatsappLink(waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500 hover:text-white"
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>

                  <button
                    type="button"
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-navy-800/15 bg-white px-3 text-xs font-semibold text-navy-800 transition hover:border-aqua-500 hover:bg-ice-50"
                    onClick={() => {
                      const e = choiceErrors();
                      setErrors(e);
                      if (Object.keys(e).length) return;
                      addItem({
                        slug: activity.slug,
                        name: activity.name,
                        optionId,
                        optionLabel: option.label,
                        date,
                        timePref,
                        timeLabel: slot || prefLabel,
                        guests,
                        total,
                        isFrom,
                        centreId,
                        centreName: centre.name,
                      });
                      trackEvent('add_to_trip_cart', { activity: activity.slug, total_aed: total });
                    }}
                  >
                    <ShoppingBag size={15} /> Add to Cart
                  </button>
                </div>
              </div>

              {/* 7. TRUST REASSURANCE BULLETS */}
              <div className="border-t border-navy-800/10 pt-4 space-y-1.5 text-[11px] text-ink-600">
                <p className="flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600 shrink-0" />
                  <span>No payment required now · Pay upon arrival at JBR Beach</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Sparkles size={14} className="text-sun-500 shrink-0" />
                  <span>100% Free weather reschedule guarantee</span>
                </p>
              </div>
            </div>
          ) : step === 1 ? (
            /* STEP 1: GUEST DETAILS */
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => go(0)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-aqua-600 hover:underline"
              >
                <ArrowLeft size={14} /> Back to options
              </button>

              <div className="rounded-2xl border border-navy-800/10 bg-sand-50/50 p-4 text-xs space-y-1">
                <p className="font-bold text-navy-900 text-sm">{activity.name}</p>
                <p className="text-ink-600">
                  {option.label} · {guests} {guests === 1 ? 'person' : 'people'}
                </p>
                <p className="text-ink-600">
                  {dateNice || 'Date flexible'} · {slot || prefLabel}
                </p>
                <p className="font-extrabold text-navy-900 pt-1 text-sm">Total: {formatAED(total)}</p>
              </div>

              <div>
                <label htmlFor="b-name" className="mb-1 block text-xs font-bold text-navy-900">
                  Full Name *
                </label>
                <input
                  id="b-name"
                  type="text"
                  autoComplete="name"
                  value={d.name}
                  onChange={(e) => {
                    setD({ ...d, name: e.target.value });
                    if (touched.name) setErrors((x) => ({ ...x, name: validateDetails({ ...d, name: e.target.value }).name ?? '' }));
                  }}
                  onBlur={() => blur('name')}
                  className={`field !min-h-[44px] !text-sm ${errors.name ? 'field-error' : ''}`}
                  placeholder="e.g. Alexander Smith"
                />
                {errors.name && <p className="mt-1 text-xs text-coral-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="b-email" className="mb-1 block text-xs font-bold text-navy-900">
                  Email Address *
                </label>
                <input
                  id="b-email"
                  type="email"
                  autoComplete="email"
                  value={d.email}
                  onChange={(e) => {
                    setD({ ...d, email: e.target.value });
                    if (touched.email) setErrors((x) => ({ ...x, email: validateDetails({ ...d, email: e.target.value }).email ?? '' }));
                  }}
                  onBlur={() => blur('email')}
                  className={`field !min-h-[44px] !text-sm ${errors.email ? 'field-error' : ''}`}
                  placeholder="alexander@example.com"
                />
                {errors.email && <p className="mt-1 text-xs text-coral-600">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="b-phone" className="mb-1 block text-xs font-bold text-navy-900">
                  Phone / WhatsApp *
                </label>
                <div
                  className={`flex rounded-2xl border bg-white overflow-hidden transition focus-within:border-aqua-500 focus-within:ring-2 focus-within:ring-aqua-500/20 ${
                    errors.phone ? 'border-coral-500 ring-2 ring-coral-500/20' : 'border-navy-800/15'
                  }`}
                >
                  {/* Country dial code dropdown */}
                  <div className="relative shrink-0 border-r border-navy-800/15 bg-sand-50/70 hover:bg-sand-100 transition">
                    <select
                      value={countryCode}
                      onChange={(e) => {
                        const newDial = e.target.value;
                        setCountryCode(newDial);
                        const full = `${newDial} ${localPhone}`.trim();
                        setD((prev) => ({ ...prev, phone: full }));
                        if (touched.phone) {
                          setErrors((x) => ({ ...x, phone: validateDetails({ ...d, phone: full }).phone ?? '' }));
                        }
                      }}
                      aria-label="Country dial code"
                      className="h-full cursor-pointer appearance-none bg-transparent pl-3 pr-7 py-2.5 text-xs font-bold text-navy-900 focus:outline-none"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={`${c.code}-${c.dial}`} value={c.dial}>
                          {c.flag} {c.dial} ({c.name})
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={13} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-ink-400" />
                  </div>

                  {/* Local phone number input with dynamic placeholder based on country */}
                  <input
                    id="b-phone"
                    type="tel"
                    autoComplete="tel-national"
                    value={localPhone}
                    onChange={(e) => {
                      let val = e.target.value.replace(/[^\d\s]/g, '');
                      // Strip leading zero if pasted (e.g. 050 -> 50)
                      if (val.startsWith('0')) val = val.slice(1);
                      setLocalPhone(val);
                      const full = `${countryCode} ${val}`.trim();
                      setD((prev) => ({ ...prev, phone: full }));
                      if (touched.phone) {
                        setErrors((x) => ({ ...x, phone: validateDetails({ ...d, phone: full }).phone ?? '' }));
                      }
                    }}
                    onBlur={() => blur('phone')}
                    className="flex-1 bg-transparent px-3 py-2.5 text-sm font-medium text-navy-900 placeholder:text-ink-400/60 focus:outline-none"
                    placeholder={currentCountry.format}
                    maxLength={16}
                  />
                </div>
                {errors.phone ? (
                  <p className="mt-1 text-xs text-coral-600 font-semibold">{errors.phone}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-ink-400">
                    Format: <span className="font-semibold text-navy-800">{countryCode} {currentCountry.format}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="b-notes" className="mb-1 block text-xs font-bold text-navy-900">
                  Special Notes <span className="font-normal text-ink-400">(Optional)</span>
                </label>
                <textarea
                  id="b-notes"
                  rows={2}
                  value={d.notes}
                  onChange={(e) => setD({ ...d, notes: e.target.value })}
                  className="field !py-2.5 !text-sm"
                  placeholder="Arrival notes, preferences…"
                />
              </div>

              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="hidden"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                name="website"
              />

              <button
                type="button"
                className="btn-cta w-full !min-h-[48px] !text-sm font-bold shadow-md"
                onClick={next2}
              >
                Review Booking Details
              </button>
            </div>
          ) : (
            /* STEP 2: REVIEW & SUBMIT */
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => go(1)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-aqua-600 hover:underline"
              >
                <ArrowLeft size={14} /> Back to details
              </button>

              <div className="rounded-2xl border border-navy-800/10 bg-ice-50/70 p-4 text-xs space-y-2">
                <p className="font-black text-sm text-navy-900">{activity.name}</p>
                <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-ink-600">
                  <span className="font-bold text-navy-900">Package:</span>
                  <span>{option.label}</span>
                  <span className="font-bold text-navy-900">Schedule:</span>
                  <span>
                    {dateNice || 'Flexible'} · {slot || prefLabel}
                  </span>
                  <span className="font-bold text-navy-900">Location:</span>
                  <span>{centre.name}</span>
                  <span className="font-bold text-navy-900">Participants:</span>
                  <span>{guests}</span>
                  <span className="font-bold text-navy-900">Contact:</span>
                  <span>
                    {d.name} ({d.phone})
                  </span>
                </div>
                <div className="border-t border-navy-800/10 pt-2 flex justify-between font-black text-sm text-navy-900">
                  <span>Total Due at Centre:</span>
                  <span>{formatAED(total)}</span>
                </div>
              </div>

              <label className="flex cursor-pointer gap-2.5 text-xs text-ink-600">
                <input
                  type="checkbox"
                  checked={accepted}
                  onChange={(e) => {
                    setAccepted(e.target.checked);
                    setErrors({});
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#22A5B3]"
                />
                <span>
                  I agree to the terms, maritime safety briefing, and arrive 15 minutes before the booked slot.
                </span>
              </label>

              {errors.accepted && (
                <p role="alert" className="text-xs font-bold text-coral-600">
                  {errors.accepted}
                </p>
              )}
              {serverError && (
                <p role="alert" className="flex gap-2 rounded-xl bg-coral-500/10 p-3 text-xs text-coral-600">
                  <AlertCircle size={15} className="mt-0.5 shrink-0" />
                  {serverError}
                </p>
              )}

              <button
                type="button"
                disabled={busy}
                className="btn-cta w-full !min-h-[50px] !text-base font-extrabold shadow-md disabled:opacity-50"
                onClick={submit}
              >
                {busy ? 'Sending Request…' : 'Send Booking Request'}
              </button>

              <a
                href={whatsappLink(waText)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost w-full !min-h-[44px] !text-xs font-bold"
              >
                <MessageCircle size={15} /> Book Instantly via WhatsApp
              </a>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

function Confirmation({
  result,
  activity,
  summary,
  wa,
  centreName,
  mapsLink,
}: {
  result: Result;
  activity: Activity;
  summary: {
    option: string;
    dur: string | null;
    dateNice: string;
    prefLabel: string;
    slot: string;
    guests: number;
  };
  wa: string;
  centreName: string;
  mapsLink: string;
}) {
  return (
    <div className="space-y-4 text-center" role="status">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600">
        <CheckCircle2 size={32} />
      </div>

      <div>
        <h3 className="font-display text-2xl font-black text-navy-900">Request Sent!</h3>
        <p className="mt-1 text-xs text-ink-600">
          Your booking request for {activity.name} has been received. Our team at JBR Beach will contact you shortly to
          confirm your slot.
        </p>
      </div>

      <div className="rounded-2xl bg-ice-50 border border-navy-800/10 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-400">Booking Reference</p>
        <p className="font-display text-2xl font-black text-navy-900 tracking-wider">{result.reference}</p>
      </div>

      <div className="space-y-2 pt-2">
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-cta w-full !min-h-[46px] !text-sm font-bold">
          <MessageCircle size={16} /> Confirm on WhatsApp
        </a>
        <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full !min-h-[44px] !text-xs font-bold">
          <Navigation size={15} /> Get Directions to {centreName}
        </a>
        <Link href="/activities" className="block pt-2 text-xs font-bold text-aqua-600 hover:underline">
          ← Browse More Watersports
        </Link>
      </div>
    </div>
  );
}
