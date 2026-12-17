import Link from 'next/link';

import { UserMenu } from '@/components/auth/user-menu';

import { MainNav } from './main-nav';
import { MobileNav } from './mobile-nav';

type AppShellProps = {
  children: React.ReactNode;
};

// Estrutura comum das telas: cabeçalho, navegação lateral (a partir de md) e conteúdo.
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background px-4">
        <MobileNav />
        <Link href="/" className="font-heading text-base font-semibold">
          Gestão de Compras
        </Link>
        <UserMenu />
      </header>

      <div className="flex flex-1">
        <aside className="hidden w-60 shrink-0 border-r p-4 md:block">
          <MainNav />
        </aside>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
