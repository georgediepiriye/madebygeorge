import type { Metadata } from 'next';
import './globals.css';

const title = 'MadeByGeorge Studio. — AI Video Ads for Consumer Brands';
const description = 'UGC-style ads and commercial spec films for consumer brands, scripted, voiced, and edited end-to-end by George Diepiriye.';

export const metadata: Metadata = {
  metadataBase: new URL('https://madebygeorgestudio.netlify.app'),
  title,
  description,
  openGraph: {
    title,
    description,
    url: 'https://madebygeorgestudio.netlify.app',
    siteName: 'MadeByGeorge Studio',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'MadeByGeorge Studio — High-retention AI video for consumer brands',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-image.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
