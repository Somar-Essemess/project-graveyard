import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const publicUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : 'http://localhost:3000';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl),
  title: 'Project Graveyard — Rest in Code',
  description: 'A public cemetery for abandoned GitHub side projects.',
  openGraph: {
    title: 'Project Graveyard — Rest in Code',
    description: 'A public cemetery for abandoned GitHub side projects.',
    images: [{ url: '/og.png', width: 1672, height: 941, alt: 'Project Graveyard — Rest in Code' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Project Graveyard — Rest in Code',
    description: 'A public cemetery for abandoned GitHub side projects.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
