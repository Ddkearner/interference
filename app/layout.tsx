import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Interference by Deepak',
  description:
    'A clean optical UI motion library featuring real WebGL2 wave gradient transitions and Snell’s Law Liquid Glass refraction lenses.',
  icons: {
    icon: '/logo.svg',
    shortcut: '/logo.svg',
    apple: '/logo.svg',
  },
  openGraph: {
    title: 'Interference by Deepak',
    description:
      'Real WebGL2 wave gradient transitions and Liquid Glass refraction lenses.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Interference by Deepak',
    description:
      'Real WebGL2 wave gradient transitions and Liquid Glass refraction lenses.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        className="font-sans antialiased bg-[#09090c] text-[#f5f5f7] selection:bg-[#f08a6c]/30 selection:text-white"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
