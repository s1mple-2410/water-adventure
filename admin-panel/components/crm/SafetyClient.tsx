'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { Centre } from '@/lib/centres';
import {
  SAFETY_REASONS,
  type CrmDeal,
  type SafetyBulkAction,
  type SafetyEvent,
  type SafetyGuestImpact,
  type SafetySeverity,
  type SafetyTimeWindow,
} from '@/lib/crm-types';
import { buildWhatsappUrl, CrmModal, formatShortDate, formatTimeAgo, useCrmMoney } from './CrmUi';

function formatDmy(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso;
}

function normalizeIsoDate(input: string): string {
  const s = input.trim();
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  const ymd = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (ymd) return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  return s;
}

function nextDayIso(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function SafetyClient({
  initialEvents,
  deals,
  centres,
  assetsByCentre,
  arrivalNotice,
}: {
  initialEvents: SafetyEvent[];
  deals: CrmDeal[];
  centres: Centre[];
  assetsByCentre: Record<'jbr-1' | 'jbr-2', string[]>;
  arrivalNotice: string;
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const defaultDate = deals.find((d) => d.status !== 'Cancelled')?.bookingDate || new Date().toISOString().slice(0, 10);
  const [events, setEvents] = useState<SafetyEvent[]>(initialEvents);
  const [activeEventId, setActiveEventId] = useState<string>(initialEvents[0]?.id ?? '');

  // Declare form state
  const [selectedCentres, setSelectedCentres] = useState<('jbr-1' | 'jbr-2')[]>(['jbr-1']);
  const [dateText, setDateText] = useState(formatDmy(defaultDate));
  const datePickerRef = useRef<HTMLInputElement>(null);
  const [timeWindow, setTimeWindow] = useState<SafetyTimeWindow>('all');
  const [reason, setReason] = useState<string>(SAFETY_REASONS[0]);
  const [severity, setSeverity] = useState<SafetySeverity>('Hold');
  const [notes, setNotes] = useState('Coast Guard sea-state advisory. All riders must follow instructor briefing and wear life jackets.');
  const [declaring, setDeclaring] = useState(false);

  // Bulk action state
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<SafetyBulkAction>('reschedule');
  const [reschedDate, setReschedDate] = useState(nextDayIso(defaultDate));
  const [reschedTime, setReschedTime] = useState('morning');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Templated message modal
  const [msgModal, setMsgModal] = useState<{
    event: SafetyEvent;
    impact: SafetyGuestImpact;
    channel: 'WhatsApp' | 'SMS';
    body: string;
  } | null>(null);
  const [notice, setNotice] = useState('');

  const activeEvent = useMemo(
    () => events.find((e) => e.id === activeEventId) ?? events[0] ?? null,
    [events, activeEventId],
  );

  const isoDate = normalizeIsoDate(dateText);

  // Live preview of impacted deals & assets before declaring
  const previewDeals = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return [];
    return deals.filter((d) => {
      if (d.status === 'Cancelled' || d.status === 'Completed') return false;
      if (!selectedCentres.includes(d.centre)) return false;
      if (d.bookingDate !== isoDate) return false;
      if (timeWindow === 'all') return true;
      return d.timePref === timeWindow || d.timePref === 'flexible';
    });
  }, [deals, selectedCentres, isoDate, timeWindow]);

  const previewAssets = useMemo(
    () =>
      selectedCentres.flatMap((cid) =>
        (assetsByCentre[cid] ?? []).map((name) => `${name} (${cid === 'jbr-1' ? 'Centre 1' : 'Centre 2'})`),
      ),
    [selectedCentres, assetsByCentre],
  );

  // Global KPI stats
  const kpis = useMemo(() => {
    const activeCount = events.filter((e) => e.status === 'Active').length;
    const allImpacts = events.flatMap((e) => e.impacts);
    const ackCount = allImpacts.filter((i) => i.acknowledged).length;
    const rebookedCount = allImpacts.filter((i) => i.rebooked).length;
    const conversionPct = allImpacts.length ? Math.round((rebookedCount / allImpacts.length) * 100) : 0;
    return {
      activeCount,
      impactedCount: allImpacts.length,
      ackCount,
      rebookedCount,
      conversionPct,
    };
  }, [events]);

  const toggleCentre = (cid: 'jbr-1' | 'jbr-2') => {
    setSelectedCentres((prev) => {
      if (prev.includes(cid)) {
        return prev.length > 1 ? prev.filter((x) => x !== cid) : prev;
      }
      return [...prev, cid];
    });
  };

  const handleDeclare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
      setNotice('Enter a valid date (dd-mm-yyyy or YYYY-MM-DD).');
      return;
    }
    setDeclaring(true);
    setNotice('');
    try {
      const res = await fetch('/api/crm/safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'declare',
          centres: selectedCentres,
          date: isoDate,
          timeWindow,
          reason,
          severity,
          notes,
        }),
      });
      if (res.ok) {
        const { event } = await res.json();
        setEvents((prev) => [event, ...prev]);
        setActiveEventId(event.id);
        setSelectedDealIds(new Set(event.impacts.map((i: SafetyGuestImpact) => i.dealId)));
        setNotice(`Declared ${event.id} (${event.impacts.length} impacted booking(s)).`);
      }
    } finally {
      setDeclaring(false);
    }
  };

  const handleBulkRun = async () => {
    if (!activeEvent || selectedDealIds.size === 0) return;
    setBulkBusy(true);
    setNotice('');
    try {
      const res = await fetch('/api/crm/safety', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'bulk',
          eventId: activeEvent.id,
          dealIds: Array.from(selectedDealIds),
          bulkAction,
          newDate: reschedDate,
          newTimePref: reschedTime,
        }),
      });
      if (res.ok) {
        const { event } = await res.json();
        setEvents((prev) => prev.map((ev) => (ev.id === event.id ? event : ev)));
        setNotice(`Applied "${bulkAction}" to ${selectedDealIds.size} booking(s).`);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const buildTemplateMessage = (ev: SafetyEvent, imp: SafetyGuestImpact) => {
    const centre = centres.find((c) => c.id === imp.centre) ?? centres[0];
    const statusLine =
      imp.actionTaken === 'reschedule'
        ? `Your new rescheduled session is set for ${formatShortDate(imp.rescheduledDate || ev.date)} (${imp.rescheduledTimePref || 'morning'}).`
        : imp.actionTaken === 'credit'
          ? `We have issued a 100% weather credit voucher (${imp.creditCode}) worth ${formatAED(imp.creditAmountAED || imp.dealValueAED)} valid for your next booking.`
          : imp.actionTaken === 'refund'
            ? `A full refund of ${formatAED(imp.dealValueAED)} has been initiated due to sea conditions.`
            : `Your ${imp.activityName} booking (${imp.reference || imp.dealId}) on ${formatShortDate(imp.originalDate)} (${imp.originalTimePref}) is affected by ${ev.reason}. Please reply to confirm a new time slot.`;

    return [
      `Hi ${imp.contactName}, Water Adventure Dubai Safety Control update (${ev.id}):`,
      `Reason: ${ev.reason} (${ev.severity}).`,
      statusLine,
      ``,
      `Beach Location Pin (${centre.name} · ${centre.landmark}):`,
      centre.mapsLink,
      ``,
      `Safety Instructions:`,
      `- ${arrivalNotice}`,
      `- Life jackets and instructor safety briefing are mandatory before departure.`,
      ev.notes ? `- Advisory: ${ev.notes}` : '',
      ``,
      `Please reply "CONFIRMED" to acknowledge this update.`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const openMessageModal = (ev: SafetyEvent, imp: SafetyGuestImpact, channel: 'WhatsApp' | 'SMS') => {
    setMsgModal({
      event: ev,
      impact: imp,
      channel,
      body: buildTemplateMessage(ev, imp),
    });
  };

  const logMessageSent = async () => {
    if (!msgModal) return;
    const res = await fetch('/api/crm/safety', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'message',
        eventId: msgModal.event.id,
        dealId: msgModal.impact.dealId,
        channel: msgModal.channel,
        messageBody: msgModal.body,
      }),
    });
    if (res.ok) {
      const { event } = await res.json();
      setEvents((prev) => prev.map((ev) => (ev.id === event.id ? event : ev)));
      setNotice(`Logged ${msgModal.channel} notification to ${msgModal.impact.contactName}.`);
      setMsgModal(null);
    }
  };

  const toggleTracking = async (
    evId: string,
    dealId: string,
    patch: { acknowledged?: boolean; rebooked?: boolean },
  ) => {
    const res = await fetch('/api/crm/safety', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'acknowledge', eventId: evId, dealId, ...patch }),
    });
    if (res.ok) {
      const { event } = await res.json();
      setEvents((prev) => prev.map((ev) => (ev.id === event.id ? event : ev)));
    }
  };

  const toggleResolve = async (ev: SafetyEvent) => {
    const nextStatus = ev.status === 'Active' ? 'Resolved' : 'Active';
    const res = await fetch('/api/crm/safety', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'resolve', eventId: ev.id, status: nextStatus }),
    });
    if (res.ok) {
      const { event } = await res.json();
      setEvents((prev) => prev.map((item) => (item.id === event.id ? event : item)));
      setNotice(`Event ${event.id} marked ${event.status}.`);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Safety Control</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            Weather &amp; Sea-Condition Override
          </span>
        </div>
        {notice && (
          <span className="rounded-lg bg-[#111111] px-3 py-1.5 text-[12px] font-medium text-white">
            {notice}
          </span>
        )}
      </div>

      {/* KPI Strip */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#111111] text-white">
              <ShieldAlert size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{kpis.activeCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Active Safety Overrides</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <Users size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{kpis.impactedCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Impacted Bookings</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <CheckCircle2 size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">
              {kpis.ackCount} / {kpis.impactedCount}
            </div>
            <div className="text-[13px] text-[#8A8A8A]">Guest Acknowledgements</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <RefreshCw size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">
              {kpis.conversionPct}% ({kpis.rebookedCount})
            </div>
            <div className="text-[13px] text-[#8A8A8A]">Rebooking Conversion</div>
          </div>
        </div>
      </section>

      {/* Declare Weather / Sea Condition Event + Live Impact Preview */}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <h2 className="mb-1 font-sans text-[17px] font-semibold text-[#111111]">
            Declare Weather / Sea-Condition Override
          </h2>
          <p className="mb-4 text-[13px] text-[#8A8A8A]">
            Select affected JBR centre(s), date, time window, and sea-state reason.
          </p>

          <form onSubmit={handleDeclare} className="grid gap-3.5 text-[14px]">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Affected Centres</label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {centres.map((c) => {
                  const active = selectedCentres.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCentre(c.id)}
                      className={`inline-flex items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[13px] font-medium transition ${
                        active
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-[#ECECEC] bg-[#F7F7F7] text-[#555555] hover:text-[#111111]'
                      }`}
                    >
                      <MapPin size={14} />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Affected Date (dd-mm-yyyy)</label>
                <div className="relative mt-1 flex items-center rounded-[10px] border border-[#ECECEC] bg-white">
                  <input
                    type="text"
                    value={dateText}
                    onChange={(e) => setDateText(e.target.value)}
                    placeholder="dd-mm-yyyy or YYYY-MM-DD"
                    className="w-full rounded-[10px] border-0 bg-transparent px-3 py-2 pr-9 text-[13px] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Pick override date"
                    onClick={() => {
                      const el = datePickerRef.current;
                      if (!el) return;
                      if (typeof el.showPicker === 'function') el.showPicker();
                      else el.click();
                    }}
                    className="absolute right-2 rounded p-1 text-[#8A8A8A] hover:text-[#111111]"
                  >
                    <Calendar size={14} />
                  </button>
                  <input
                    ref={datePickerRef}
                    type="date"
                    tabIndex={-1}
                    aria-hidden="true"
                    value={/^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : ''}
                    onChange={(e) => setDateText(e.target.value ? formatDmy(e.target.value) : '')}
                    className="pointer-events-none absolute right-0 top-0 h-0 w-0 opacity-0"
                  />
                </div>
              </div>

              <div>
                <label className="text-[13px] text-[#8A8A8A]">Time Window</label>
                <select
                  value={timeWindow}
                  onChange={(e) => setTimeWindow(e.target.value as SafetyTimeWindow)}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="all">All Day</option>
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="sunset">Late afternoon / sunset</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Weather / Sea Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
                >
                  {SAFETY_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Severity Level</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as SafetySeverity)}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
                >
                  <option value="Advisory">Advisory (Monitor)</option>
                  <option value="Hold">Hold (Reschedule Recommended)</option>
                  <option value="Closure">Closure (Operations Halted)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[13px] text-[#8A8A8A]">Safety Instructions &amp; Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5 text-[13px]"
              />
            </div>

            <button
              type="submit"
              disabled={declaring}
              className="rounded-[10px] bg-[#111111] px-4 py-2.5 font-medium text-white hover:bg-[#333333] disabled:opacity-50"
            >
              {declaring
                ? 'Declaring Override...'
                : `Declare Safety Override (${previewDeals.length} Impacted Booking${previewDeals.length === 1 ? '' : 's'})`}
            </button>
          </form>
        </section>

        {/* Live Impact Preview Card */}
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <h3 className="font-sans text-[17px] font-semibold text-[#111111]">Live Impact Preview</h3>
          <p className="mb-4 text-[13px] text-[#8A8A8A]">
            Bookings &amp; beach assets affected on {formatShortDate(isoDate)} ({timeWindow})
          </p>

          <div className="mb-4">
            <div className="mb-2 text-[12px] font-semibold uppercase text-[#8A8A8A]">
              Impacted Assets ({previewAssets.length})
            </div>
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
              {previewAssets.map((a) => (
                <span key={a} className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] text-[#444444]">
                  {a}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 text-[12px] font-semibold uppercase text-[#8A8A8A]">
              Matching Bookings ({previewDeals.length})
            </div>
            {previewDeals.length === 0 ? (
              <div className="rounded-[12px] bg-[#F7F7F7] p-4 text-center text-[13px] text-[#8A8A8A]">
                No open bookings match this centre, date &amp; time window.
              </div>
            ) : (
              <div className="max-h-56 divide-y divide-[#ECECEC] overflow-y-auto rounded-[12px] border border-[#ECECEC]">
                {previewDeals.map((d) => (
                  <div key={d.id} className="flex items-center justify-between px-3 py-2.5 text-[13px]">
                    <div>
                      <div className="font-semibold text-[#111111]">{d.contactName}</div>
                      <div className="text-[12px] text-[#8A8A8A]">
                        {d.items[0]?.activityName ?? d.title} · {d.timePref} · {d.guests}p
                      </div>
                    </div>
                    <span className="font-semibold text-[#111111]">{formatAED(d.dealValueAED)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Declared Safety Events Workspace */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-sans text-[17px] font-semibold text-[#111111]">
            Declared Safety Events ({events.length})
          </h2>
          {events.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setActiveEventId(ev.id);
                    setSelectedDealIds(new Set());
                  }}
                  className={`rounded-[10px] border px-3 py-1.5 text-[12px] font-medium transition ${
                    activeEvent?.id === ev.id
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#ECECEC] bg-[#F4F4F4] text-[#444444] hover:text-[#111111]'
                  }`}
                >
                  {ev.id} · {ev.status}
                </button>
              ))}
            </div>
          )}
        </div>

        {!activeEvent ? (
          <div className="py-10 text-center text-[13px] text-[#8A8A8A]">
            No weather or sea-condition overrides declared yet. Use the form above to declare an event.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Active Event Banner */}
            <div className="flex flex-wrap items-start justify-between gap-4 rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[12px] font-semibold text-[#111111]">{activeEvent.id}</span>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-[12px] font-medium ${
                      activeEvent.status === 'Active' ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#555555]'
                    }`}
                  >
                    {activeEvent.status} · {activeEvent.severity}
                  </span>
                  <span className="text-[12px] text-[#8A8A8A]">
                    {formatShortDate(activeEvent.date)} ({activeEvent.timeWindow})
                  </span>
                </div>
                <div className="mt-1 font-semibold text-[#111111]">{activeEvent.title}</div>
                {activeEvent.notes && <p className="mt-1 text-[13px] text-[#555555]">{activeEvent.notes}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeEvent.impactedAssets.map((a) => (
                    <span key={a} className="rounded-md bg-white px-2 py-0.5 text-[11px] text-[#555555] ring-1 ring-[#ECECEC]">
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleResolve(activeEvent)}
                className="rounded-[10px] border border-[#ECECEC] bg-white px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#F4F4F4]"
              >
                {activeEvent.status === 'Active' ? 'Mark Resolved' : 'Re-open Event'}
              </button>
            </div>

            {/* Bulk Actions Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#ECECEC] bg-white p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[13px] font-semibold text-[#111111]">
                  Bulk Action ({selectedDealIds.size} selected):
                </span>
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value as SafetyBulkAction)}
                  className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-1.5 text-[13px]"
                >
                  <option value="reschedule">Reschedule Bookings</option>
                  <option value="credit">Offer Weather Credit Voucher</option>
                  <option value="refund">Initiate Full Refund</option>
                  <option value="cancel">Cancel (Weather)</option>
                </select>

                {bulkAction === 'reschedule' && (
                  <>
                    <input
                      type="date"
                      value={reschedDate}
                      onChange={(e) => setReschedDate(e.target.value)}
                      className="rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-1.5 text-[13px]"
                    />
                    <select
                      value={reschedTime}
                      onChange={(e) => setReschedTime(e.target.value)}
                      className="rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-1.5 text-[13px]"
                    >
                      <option value="morning">Morning</option>
                      <option value="afternoon">Afternoon</option>
                      <option value="sunset">Sunset</option>
                      <option value="flexible">Flexible</option>
                    </select>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={bulkBusy || selectedDealIds.size === 0}
                onClick={handleBulkRun}
                className="rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333] disabled:opacity-40"
              >
                {bulkBusy ? 'Applying...' : 'Apply Bulk Action'}
              </button>
            </div>

            {/* Impacted Bookings Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                    <th className="w-9 px-3 py-2.5">
                      <input
                        type="checkbox"
                        aria-label="Select all impacted bookings"
                        checked={
                          activeEvent.impacts.length > 0 &&
                          selectedDealIds.size === activeEvent.impacts.length
                        }
                        onChange={(e) =>
                          setSelectedDealIds(
                            e.target.checked ? new Set(activeEvent.impacts.map((i) => i.dealId)) : new Set(),
                          )
                        }
                        className="h-4 w-4 accent-[#111111]"
                      />
                    </th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">Guest &amp; Activity</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">Original Slot</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">Resolution</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">Notify Guest</th>
                    <th className="whitespace-nowrap px-3 py-2.5 font-medium">Ack &amp; Rebooking</th>
                  </tr>
                </thead>
                <tbody>
                  {activeEvent.impacts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#8A8A8A]">
                        No bookings were impacted by this override.
                      </td>
                    </tr>
                  ) : (
                    activeEvent.impacts.map((imp) => (
                      <tr key={imp.dealId} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                        <td className="px-3 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedDealIds.has(imp.dealId)}
                            onChange={() =>
                              setSelectedDealIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(imp.dealId)) next.delete(imp.dealId);
                                else next.add(imp.dealId);
                                return next;
                              })
                            }
                            className="h-4 w-4 accent-[#111111]"
                          />
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <Link href={`/deals/${imp.dealId}`} className="font-semibold text-[#111111] underline">
                            {imp.contactName}
                          </Link>
                          <div className="text-[12px] text-[#555555]">
                            {imp.activityName} · {imp.guests}p · {formatAED(imp.dealValueAED)}
                          </div>
                          <div className="font-mono text-[11px] text-[#8A8A8A]">{imp.reference || imp.dealId}</div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-[13px] text-[#555555]">
                          <div>{formatShortDate(imp.originalDate)}</div>
                          <div className="text-[12px] capitalize text-[#8A8A8A]">
                            {imp.originalTimePref} · {imp.centre === 'jbr-1' ? 'Centre 1' : 'Centre 2'}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          {imp.actionTaken ? (
                            <div>
                              <span className="inline-block rounded-lg bg-[#111111] px-2.5 py-1 text-[12px] font-medium capitalize text-white">
                                {imp.actionTaken}
                              </span>
                              {imp.rescheduledDate && (
                                <div className="mt-1 text-[12px] text-[#555555]">
                                  New: {formatShortDate(imp.rescheduledDate)} ({imp.rescheduledTimePref})
                                </div>
                              )}
                              {imp.creditCode && (
                                <div className="mt-1 font-mono text-[11px] text-[#555555]">
                                  {imp.creditCode} ({formatAED(imp.creditAmountAED || 0)})
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] text-[#555555]">
                              Pending Action
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openMessageModal(activeEvent, imp, 'WhatsApp')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] px-2.5 py-1.5 text-[12px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                            >
                              <MessageCircle size={12} />
                              <span>WhatsApp</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openMessageModal(activeEvent, imp, 'SMS')}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F4] px-2.5 py-1.5 text-[12px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                            >
                              <MessageSquare size={12} />
                              <span>SMS</span>
                            </button>
                          </div>
                          {imp.messageSentAt && (
                            <div className="mt-1 text-[11px] text-[#8A8A8A]">
                              {imp.messageChannel} sent {formatTimeAgo(imp.messageSentAt)}
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <div className="flex flex-col gap-1.5 text-[12px]">
                            <label className="inline-flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={imp.acknowledged}
                                onChange={(e) =>
                                  toggleTracking(activeEvent.id, imp.dealId, { acknowledged: e.target.checked })
                                }
                                className="h-4 w-4 accent-[#111111]"
                              />
                              <span className="font-medium text-[#111111]">Acknowledged</span>
                            </label>
                            <label className="inline-flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                checked={imp.rebooked}
                                onChange={(e) =>
                                  toggleTracking(activeEvent.id, imp.dealId, { rebooked: e.target.checked })
                                }
                                className="h-4 w-4 accent-[#111111]"
                              />
                              <span className="text-[#555555]">Rebooked / Converted</span>
                            </label>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Templated WhatsApp / SMS Composer Modal */}
      <CrmModal
        open={Boolean(msgModal)}
        onClose={() => setMsgModal(null)}
        title={msgModal ? `Send ${msgModal.channel} Safety Update` : 'Send Update'}
        subtitle={
          msgModal
            ? `${msgModal.impact.contactName} (${msgModal.impact.phone || 'No phone'}) · Includes new time, JBR pin & safety rules`
            : undefined
        }
        maxWidth="max-w-xl"
      >
        {msgModal && (
          <div className="space-y-4 text-[14px]">
            <textarea
              rows={10}
              value={msgModal.body}
              onChange={(e) => setMsgModal({ ...msgModal, body: e.target.value })}
              className="w-full rounded-[12px] border border-[#ECECEC] bg-[#FAFAFA] p-3 text-[13px] leading-relaxed text-[#111111]"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {msgModal.channel === 'WhatsApp' ? (
                  <a
                    href={buildWhatsappUrl(msgModal.impact.phone, msgModal.body)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={logMessageSent}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
                  >
                    <MessageCircle size={14} />
                    <span>Open WhatsApp &amp; Log Sent</span>
                  </a>
                ) : (
                  <a
                    href={`sms:${msgModal.impact.phone}?body=${encodeURIComponent(msgModal.body)}`}
                    onClick={logMessageSent}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#333333]"
                  >
                    <MessageSquare size={14} />
                    <span>Open SMS &amp; Log Sent</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(msgModal.body);
                    logMessageSent();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F4F4F4] px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
                >
                  <Copy size={14} />
                  <span>Copy &amp; Log Sent</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMsgModal(null)}
                className="rounded-[10px] bg-[#F4F4F4] px-4 py-2 text-[13px] font-medium text-[#555555]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </CrmModal>
    </div>
  );
}
