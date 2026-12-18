import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { createUser, type User } from '@/services/users.service';

import { CreateUserDialog } from './create-user-dialog';

vi.mock('@/services/users.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/users.service')>()),
  createUser: vi.fn(),
}));

const createUserMock = vi.mocked(createUser);

const created: User = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Bia',
  email: 'bia@exemplo.com',
  role: 'USER',
  isActive: true,
  mustChangePassword: true,
  createdAt: '2026-12-17T15:00:00.000Z',
};

function openDialog() {
  fireEvent.click(screen.getByRole('button', { name: 'Novo usuário' }));
  return screen.getByRole('dialog', { name: 'Novo usuário' });
}

function fillAndSubmit(dialog: HTMLElement) {
  fireEvent.change(within(dialog).getByLabelText('Nome'), {
    target: { value: 'Bia' },
  });
  fireEvent.change(within(dialog).getByLabelText('E-mail'), {
    target: { value: 'bia@exemplo.com' },
  });
  fireEvent.change(within(dialog).getByLabelText('Senha inicial'), {
    target: { value: 'senha-inicial-longa' },
  });
  fireEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('CreateUserDialog', () => {
  it('abre com o foco no primeiro campo', () => {
    render(<CreateUserDialog onCreated={vi.fn()} />);

    const dialog = openDialog();

    expect(within(dialog).getByLabelText('Nome')).toHaveFocus();
  });

  it('cadastra, fecha o painel e avisa quem abriu', async () => {
    createUserMock.mockResolvedValue(created);
    const onCreated = vi.fn();
    render(<CreateUserDialog onCreated={onCreated} />);

    fillAndSubmit(openDialog());

    await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith(created));
    expect(createUserMock).toHaveBeenCalledWith({
      name: 'Bia',
      email: 'bia@exemplo.com',
      password: 'senha-inicial-longa',
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mostra no campo de e-mail quando ele já está em uso', async () => {
    createUserMock.mockRejectedValue(
      new ApiError(
        409,
        'EMAIL_ALREADY_IN_USE',
        'Já existe um usuário com este e-mail.',
      ),
    );
    const onCreated = vi.fn();
    render(<CreateUserDialog onCreated={onCreated} />);

    const dialog = openDialog();
    fillAndSubmit(dialog);

    await vi.waitFor(() =>
      expect(
        within(dialog).getByLabelText('E-mail'),
      ).toHaveAccessibleDescription('Já existe um usuário com este e-mail.'),
    );
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('mostra a mensagem geral quando a API recusa pelo limite', async () => {
    createUserMock.mockRejectedValue(
      new ApiError(
        409,
        'USER_LIMIT_REACHED',
        'O limite de 4 usuários comuns ativos foi atingido.',
      ),
    );
    render(<CreateUserDialog onCreated={vi.fn()} />);

    const dialog = openDialog();
    fillAndSubmit(dialog);

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'O limite de 4 usuários comuns ativos foi atingido.',
    );
  });

  it('fica desativado quando o limite foi atingido', () => {
    render(<CreateUserDialog disabled onCreated={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Novo usuário' })).toBeDisabled();
  });
});
