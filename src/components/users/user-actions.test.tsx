import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import {
  deactivateUser,
  reactivateUser,
  resetUserPassword,
  type User,
} from '@/services/users.service';

import { UserActions } from './user-actions';

vi.mock('@/services/users.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/users.service')>()),
  deactivateUser: vi.fn(),
  reactivateUser: vi.fn(),
  resetUserPassword: vi.fn(),
}));

const deactivateMock = vi.mocked(deactivateUser);
const reactivateMock = vi.mocked(reactivateUser);
const resetMock = vi.mocked(resetUserPassword);

const bia: User = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Bia',
  email: 'bia@exemplo.com',
  role: 'USER',
  isActive: true,
  mustChangePassword: false,
  createdAt: '2026-12-17T15:00:00.000Z',
};

// Abre o menu pelo teclado e escolhe a ação.
function choose(action: string, name = 'Bia') {
  fireEvent.keyDown(
    screen.getByRole('button', { name: `Ações para ${name}` }),
    { key: 'Enter' },
  );
  fireEvent.click(screen.getByRole('menuitem', { name: action }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('UserActions', () => {
  it('oferece redefinir senha e desativar para um usuário ativo', () => {
    render(<UserActions user={bia} onUpdated={vi.fn()} />);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Ações para Bia' }), {
      key: 'Enter',
    });

    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Redefinir senha', 'Desativar']);
  });

  it('oferece só reativar para um usuário inativo', () => {
    render(
      <UserActions user={{ ...bia, isActive: false }} onUpdated={vi.fn()} />,
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Ações para Bia' }), {
      key: 'Enter',
    });

    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Reativar']);
  });

  it('desativa só depois da confirmação', async () => {
    const updated = { ...bia, isActive: false };
    deactivateMock.mockResolvedValue(updated);
    const onUpdated = vi.fn();
    render(<UserActions user={bia} onUpdated={onUpdated} />);

    choose('Desativar');
    const dialog = screen.getByRole('alertdialog', { name: 'Desativar Bia?' });
    expect(deactivateMock).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Desativar' }));

    await vi.waitFor(() =>
      expect(onUpdated).toHaveBeenCalledWith(
        updated,
        'Acesso de Bia desativado. As sessões abertas foram encerradas.',
      ),
    );
    expect(deactivateMock).toHaveBeenCalledWith(bia.id);
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('não desativa quando a pessoa cancela', () => {
    render(<UserActions user={bia} onUpdated={vi.fn()} />);

    choose('Desativar');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(deactivateMock).not.toHaveBeenCalled();
  });

  it('mantém o painel aberto e mostra o erro quando falta vaga para reativar', async () => {
    reactivateMock.mockRejectedValue(
      new ApiError(
        409,
        'USER_LIMIT_REACHED',
        'O limite de 4 usuários comuns ativos foi atingido.',
      ),
    );
    const onUpdated = vi.fn();
    render(
      <UserActions user={{ ...bia, isActive: false }} onUpdated={onUpdated} />,
    );

    choose('Reativar');
    const dialog = screen.getByRole('alertdialog', { name: 'Reativar Bia?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reativar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'O limite de 4 usuários comuns ativos foi atingido.',
    );
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('redefine a senha e avisa quem abriu', async () => {
    const updated = { ...bia, mustChangePassword: true };
    resetMock.mockResolvedValue(updated);
    const onUpdated = vi.fn();
    render(<UserActions user={bia} onUpdated={onUpdated} />);

    choose('Redefinir senha');
    const dialog = screen.getByRole('dialog', {
      name: 'Redefinir senha de Bia',
    });
    fireEvent.change(within(dialog).getByLabelText('Nova senha inicial'), {
      target: { value: 'outra-senha-inicial' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Redefinir senha' }),
    );

    await vi.waitFor(() =>
      expect(onUpdated).toHaveBeenCalledWith(
        updated,
        expect.stringContaining('Senha de Bia redefinida'),
      ),
    );
    expect(resetMock).toHaveBeenCalledWith(bia.id, 'outra-senha-inicial');
  });
});
