'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useSession } from '@/components/auth/session-provider';
import { cn } from '@/lib/utils';

import { isNavItemActive, navItemsFor } from './nav-items';

type MainNavProps = {
  // Chamado ao clicar num link; o menu do celular usa para se fechar.
  onNavigate?: () => void;
};

export function MainNav({ onNavigate }: MainNavProps) {
  const pathname = usePathname();
  const { user } = useSession();

  return (
    <nav aria-label="Navegação principal">
      <ul className="flex flex-col gap-1">
        {navItemsFor(user.role).map(({ href, label, icon: Icon }) => {
          const isActive = isNavItemActive(href, pathname);

          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                // Informa aos leitores de tela qual é a página atual.
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                  isActive && 'bg-accent text-accent-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
