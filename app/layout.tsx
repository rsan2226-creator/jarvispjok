import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'JARVIS PJOK — SD Negeri Kalimantong',
  description:
    'Asisten pribadi cerdas untuk guru PJOK SD Negeri Kalimantong, Kab. Sumbawa Barat dalam menyusun perangkat ajar Kurikulum Merdeka, asesmen, administrasi, dan ide permainan aman.',
  openGraph: {
    title: 'JARVIS PJOK — SD Negeri Kalimantong',
    description:
      'Asisten pribadi cerdas untuk guru PJOK SD Negeri Kalimantong, Kab. Sumbawa Barat dalam menyusun perangkat ajar Kurikulum Merdeka, asesmen, administrasi, dan ide permainan aman.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'JARVIS PJOK — SD Negeri Kalimantong',
    description:
      'Asisten pribadi cerdas untuk guru PJOK SD Negeri Kalimantong, Kab. Sumbawa Barat dalam menyusun perangkat ajar Kurikulum Merdeka, asesmen, administrasi, dan ide permainan aman.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="font-sans bg-slate-50 text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-950"
      >
        {children}
      </body>
    </html>
  );
}
