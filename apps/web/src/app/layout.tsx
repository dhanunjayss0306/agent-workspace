import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Do4YouProvider } from '@/lib/store';
import { AppHeader } from '@/components/AppHeader';
import { AppFooter } from '@/components/AppFooter';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Do4You — International Sports Tournament & Live Scoring',
  description: 'Live scoring, tournament creation, fixtures, scorecards, and standings for Cricket, Badminton, and Football.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] antialiased">
        <Do4YouProvider>
          <AppHeader />
          <div className="flex-1">{children}</div>
          <AppFooter />
        </Do4YouProvider>
      </body>
    </html>
  );
}
