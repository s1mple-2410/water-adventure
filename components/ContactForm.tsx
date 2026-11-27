'use client';

import { useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { validateContact } from '@/lib/validation';
import { trackEvent } from '@/lib/analytics';

export default function ContactForm() {
  const [v, setV] = useState({ name: '', email: '', phone: '', message: '', website: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const set = (k: keyof typeof v, val: string) => {
    setV((x) => ({ ...x, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: (validateContact({ ...v, [k]: val }) as Record<string, string>)[k] ?? '' }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateContact(v) as Record<string, string>;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setState('sending'); setMsg('');
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) });
      const data = await res.json();
      if (!res.ok) { if (data.fields) setErrors(data.fields); setState('error'); setMsg(data.error ?? 'Something went wrong.'); return; }
      trackEvent('contact_form_submitted');
      setState('ok'); setV({ name: '', email: '', phone: '', message: '', website: '' });
    } catch { setState('error'); setMsg('Network problem. Please try again or use WhatsApp.'); }
  };

  if (state === 'ok') {
    return (
      <div role="status" className="rounded-xl2 border border-aqua-500/40 bg-ice-100 p-8 text-center">
        <CheckCircle2 className="mx-auto text-aqua-600" size={40} />
        <h3 className="mt-3 text-xl font-extrabold">Message sent</h3>
        <p className="mt-1 text-ink-600">Thank you. We will reply by email as soon as we can.</p>
        <button type="button" onClick={() => setState('idle')} className="btn-ghost mt-5">Send another message</button>
      </div>
    );
  }

  const field = ({ k, label, type = 'text', req = true }: { k: 'name' | 'email' | 'phone'; label: string; type?: string; req?: boolean }) => (
    <div>
      <label htmlFor={`c-${k}`} className="mb-1 block text-sm font-bold">{label}{req ? ' *' : <span className="font-normal text-ink-400"> (optional)</span>}</label>
      <input id={`c-${k}`} type={type} value={v[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `ce-${k}` : undefined}
        autoComplete={k === 'phone' ? 'tel' : k} className={`field ${errors[k] ? 'field-error' : ''}`} />
      {errors[k] && <p id={`ce-${k}`} role="alert" className="mt-1 text-sm text-coral-600">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-4 rounded-xl2 border border-navy-800/10 bg-white p-5 shadow-card sm:p-7">
      {field({ k: 'name', label: 'Your name' })}
      <div className="grid gap-4 sm:grid-cols-2">{field({ k: 'email', label: 'Email', type: 'email' })}{field({ k: 'phone', label: 'Phone / WhatsApp', type: 'tel', req: false })}</div>
      <div>
        <label htmlFor="c-message" className="mb-1 block text-sm font-bold">How can we help? *</label>
        <textarea id="c-message" rows={5} value={v.message} onChange={(e) => set('message', e.target.value)} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'ce-message' : undefined} className={`field py-3 ${errors.message ? 'field-error' : ''}`} />
        {errors.message && <p id="ce-message" role="alert" className="mt-1 text-sm text-coral-600">{errors.message}</p>}
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={v.website} onChange={(e) => set('website', e.target.value)} />
      {state === 'error' && <p role="alert" className="flex gap-2 rounded-xl bg-coral-500/10 p-3 text-sm text-coral-600"><AlertCircle size={16} className="mt-0.5 shrink-0" />{msg}</p>}
      <button type="submit" disabled={state === 'sending'} className="btn-cta w-full sm:w-auto">{state === 'sending' ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}
