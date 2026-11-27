'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CreditCard, Image as ImageIcon, Plus, RotateCcw, Shield, Trash2, Upload, Users } from 'lucide-react';
import { CRM_CURRENCIES, type CrmCurrency, type CrmUser, type SafeCrmSettings } from '@/lib/crm-types';
import { Avatar, formatMoneyWithCurrency } from './CrmUi';

export default function SettingsClient({
  initialSettings,
  initialUsers,
}: {
  initialSettings: SafeCrmSettings;
  initialUsers: CrmUser[];
}) {
  const router = useRouter();
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState<SafeCrmSettings>(initialSettings);
  const [users, setUsers] = useState<CrmUser[]>(initialUsers);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    role: 'Operations' as CrmUser['role'],
  });

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const res = await fetch('/api/crm/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...settings,
          newPassword: newPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not save settings.');
        return;
      }
      setSettings(data.settings);
      setNewPassword('');
      setNotice('CRM settings saved.');
      window.dispatchEvent(
        new CustomEvent('wad-crm-currency-updated', {
          detail: {
            currency: data.settings.currency,
            currencyRate: data.settings.currencyRate,
            logoUrl: data.settings.logoUrl,
          },
        }),
      );
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file?: File) => {
    if (!file) return;
    setUploadingLogo(true);
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/crm/logo', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not upload logo.');
        return;
      }
      setSettings(data.settings);
      setNotice('CRM logo updated.');
      window.dispatchEvent(
        new CustomEvent('wad-crm-currency-updated', { detail: { logoUrl: data.logoUrl } }),
      );
      router.refresh();
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  };

  const resetLogo = async () => {
    setUploadingLogo(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/crm/logo', { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        setSettings(data.settings);
        setNotice('Reset to default Water Adventure logo.');
        window.dispatchEvent(
          new CustomEvent('wad-crm-currency-updated', { detail: { logoUrl: data.logoUrl } }),
        );
        router.refresh();
      }
    } finally {
      setUploadingLogo(false);
    }
  };

  const addMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffForm.name.trim() || !staffForm.email.trim()) return;
    setError('');
    const res = await fetch('/api/crm/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_user', ...staffForm }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
      setStaffForm({ name: '', email: '', role: 'Operations' });
      setNotice('Staff member added.');
    }
  };

  const removeMember = async (id: string) => {
    const res = await fetch('/api/crm/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'remove_user', id }),
    });
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users);
    }
  };

  return (
    <div className="grid gap-5">
      <div className="hidden items-center justify-between lg:flex">
        <div className="flex items-center gap-3">
          <h1 className="font-sans text-[22px] font-semibold text-[#111111]">Settings</h1>
          <span className="rounded-lg bg-white px-2.5 py-0.5 text-[13px] font-medium text-[#8A8A8A] ring-1 ring-[#ECECEC]">
            CRM Configuration
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          {error && <span className="rounded-lg bg-[#F4F4F4] px-3 py-1.5 text-[12px] font-semibold text-[#111111]">{error}</span>}
          {notice && <span className="rounded-lg bg-[#111111] px-3 py-1.5 text-[12px] font-medium text-white">{notice}</span>}
          <Link
            href="/payments"
            className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F4F4F4] px-3.5 py-2 text-[13px] font-medium text-[#111111] hover:bg-[#E9E9E9]"
          >
            <CreditCard size={14} />
            <span>Payment Gateway</span>
          </Link>
        </div>
      </div>

      <form onSubmit={saveSettings} className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        {/* Left Column: Business, Invoices, Pipeline */}
        <div className="space-y-5">
          <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
            <h2 className="mb-4 font-sans text-[17px] font-semibold text-[#111111]">Business &amp; JBR Operations</h2>
            <div className="grid gap-3.5 text-[14px]">
              {/* CRM Logo Upload & Preview */}
              <div className="rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-4">
                <div className="mb-2.5 flex items-center gap-2 text-[13px] font-semibold text-[#111111]">
                  <ImageIcon size={15} />
                  <span>CRM Brand Logo (Sidebar &amp; Invoices)</span>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-16 min-w-[140px] items-center justify-center rounded-[10px] border border-[#ECECEC] bg-white px-3">
                    <img
                      src={settings.logoUrl}
                      alt="CRM Logo Preview"
                      className="max-h-12 w-auto max-w-[160px] object-contain"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <div className="flex flex-wrap gap-2">
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        onChange={(e) => handleLogoUpload(e.target.files?.[0])}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingLogo}
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#111111] px-3.5 py-2 text-[12px] font-medium text-white hover:bg-[#333333] disabled:opacity-50"
                      >
                        <Upload size={13} />
                        <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={uploadingLogo}
                        onClick={resetLogo}
                        className="inline-flex items-center gap-1.5 rounded-[10px] bg-white px-3 py-2 text-[12px] font-medium text-[#1F1F1F] ring-1 ring-[#ECECEC] hover:bg-[#F4F4F4]"
                      >
                        <RotateCcw size={13} />
                        <span>Reset Default</span>
                      </button>
                    </div>
                    <input
                      value={settings.logoUrl}
                      onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                      placeholder="/images/water-adventure-logo.png or https://..."
                      className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-1.5 text-[12px]"
                    />
                  </div>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Business Name</label>
                  <input
                    value={settings.businessName}
                    onChange={(e) => setSettings({ ...settings, businessName: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Storefront URL</label>
                  <input
                    value={settings.siteUrl}
                    onChange={(e) => setSettings({ ...settings, siteUrl: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Display Currency</label>
                  <select
                    value={settings.currency}
                    onChange={(e) => {
                      const next = e.target.value as CrmCurrency;
                      const meta = CRM_CURRENCIES.find((c) => c.code === next);
                      setSettings({
                        ...settings,
                        currency: next,
                        currencyRate: meta?.defaultRateFromAED ?? 1,
                      });
                    }}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                  >
                    {CRM_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">
                    Conversion Rate (1 AED = {settings.currencyRate} {settings.currency})
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    value={settings.currencyRate}
                    onChange={(e) => setSettings({ ...settings, currencyRate: Number(e.target.value) || 1 })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                  <div className="mt-1 text-[12px] text-[#8A8A8A]">
                    Preview: AED 250 = <strong className="text-[#111111]">{formatMoneyWithCurrency(250, settings.currency, settings.currencyRate)}</strong>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Booking Email</label>
                  <input
                    type="email"
                    value={settings.bookingEmail}
                    onChange={(e) => setSettings({ ...settings, bookingEmail: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Support Email</label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings({ ...settings, supportEmail: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Phone Number</label>
                  <input
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">WhatsApp Number (no +)</label>
                  <input
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">JBR Centre 1 Hours</label>
                  <input
                    value={settings.centre1Hours}
                    onChange={(e) => setSettings({ ...settings, centre1Hours: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">JBR Centre 2 Hours</label>
                  <input
                    value={settings.centre2Hours}
                    onChange={(e) => setSettings({ ...settings, centre2Hours: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="text-[13px] text-[#8A8A8A]">Guest Arrival &amp; ID Notice</label>
                <textarea
                  rows={2}
                  value={settings.arrivalNotice}
                  onChange={(e) => setSettings({ ...settings, arrivalNotice: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
                />
              </div>
            </div>
          </section>

          <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
            <h2 className="mb-4 font-sans text-[17px] font-semibold text-[#111111]">Bills, Invoices &amp; UAE VAT</h2>
            <div className="grid gap-3.5 text-[14px]">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Invoice Prefix</label>
                  <input
                    value={settings.invoicePrefix}
                    onChange={(e) => setSettings({ ...settings, invoicePrefix: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">Tax Label</label>
                  <input
                    value={settings.taxLabel}
                    onChange={(e) => setSettings({ ...settings, taxLabel: e.target.value })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[13px] text-[#8A8A8A]">VAT Mode</label>
                  <select
                    value={settings.taxMode}
                    onChange={(e) => setSettings({ ...settings, taxMode: e.target.value as SafeCrmSettings['taxMode'] })}
                    className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                  >
                    <option value="included">Included in Price</option>
                    <option value="added">Added on Checkout</option>
                    <option value="none">No Tax Line</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[13px] text-[#8A8A8A]">UAE TRN (Tax Registration Number)</label>
                <input
                  value={settings.trnNumber}
                  onChange={(e) => setSettings({ ...settings, trnNumber: e.target.value })}
                  placeholder="Optional 15-digit UAE TRN"
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
                />
              </div>

              <div>
                <label className="text-[13px] text-[#8A8A8A]">Invoice Terms / Footer Note</label>
                <textarea
                  rows={2}
                  value={settings.invoiceFooter}
                  onChange={(e) => setSettings({ ...settings, invoiceFooter: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] p-2.5"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Pipeline Defaults, Security, Save */}
        <div className="space-y-5">
          <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
            <h2 className="mb-4 font-sans text-[17px] font-semibold text-[#111111]">Pipeline &amp; Storefront Sync</h2>
            <div className="grid gap-3.5 text-[14px]">
              <div>
                <label className="text-[13px] text-[#8A8A8A]">Default Lead Owner</label>
                <select
                  value={settings.defaultLeadOwner}
                  onChange={(e) => setSettings({ ...settings, defaultLeadOwner: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[13px] text-[#8A8A8A]">Default Booking Deal Owner</label>
                <select
                  value={settings.defaultDealOwner}
                  onChange={(e) => setSettings({ ...settings, defaultDealOwner: e.target.value })}
                  className="mt-1 w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2.5 rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-4 text-[13px]">
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={settings.autoSyncBookings}
                    onChange={(e) => setSettings({ ...settings, autoSyncBookings: e.target.checked })}
                    className="h-4 w-4 accent-[#111111]"
                  />
                  <span>Auto-sync website bookings &amp; checkout to Deals &amp; Invoices</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={settings.autoSyncEnquiries}
                    onChange={(e) => setSettings({ ...settings, autoSyncEnquiries: e.target.checked })}
                    className="h-4 w-4 accent-[#111111]"
                  />
                  <span>Auto-sync /contact enquiries to CRM Leads</span>
                </label>
                <label className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={settings.requireLostReason}
                    onChange={(e) => setSettings({ ...settings, requireLostReason: e.target.checked })}
                    className="h-4 w-4 accent-[#111111]"
                  />
                  <span>Require reason when cancelling a booking deal</span>
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
            <div className="mb-3 flex items-center gap-2">
              <Shield size={17} className="text-[#111111]" />
              <h2 className="font-sans text-[17px] font-semibold text-[#111111]">Admin Security</h2>
            </div>
            <p className="mb-3 text-[13px] text-[#8A8A8A]">
              {settings.hasCustomPassword
                ? 'A custom CRM admin password is active. Leave blank to keep it.'
                : 'Using environment default password. Set a new password below (min 6 characters).'}
            </p>
            <div>
              <label className="text-[13px] text-[#8A8A8A]">New Admin Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                className="mt-1 w-full rounded-[10px] border border-[#ECECEC] px-3 py-2"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-4 w-full rounded-[10px] bg-[#111111] px-4 py-2.5 font-medium text-white hover:bg-[#333333] disabled:opacity-50"
            >
              {saving ? 'Saving settings...' : 'Save all settings'}
            </button>
          </section>
        </div>
      </form>

      {/* Staff Team Section (outside main settings form) */}
      <section className="rounded-[18px] border border-[#ECECEC] bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Users size={18} className="text-[#111111]" />
          <h2 className="font-sans text-[17px] font-semibold text-[#111111]">CRM Staff Team</h2>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <div className="divide-y divide-[#ECECEC]">
            {users.map((u) => (
              <div key={u.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} size="sm" />
                  <div>
                    <div className="font-semibold text-[#111111]">{u.name}</div>
                    <div className="text-[12px] text-[#8A8A8A]">{u.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-[#F4F4F4] px-2.5 py-1 text-[12px] font-medium text-[#444444]">
                    {u.role}
                  </span>
                  {u.id !== 'usr-admin' && (
                    <button
                      type="button"
                      onClick={() => removeMember(u.id)}
                      className="rounded-lg p-1.5 text-[#8A8A8A] hover:bg-[#F4F4F4] hover:text-[#111111]"
                      title="Remove staff member"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={addMember} className="space-y-3 rounded-[14px] border border-[#ECECEC] bg-[#FAFAFA] p-4 text-[13px]">
            <div className="font-semibold text-[#111111]">Add Staff Member</div>
            <input
              required
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              placeholder="Full name (e.g. Rashid · Centre 1)"
              className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="email"
                value={staffForm.email}
                onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                placeholder="staff@wateradventure.ae"
                className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2"
              />
              <select
                value={staffForm.role}
                onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value as CrmUser['role'] })}
                className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-2.5 py-2"
              >
                <option value="Operations">Operations</option>
                <option value="Sales">Sales</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#111111] px-4 py-2 font-medium text-white hover:bg-[#333333]"
            >
              <Plus size={14} />
              <span>Add Team Member</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
