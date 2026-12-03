import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MadeByGeorge. — AI Video Production',
  description: 'High-retention AI video, made end-to-end for modern attention spans.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
