import type { Metadata } from 'next';
import './globals.css';
import { ReactNode } from 'react';
import { twMerge } from 'tailwind-merge';

export const metadata: Metadata = {
  title: 'Local AI Control Hub',
  description:
    'Real-time multimodal assistant orchestrating Ollama & LM Studio to automate local tasks entirely offline.'
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={twMerge('min-h-screen bg-slate-950 text-slate-100 antialiased')}>
        {children}
      </body>
    </html>
  );
}
