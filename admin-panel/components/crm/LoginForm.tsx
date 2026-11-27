'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginForm({
  defaultEmailHint,
  usingDefaultPassword,
  businessName = 'Water Adventure Dubai',
}: {
  defaultEmailHint: string;
  usingDefaultPassword: boolean;
  businessName?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmailHint || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/crm/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#F7F7F7] p-4 text-[14px] text-[#1F1F1F]">
      <form
        onSubmit={onSubmit}
        className="grid w-full max-w-[380px] gap-3 rounded-[18px] border border-[#ECECEC] bg-white p-8"
      >
        <h1 className="font-sans text-[22px] font-bold text-[#111111]">Admin login</h1>
        <p className="text-[#8A8A8A]">Enter your {businessName} CRM credentials.</p>

        <input
          id="crm-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2.5 text-[#1F1F1F] focus:border-[#BDBDBD] focus:outline-none"
        />

        <input
          id="crm-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full rounded-[10px] border border-[#ECECEC] bg-white px-3 py-2.5 text-[#1F1F1F] focus:border-[#BDBDBD] focus:outline-none"
        />

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-[10px] bg-[#111111] px-4 py-2.5 font-medium text-white transition hover:bg-[#333333] disabled:opacity-50"
        >
          {busy ? 'Logging in...' : 'Log in'}
        </button>

        <p className="min-h-[20px] font-medium text-[#111111]">{error}</p>

        {usingDefaultPassword && (
          <div className="rounded-[10px] bg-[#F4F4F4] p-3 text-[12px] text-[#555555]">
            <div className="font-semibold text-[#111111]">Local Dev Login</div>
            <div className="mt-0.5 font-mono">admin@wateradventure.ae / wad-crm-2026</div>
          </div>
        )}

        <a
          href={process.env.NEXT_PUBLIC_STOREFRONT_URL || 'http://localhost:3000'}
          className="pt-1 text-center text-[13px] text-[#8A8A8A] hover:text-[#111111]"
        >
          ← Back to storefront
        </a>
      </form>
    </div>
  );
}
