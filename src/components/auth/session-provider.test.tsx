import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiRequest } from '@/services/api-client';
import { getCurrentUser, type SessionUser } from '@/services/auth.service';

import { SessionProvider, useSession } from './session-provider';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  // O mesmo objeto em toda renderização, como o roteador real.
  useRouter: () => router,
}));
const router = { replace };

vi.mock('@/services/auth.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/auth.service')>()),
  getCurrentUser: vi.fn(),
}));

const getCurrentUserMock = vi.mocked(getCurrentUser);

const user: SessionUser = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Ana',
  email: 'ana@exemplo.com',
  role: 'USER',
  mustChangePassword: false,
};

function UserName() {
  const { user } = useSession();
  return <p>Olá, {user.name}</p>;
}

function renderProvider() {
  render(
    <SessionProvider>
      <UserName />
    </SessionProvider>,
  );
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('SessionProvider', () => {
  it('mostra o carregamento e depois o conteúdo, com o usuário da sessão', async () => {
    getCurrentUserMock.mockResolvedValue(user);
    renderProvider();

    expect(screen.getByRole('status')).toHaveTextContent(
      'Verificando sua sessão...',
    );
    expect(await screen.findByText('Olá, Ana')).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('leva ao login quando não há sessão', async () => {
    getCurrentUserMock.mockResolvedValue(null);
    renderProvider();

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText('Olá, Ana')).not.toBeInTheDocument();
  });

  it('leva à troca de senha quando ela é obrigatória', async () => {
    getCurrentUserMock.mockResolvedValue({ ...user, mustChangePassword: true });
    renderProvider();

    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/trocar-senha'),
    );
    expect(screen.queryByText('Olá, Ana')).not.toBeInTheDocument();
  });

  it('mostra o erro e tenta de novo quando a API não responde', async () => {
    getCurrentUserMock
      .mockRejectedValueOnce(
        new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar.'),
      )
      .mockResolvedValueOnce(user);
    renderProvider();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Olá, Ana')).toBeInTheDocument();
  });

  it('leva ao login quando a sessão expira durante o uso', async () => {
    getCurrentUserMock.mockResolvedValue(user);
    renderProvider();
    await screen.findByText('Olá, Ana');

    // Uma chamada qualquer à API recebe "sessão expirada".
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.test');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: { code: 'UNAUTHENTICATED', message: 'Sessão expirada.' },
          }),
          { status: 401 },
        ),
      ),
    );
    await apiRequest('/users').catch(() => {});

    expect(replace).toHaveBeenCalledWith('/login');
  });
});
