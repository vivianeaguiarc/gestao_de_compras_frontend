import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AppShell } from './app-shell';

// Fora do Next.js não existe roteador; simulamos a rota atual.
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

// O menu do usuário depende da sessão e tem os próprios testes.
vi.mock('@/components/auth/user-menu', () => ({
  UserMenu: () => null,
}));

describe('AppShell', () => {
  it('mostra o nome do sistema e o conteúdo da página', () => {
    render(<AppShell>conteúdo da página</AppShell>);

    expect(
      screen.getByRole('link', { name: 'Gestão de Compras' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('conteúdo da página');
  });

  it('marca o link da página atual na navegação', () => {
    render(<AppShell>conteúdo</AppShell>);

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });

    expect(within(nav).getByRole('link', { name: 'Início' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('abre o menu do celular e o fecha ao escolher um link', () => {
    render(<AppShell>conteúdo</AppShell>);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    const menu = screen.getByRole('dialog', { name: 'Menu' });
    fireEvent.click(within(menu).getByRole('link', { name: 'Início' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
