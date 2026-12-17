import type { Metadata } from 'next';
import { Geist } from 'next/font/google';

import { AppShell } from '@/components/layout/app-shell';
import { cn } from '@/lib/utils';

import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Gestão de Compras',
  description: 'Registro de compras de supermercado, gastos e preços.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={cn('font-sans', geist.variable)}>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
