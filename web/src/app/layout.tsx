import type { Metadata, Viewport } from 'next';
import {
  Archivo,
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import { FAQ_ITEMS } from '@/data/faqData';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800', '900'],
  variable: '--font-archivo',
  display: 'swap',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['italic'],
  variable: '--font-instrument',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#fffaf0',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://pulses.life'),
  title: {
    default: 'Multilingual Voice AI Health Companion | Pulses.life',
    template: '%s | Pulses.life',
  },
  description:
    'Speak symptoms in 22+ Indian languages. Pulses.life delivers RAG-grounded triage, AIKosh hospital routing, and 108 Golden-Hour dispatch with zero app install.',
  alternates: {
    canonical: '/',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [{ url: '/logo.webp', type: 'image/webp' }],
  },
  openGraph: {
    type: 'website',
    siteName: 'Pulses.life',
    url: 'https://pulses.life/',
    title: 'Multilingual Voice AI Health Companion | Pulses.life',
    description:
      'Speak symptoms in 22+ Indian languages. RAG-grounded triage, AIKosh hospital routing, and 108 emergency dispatch.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Pulses.life — Voice-First Multilingual AI Health Infrastructure for India',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Multilingual Voice AI Health Companion | Pulses.life',
    description:
      'RAG-grounded triage and Golden-Hour emergency dispatch in 22+ Indian languages.',
    images: ['/og-image.png'],
  },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://pulses.life/#organization',
      name: 'Pulses.life',
      url: 'https://pulses.life/',
      logo: 'https://pulses.life/logo.webp',
      sameAs: ['https://github.com/meet0x/Pulses.life', 'https://github.com/Pulses-life'],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://pulses.life/#website',
      url: 'https://pulses.life/',
      name: 'Pulses.life',
      publisher: { '@id': 'https://pulses.life/#organization' },
      inLanguage: 'en-IN',
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://pulses.life/' },
      ],
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Pulses.life',
      url: 'https://pulses.life/',
      applicationCategory: 'HealthApplication',
      operatingSystem: 'Web, Android, iOS, WhatsApp',
      description:
        'Voice-first multilingual AI health companion and Golden-Hour emergency dispatch system for India supporting 22+ scheduled languages.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${archivo.variable} ${instrumentSerif.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(JSON_LD).replace(/</g, '\\u003c'),
          }}
        />
        {children}
      </body>
    </html>
  );
}
