// Business details taken from https://wateradventure.ae (verified Nov 2026).
// Anything marked TODO must be confirmed by the business before launch.
export const site = {
  name: 'Water Adventure Dubai',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
  phone: '+971 54 411 5599',
  phoneHref: 'tel:+971544115599',
  whatsappNumber: '971544115599', // same number as the phone listed on the original site
  email: 'info@wateradventure.ae',
  bookingEmail: 'booking@wateradventure.ae',
  established: 2014,
  social: {
    instagram: 'https://www.instagram.com/wateradventuredubai/',
    facebook: 'https://www.facebook.com/wateradventuredubaiae',
  },
  // Policies live on the original site until the business supplies final text.
  privacyUrl: 'https://wateradventure.ae/privacy-policy',
  termsUrl: 'https://wateradventure.ae/terms-conditions',
  // Flip to true only once a payment provider is wired in (see README).
  onlinePaymentEnabled: process.env.NEXT_PUBLIC_ONLINE_PAYMENT === 'true',
};

export function whatsappLink(text?: string) {
  const q = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${site.whatsappNumber}${q}`;
}
