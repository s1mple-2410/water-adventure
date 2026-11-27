'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Banknote, CheckCircle2, Clock, Copy, CreditCard, Link2 } from 'lucide-react';
import { CRM_CURRENCIES, type CrmCurrency, type CrmDeal, type PaymentGatewayProvider, type SafePaymentGatewayConfig } from '@/lib/crm-types';
import { formatShortDate, useCrmMoney } from './CrmUi';

const PROVIDERS: { id: PaymentGatewayProvider; label: string; note: string }[] = [
  { id: 'stripe', label: 'Stripe', note: 'Hosted Checkout + Apple Pay / Cards (UAE)' },
  { id: 'telr', label: 'Telr', note: 'Popular UAE AED hosted payment gateway' },
  { id: 'ngenius', label: 'Network International (N-Genius)', note: 'UAE acquiring & card checkout' },
  { id: 'paytabs', label: 'PayTabs', note: 'GCC / UAE cards & payment links' },
];

export default function PaymentsClient({
  initialConfig,
  initialDeals,
}: {
  initialConfig: SafePaymentGatewayConfig;
  initialDeals: CrmDeal[];
}) {
  const { formatMoney: formatAED } = useCrmMoney();
  const [config, setConfig] = useState<SafePaymentGatewayConfig>(initialConfig);
  const [deals, setDeals] = useState<CrmDeal[]>(initialDeals);
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [webhookSecretInput, setWebhookSecretInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'Unpaid' | 'Link Sent' | 'Paid'>('all');

  const stats = useMemo(() => {
    const active = deals.filter((d) => d.status !== 'Cancelled');
    const paidDeals = active.filter((d) => d.paymentStatus === 'Paid');
    const linkDeals = active.filter((d) => d.paymentStatus === 'Link Sent');
    const unpaidDeals = active.filter((d) => d.paymentStatus === 'Unpaid');
    return {
      collectedAED: paidDeals.reduce((s, d) => s + d.dealValueAED, 0),
      pendingAED: unpaidDeals.reduce((s, d) => s + d.dealValueAED, 0) + linkDeals.reduce((s, d) => s + d.dealValueAED, 0),
      paidCount: paidDeals.length,
      linkCount: linkDeals.length,
    };
  }, [deals]);

  const filteredDeals = useMemo(
    () => deals.filter((d) => (filterStatus === 'all' ? true : d.paymentStatus === filterStatus)),
    [deals, filterStatus],
  );

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const res = await fetch('/api/crm/payments', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: config.provider,
          mode: config.mode,
          currency: config.currency,
          enableOnlineCard: config.enableOnlineCard,
          enablePayAtCentre: config.enablePayAtCentre,
          enableWhatsappLink: config.enableWhatsappLink,
          merchantId: config.merchantId,
          publicKey: config.publicKey,
          secretKey: secretKeyInput,
          webhookSecret: webhookSecretInput,
          successUrl: config.successUrl,
          cancelUrl: config.cancelUrl,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setConfig(data.config);
        setSecretKeyInput('');
        setWebhookSecretInput('');
        setNotice('Payment gateway settings saved.');
      }
    } finally {
      setSaving(false);
    }
  };

  const updateDealPayment = async (dealId: string, paymentStatus: CrmDeal['paymentStatus']) => {
    setDeals((prev) => prev.map((d) => (d.id === dealId ? { ...d, paymentStatus } : d)));
    const res = await fetch(`/api/crm/deals/${dealId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentStatus }),
    });
    if (res.ok) {
      const { deal } = await res.json();
      setDeals((prev) => prev.map((d) => (d.id === dealId ? deal : d)));
    }
  };

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/payment/webhook`
      : 'https://wateradventure.ae/api/payment/webhook';

  const copyWebhook = () => {
    navigator.clipboard?.writeText(webhookUrl);
    setNotice('Webhook URL copied.');
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Payment Gateway</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            {config.mode === 'live' ? 'Live' : 'Test Mode'}
          </span>
        </div>
        {notice && <span className="rounded-lg bg-[#111111] px-3 py-1.5 text-[12px] font-medium text-white">{notice}</span>}
      </div>

      {/* Stats Card */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#111111] text-white">
              <Banknote size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{formatAED(stats.collectedAED)}</div>
            <div className="text-[13px] text-[#8A8A8A]">Collected Revenue</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <Clock size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{formatAED(stats.pendingAED)}</div>
            <div className="text-[13px] text-[#8A8A8A]">Awaiting Collection</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <Link2 size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{stats.linkCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Payment Links Sent</div>
          </div>

          <div className="rounded-[16px] border border-[#ECECEC] p-4">
            <span className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#F4F4F4] text-[#111111]">
              <CheckCircle2 size={20} strokeWidth={1.8} />
            </span>
            <div className="text-[22px] font-semibold text-[#111111]">{stats.paidCount}</div>
            <div className="text-[13px] text-[#8A8A8A]">Paid Bookings</div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        {/* Gateway Settings Form */}
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <CreditCard size={18} className="text-[#111111]" />
            <h2 className="font-sans text-[17px] font-semibold text-[#111111]">Gateway Configuration</h2>
          </div>

          <form onSubmit={saveConfig} className="grid gap-4 text-[14px]">
            <div>
              <label className="text-[13px] text-[#8A8A8A]">Provider</label>
              <select
                value={config.provider}
                onChange={(e) => setConfig({ ...config, provider: e.target.value as PaymentGatewayProvider })}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
              >
                {PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[12px] text-[#8A8A8A]">
                {PROVIDERS.find((p) => p.id === config.provider)?.note}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Environment</label>
                <select
                  value={config.mode}
                  onChange={(e) => setConfig({ ...config, mode: e.target.value as 'test' | 'live' })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                >
                  <option value="test">Test / Sandbox</option>
                  <option value="live">Live Production</option>
                </select>
              </div>
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Currency</label>
                <select
                  value={config.currency}
                  onChange={(e) => setConfig({ ...config, currency: e.target.value as CrmCurrency })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                >
                  {CRM_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-4">
              <div className="text-[13px] font-semibold text-[#111111]">Enabled Checkout Methods</div>
              <label className="flex items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={config.enableOnlineCard}
                  onChange={(e) => setConfig({ ...config, enableOnlineCard: e.target.checked })}
                  className="h-4 w-4 accent-[#111111]"
                />
                <span>Online Card Checkout</span>
              </label>
              <label className="flex items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={config.enablePayAtCentre}
                  onChange={(e) => setConfig({ ...config, enablePayAtCentre: e.target.checked })}
                  className="h-4 w-4 accent-[#111111]"
                />
                <span>Pay at JBR Beach Centre</span>
              </label>
              <label className="flex items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={config.enableWhatsappLink}
                  onChange={(e) => setConfig({ ...config, enableWhatsappLink: e.target.checked })}
                  className="h-4 w-4 accent-[#111111]"
                />
                <span>WhatsApp Payment Link</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Merchant / Store ID</label>
                <input
                  value={config.merchantId}
                  onChange={(e) => setConfig({ ...config, merchantId: e.target.value })}
                  placeholder="acct_... or Store ID"
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                />
              </div>
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Public / Publishable Key</label>
                <input
                  value={config.publicKey}
                  onChange={(e) => setConfig({ ...config, publicKey: e.target.value })}
                  placeholder="pk_test_..."
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="text-[13px] text-[#8A8A8A]">
                Secret Key {config.hasSecretKey ? `(${config.secretKeyMasked})` : ''}
              </label>
              <input
                type="password"
                value={secretKeyInput}
                onChange={(e) => setSecretKeyInput(e.target.value)}
                placeholder={config.hasSecretKey ? 'Leave blank to keep existing key' : 'sk_test_...'}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>

            <div>
              <label className="text-[13px] text-[#8A8A8A]">
                Webhook Signing Secret {config.hasWebhookSecret ? `(${config.webhookSecretMasked})` : ''}
              </label>
              <input
                type="password"
                value={webhookSecretInput}
                onChange={(e) => setWebhookSecretInput(e.target.value)}
                placeholder={config.hasWebhookSecret ? 'Leave blank to keep existing secret' : 'whsec_...'}
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>

            <div className="rounded-[12px] bg-[#F4F4F4] p-3 text-[12px] text-[#555555]">
              <div className="font-semibold text-[#111111]">Webhook Endpoint</div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <code className="truncate font-mono">{webhookUrl}</code>
                <button
                  type="button"
                  onClick={copyWebhook}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111]"
                >
                  <Copy size={12} />
                  <span>Copy</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-[10px] bg-[#111111] px-4 py-2.5 font-medium text-white hover:bg-[#333333] disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save gateway settings'}
            </button>
          </form>
        </section>

        {/* Booking Payments Ledger */}
        <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-[17px] font-semibold text-[#111111]">Booking Payments</h2>
              <p className="text-[13px] text-[#8A8A8A]">Track and update payment collection per booking</p>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'Unpaid' | 'Link Sent' | 'Paid')}
              className="rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2 text-[13px]"
            >
              <option value="all">All Payments</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Link Sent">Link Sent</option>
              <option value="Paid">Paid</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#ECECEC] bg-[#FAFAFA] text-[#8A8A8A]">
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Reference</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Guest</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Date</th>
                  <th className="whitespace-nowrap px-3 py-2.5 text-right font-medium">Amount</th>
                  <th className="whitespace-nowrap px-3 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeals.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#8A8A8A]">
                      No matching booking payments.
                    </td>
                  </tr>
                ) : (
                  filteredDeals.map((d) => (
                    <tr key={d.id} className="border-b border-[#ECECEC] hover:bg-[#FAFAFA]">
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[12px]">
                        <Link href={`/deals/${d.id}`} className="font-medium text-[#111111] underline">
                          {d.reference || d.id}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="font-medium text-[#111111]">{d.contactName}</div>
                        <div className="text-[12px] text-[#8A8A8A]">{d.items[0]?.activityName ?? d.title}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#555555]">
                        {formatShortDate(d.bookingDate)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-[#111111]">
                        {formatAED(d.dealValueAED)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <select
                          value={d.paymentStatus}
                          onChange={(e) => updateDealPayment(d.id, e.target.value as CrmDeal['paymentStatus'])}
                          className={`rounded-lg border border-[#ECECEC] px-2.5 py-1 text-[12px] font-medium ${
                            d.paymentStatus === 'Paid'
                              ? 'bg-[#111111] text-white'
                              : 'bg-[#F4F4F4] text-[#444444]'
                          }`}
                        >
                          <option value="Unpaid">Unpaid</option>
                          <option value="Link Sent">Link Sent</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
