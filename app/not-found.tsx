import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-2 text-4xl font-extrabold">That page drifted away</h1>
      <p className="mt-3 text-ink-600">Let&rsquo;s get you back to the water.</p>
      <Link href="/activities" className="btn-cta mt-6">Browse activities</Link>
    </div>
  );
}
