import type { Metadata } from 'next';
import { IBM_Plex_Mono, Space_Grotesk } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const display = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
});

const mono = IBM_Plex_Mono({
  weight: ['400', '500'],
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'GERTS',
  description: 'Academic prototype for election result transparency and verification.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${mono.variable}`}>
        <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(216,163,33,0.18),_transparent_28%),linear-gradient(180deg,#f6f2e9_0%,#efe9dc_48%,#f8f7f1_100%)] text-slate-900">
          <header className="border-b border-black/10 bg-white/70 backdrop-blur">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-amber-700">
                  Ghana Election Real-Time Transparency System
                </p>
                <h1 className="font-display text-2xl font-semibold">GERTS</h1>
              </div>
              <nav className="flex gap-5 text-sm font-medium text-slate-700">
                <Link href="/">Public dashboard</Link>
                <Link href="/field">Field capture</Link>
                <Link href="/admin">Admin console</Link>
              </nav>
            </div>
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
