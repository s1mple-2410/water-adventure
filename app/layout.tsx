import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/inter';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { CartProvider } from '@/components/CartProvider';
import CartDrawer from '@/components/CartDrawer';
import QuickActionsBar from '@/components/QuickActionsBar';
import QnaWidget from '@/components/QnaWidget';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Water Adventure Dubai | Jet Ski, Flyboard & Water Sports at JBR', template: '%s | Water Adventure Dubai' },
  description: 'Book jet ski, flyboard, jet boat, parasailing, kayaking and more at JBR Beach, Dubai. Clear prices, simple booking.',
  alternates: { canonical: '/' },
  openGraph: { siteName: site.name, type: 'website', locale: 'en_AE' },
};
export const viewport: Viewport = { themeColor: '#22A5B3', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="en">
      <body>
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${gaId}');`}
            </Script>
          </>
        )}
        <CartProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">Skip to content</a>
          <Header />
          <main id="main">{children}</main>
          <div className="pb-16 md:pb-0">
            <Footer />
          </div>
          <CartDrawer />
          <QnaWidget />
          <QuickActionsBar />
        </CartProvider>
      </body>
    </html>
  );
}
