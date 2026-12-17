import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { logout } from '@/services/auth.service';

import { LogoutButton } from './logout-button';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

vi.mock('@/services/auth.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/auth.service')>()),
  logout: vi.fn(),
}));

const logoutMock = vi.mocked(logout);

afterEach(() => {
  vi.clearAllMocks();
});

describe('LogoutButton', () => {
  it('encerra a sessão e volta para o login', async () => {
    logoutMock.mockResolvedValue();
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
    expect(logoutMock).toHaveBeenCalledOnce();
  });

  it('avisa e continua na tela quando não consegue sair', async () => {
    logoutMock.mockRejectedValue(
      new ApiError(0, 'NETWORK_ERROR', 'Sem conexão.'),
    );
    render(<LogoutButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível sair. Tente novamente.',
    );
    expect(screen.getByRole('button', { name: 'Sair' })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });
});
