import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ClientChatWidget from '@/components/ClientChatWidget';
import SessionTimeoutManager from '@/components/SessionTimeoutManager';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700', '800'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-mono',
  subsets: ['latin'],
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'StackUp: Technical Learning & Interview Preparation',
  description:
    'Structured notes and quizzes across Aptitude, Core CS Subjects, and DSA, plus an ATS resume checker and contextual learning assistant.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://stackup-zeta.vercel.app'),
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
  },
  openGraph: {
    title: 'StackUp: Technical Learning & Interview Preparation',
    description: 'Master Data Structures & Algorithms, Core Computer Science, and Campus Placements.',
    url: process.env.NEXT_PUBLIC_APP_URL || 'https://stackup-zeta.vercel.app',
    siteName: 'StackUp',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StackUp: Technical Learning & Interview Preparation',
    description: 'Master Data Structures & Algorithms, Core Computer Science, and Campus Placements.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-theme="lavender"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} h-full antialiased light`}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.jsdelivr.net" />
        <link rel="dns-prefetch" href="https://ce.judge0.com" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  document.documentElement.setAttribute('data-theme', 'lavender');
                  document.documentElement.classList.remove('dark');
                  document.documentElement.classList.add('light');
                  localStorage.setItem('stackup-theme', 'lavender');
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="font-sans min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)] selection:bg-[#1D4ED8] selection:text-[#F8F6F2] transition-colors duration-150">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <ClientChatWidget />
        <SessionTimeoutManager />
      </body>
    </html>
  );
}
