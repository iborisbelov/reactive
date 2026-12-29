import { Figtree, JetBrains_Mono } from 'next/font/google';
import { SITE, NAME, DESCRIPTION } from '@/lib/web/seo.mjs';
import './globals.css';

const sans = Figtree({ subsets: ['latin'], variable: '--font-sans' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Reactive — open-source React to React Native converter', template: '%s · Reactive' },
  description: DESCRIPTION,
  applicationName: NAME,
  keywords: ['React to React Native', 'convert React to React Native', 'React Native converter', 'Expo', 'web to mobile app', 'Lovable to React Native', 'Vite to React Native', 'open source'],
  authors: [{ name: '612 Agency Inc.' }],
  creator: '612 Agency Inc.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: NAME, url: SITE, title: 'Reactive — convert React apps to React Native', description: DESCRIPTION, locale: 'en_US' },
  twitter: { card: 'summary_large_image', title: 'Reactive — convert React apps to React Native', description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  formatDetection: { telephone: false, email: false },
};

export const viewport = { themeColor: '#0b1015', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
