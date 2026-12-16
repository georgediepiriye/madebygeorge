import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MadeByGeorge Studio. — AI Video Ads for Consumer Brands',
  description: 'UGC-style ads and commercial spec films for consumer brands, scripted, voiced, and edited end-to-end by George Diepiriye.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
