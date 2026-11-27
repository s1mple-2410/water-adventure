import type { Metadata } from 'next';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms & Conditions' };

export default function Page() {
  return (
    <div className="container-x max-w-2xl py-14">
      <h1 className="text-3xl font-extrabold">Terms &amp; conditions</h1>
      <p className="mt-4 text-ink-600">The official terms are published at <a className="font-semibold text-aqua-700 underline" href={site.termsUrl} target="_blank" rel="noopener noreferrer">{site.termsUrl}</a>. Activity-specific requirements and cancellation conditions are shown on each activity page.</p>
      <p className="mt-6 text-sm text-ink-400"><em>Placeholder: replace with the business&rsquo;s approved terms before launch.</em></p>
    </div>
  );
}
