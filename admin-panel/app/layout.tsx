import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/montserrat';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'E-Commerce CRM & Admin Panel', template: '%s | CRM Admin' },
  description: 'Modular e-commerce CRM & Operations Admin Panel (pre-configured for Water Adventure Dubai).',
};

export const viewport: Viewport = { themeColor: '#111111', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#F7F7F7] font-sans text-[#1F1F1F] antialiased">{children}</body>
    </html>
  );
}
