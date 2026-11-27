import type { Metadata } from 'next';
import CheckoutClient from '@/components/CheckoutClient';

export const metadata: Metadata = {
  title: 'Checkout & Invoice',
  description: 'Review your Water Adventure Dubai bookings, enter billing details, and view or print your booking invoice.',
  alternates: { canonical: '/checkout' },
};

export default function CheckoutPage() {
  return (
    <>
      <section className="no-print bg-gradient-to-br from-aqua-500 to-navy-800 py-10 text-white sm:py-14">
        <div className="container-x">
          <p className="eyebrow !text-white/85">Checkout &amp; Billing</p>
          <h1 className="mt-2 text-3xl font-extrabold !text-white sm:text-5xl">Complete your booking</h1>
          <p className="mt-3 max-w-xl text-white/90">
            Review all selected activities, add your billing details, and generate your booking invoice.
          </p>
        </div>
      </section>
      <CheckoutClient />
    </>
  );
}
