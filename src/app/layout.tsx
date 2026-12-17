import type { Metadata } from 'next';
import { Geist } from 'next/font/google';

import { cn } from '@/lib/utils';

import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Gestão de Compras',
  description: 'Registro de compras de supermercado, gastos e preços.',
};

// Layout raiz: só o que vale para todas as telas, inclusive o login.
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={cn('font-sans', geist.variable)}>
      <body>{children}</body>
    </html>
  );
}
