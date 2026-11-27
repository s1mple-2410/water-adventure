import type { Metadata } from 'next';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function Page() {
  return (
    <div className="container-x max-w-2xl py-14">
      <h1 className="text-3xl font-extrabold">Privacy policy</h1>
      <p className="mt-4 text-ink-600">The business&rsquo;s official privacy policy is published at <a className="font-semibold text-aqua-700 underline" href={site.privacyUrl} target="_blank" rel="noopener noreferrer">{site.privacyUrl}</a>.</p>
      <p className="mt-4 text-ink-600">On this site, details you enter in booking and contact forms (name, email, phone, notes) are used only to respond to your request.</p>
      <p className="mt-6 text-sm text-ink-400"><em>Placeholder: replace with the business&rsquo;s approved policy text before launch.</em></p>
    </div>
  );
}
