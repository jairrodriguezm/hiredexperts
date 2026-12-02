import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Account & Activity',
  description: 'User account management and activity log',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={dmSans.className}>
      <body className="min-h-dvh bg-page text-stone-900">
        <div className="flex min-h-dvh justify-center bg-page">
          <main className="flex min-h-dvh w-full max-w-[430px] flex-col gap-4.5 bg-surface px-4.5 pt-6 pb-9 min-[460px]:border-x min-[460px]:border-border-card">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
