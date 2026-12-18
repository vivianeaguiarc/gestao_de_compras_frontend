import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Role } from '@/services/auth.service';

import { AppShell } from './app-shell';

// Papel de quem está logado em cada teste.
let role: Role = 'USER';

vi.mock('@/components/auth/session-provider', () => ({
  useSession: () => ({
    user: {
      id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
      name: 'Ana',
      email: 'ana@exemplo.com',
      role,
      mustChangePassword: false,
    },
  }),
}));

afterEach(() => {
  role = 'USER';
});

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

  it.each([
    ['Produtos', '/produtos'],
    ['Supermercados', '/supermercados'],
  ])('mostra o item %s também para o usuário comum', (name, href) => {
    render(<AppShell>conteúdo</AppShell>);

    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
  });

  it('mostra o item Usuários só para o Admin', () => {
    role = 'ADMIN';
    const { unmount } = render(<AppShell>conteúdo</AppShell>);

    expect(screen.getByRole('link', { name: 'Usuários' })).toHaveAttribute(
      'href',
      '/usuarios',
    );
    unmount();

    role = 'USER';
    render(<AppShell>conteúdo</AppShell>);

    expect(
      screen.queryByRole('link', { name: 'Usuários' }),
    ).not.toBeInTheDocument();
  });

  it('abre o menu do celular e o fecha ao escolher um link', () => {
    render(<AppShell>conteúdo</AppShell>);

    fireEvent.click(screen.getByRole('button', { name: 'Abrir menu' }));

    const menu = screen.getByRole('dialog', { name: 'Menu' });
    fireEvent.click(within(menu).getByRole('link', { name: 'Início' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
