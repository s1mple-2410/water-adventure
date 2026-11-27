import { ChevronDown } from 'lucide-react';

export type FaqItem = { q: string; a: React.ReactNode };

export default function Faq({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-navy-800/10 rounded-xl2 border border-navy-800/10 bg-white">
      {items.map((f) => (
        <details key={f.q} className="group px-5">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-3 font-display text-base font-bold text-navy-900 [&::-webkit-details-marker]:hidden">
            {f.q}<ChevronDown size={20} className="shrink-0 text-aqua-600 transition group-open:rotate-180" aria-hidden />
          </summary>
          <div className="pb-4 text-[15px] leading-relaxed text-ink-600">{f.a}</div>
        </details>
      ))}
    </div>
  );
}

export const tbc = <em className="text-ink-400">To be confirmed by Water Adventure Dubai.</em>;

export const generalFaqs: FaqItem[] = [
  { q: 'How do I book an activity?', a: 'Choose an activity, pick a package, date, preferred time and number of participants, then enter your contact details. Right now this sends a booking request and the team confirms your slot. You can also book by WhatsApp on +971 54 411 5599.' },
  { q: 'What payment methods are accepted?', a: <>Online payment is not enabled on this site yet. Extra charges at the centre (e.g. the jet ski tour guide fee) can be paid by card or cash. {tbc}</> },
  { q: 'Where are the activities located?', a: 'Both centres are on JBR Beach in Dubai. Centre 1 is opposite Starbucks, in front of Ain Dubai. Centre 2 is on the left side of Flying Cup and offers non-motorised sports such as kayaking, stand-up paddle board and pedal boat.' },
  { q: 'What should I bring?', a: 'Bring your original passport (tourists) or Emirates ID (residents) for jet ski, jet boat and boat tours. Towels and swimsuits are not included, so bring your own. Wear comfortable clothing. Arrive 15 minutes before your booking time.' },
  { q: 'Are activities suitable for beginners?', a: 'Yes. Every activity starts with a briefing from an instructor and a life jacket is provided. Guests must be able to swim for at least 15 minutes. Flyboard includes training with an instructor, and some activities are not suitable for pregnant women or people with serious medical conditions. See each activity for details.' },
  { q: 'What happens if the weather is unsuitable?', a: <>All activities are subject to weather conditions. For the Jet Boat, if the company cancels or postpones for weather or authority warnings a full refund applies. {tbc} (rescheduling rules for other activities).</> },
  { q: 'What is the cancellation policy?', a: 'Confirmed payments are non-refundable. Date or time amendments are accepted up to 48 hours before your activity (72 hours for group bookings), subject to availability, by emailing booking@wateradventure.ae or messaging WhatsApp with your reference. Late arrivals and no-shows are not refunded.' },
  { q: 'Can I book for a group?', a: 'Yes. The Jet Boat takes up to 22 people, and the Donut Ride, banana ride, kayaks and pedal boats suit groups. For large groups or special requests, message us on WhatsApp or use the contact form.' },
];
