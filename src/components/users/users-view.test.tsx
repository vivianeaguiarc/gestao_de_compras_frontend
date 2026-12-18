import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import type { Role } from '@/services/auth.service';
import {
  createUser,
  deactivateUser,
  listUsers,
  type User,
} from '@/services/users.service';

import { UsersView } from './users-view';

let role: Role = 'ADMIN';

vi.mock('@/components/auth/session-provider', () => ({
  useSession: () => ({
    user: {
      id: 'admin-id',
      name: 'Viviane',
      email: 'admin@gestao.test',
      role,
      mustChangePassword: false,
    },
  }),
}));

vi.mock('@/services/users.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/users.service')>()),
  listUsers: vi.fn(),
  createUser: vi.fn(),
  deactivateUser: vi.fn(),
}));

const listUsersMock = vi.mocked(listUsers);
const createUserMock = vi.mocked(createUser);
const deactivateUserMock = vi.mocked(deactivateUser);

function makeUser(overrides: Partial<User>): User {
  return {
    id: crypto.randomUUID(),
    name: 'Bia',
    email: 'bia@exemplo.com',
    role: 'USER',
    isActive: true,
    mustChangePassword: false,
    createdAt: '2026-12-17T15:00:00.000Z',
    ...overrides,
  };
}

const admin = makeUser({
  name: 'Viviane',
  email: 'admin@gestao.test',
  role: 'ADMIN',
});

afterEach(() => {
  vi.clearAllMocks();
  role = 'ADMIN';
});

describe('UsersView', () => {
  it('avisa quem não é Admin e não chama a API', () => {
    role = 'USER';
    render(<UsersView />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Você não tem permissão para acessar esta página.',
    );
    expect(listUsersMock).not.toHaveBeenCalled();
  });

  it('lista os usuários com papel, situação e data de cadastro', async () => {
    listUsersMock.mockResolvedValue([
      admin,
      makeUser({ name: 'Bia', email: 'bia@exemplo.com' }),
      makeUser({
        name: 'Caio',
        email: 'caio@exemplo.com',
        mustChangePassword: true,
      }),
      makeUser({ name: 'Duda', email: 'duda@exemplo.com', isActive: false }),
    ]);
    render(<UsersView />);

    const table = await screen.findByRole('table');
    const rowOf = (name: string) =>
      within(table).getByRole('row', { name: new RegExp(name) });

    expect(rowOf('Viviane')).toHaveTextContent('Admin');
    expect(rowOf('Bia')).toHaveTextContent('Ativo');
    expect(rowOf('Bia')).toHaveTextContent('17/12/2026');
    expect(rowOf('Caio')).toHaveTextContent('Aguardando troca de senha');
    expect(rowOf('Duda')).toHaveTextContent('Inativo');
  });

  it('conta só os usuários comuns ativos nas vagas', async () => {
    listUsersMock.mockResolvedValue([
      admin,
      makeUser({ name: 'Bia' }),
      makeUser({ name: 'Caio', mustChangePassword: true }),
      makeUser({ name: 'Duda', isActive: false }),
    ]);
    render(<UsersView />);

    expect(
      await screen.findByText('vagas de usuário comum em uso'),
    ).toBeInTheDocument();
    expect(screen.getByText('2 de 4')).toBeInTheDocument();
  });

  it('avisa quando ainda não há usuários comuns', async () => {
    listUsersMock.mockResolvedValue([admin]);
    render(<UsersView />);

    expect(
      await screen.findByText('Nenhum usuário comum cadastrado ainda.'),
    ).toBeInTheDocument();
    expect(screen.getByText('0 de 4')).toBeInTheDocument();
  });

  it('mostra o carregamento e, se a API falhar, permite tentar de novo', async () => {
    listUsersMock
      .mockRejectedValueOnce(
        new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar.'),
      )
      .mockResolvedValueOnce([admin]);
    render(<UsersView />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Carregando usuários...',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(listUsersMock).toHaveBeenCalledTimes(2);
  });
});

describe('UsersView: cadastro', () => {
  it('desativa o cadastro quando as vagas acabaram', async () => {
    listUsersMock.mockResolvedValue([
      admin,
      ...['Bia', 'Caio', 'Duda', 'Edu'].map((name) => makeUser({ name })),
    ]);
    render(<UsersView />);

    expect(
      await screen.findByRole('button', { name: 'Novo usuário' }),
    ).toBeDisabled();
    expect(
      screen.getByText(
        'Limite atingido. Desative alguém para liberar uma vaga.',
      ),
    ).toBeInTheDocument();
  });

  it('coloca o usuário cadastrado na tabela e confirma', async () => {
    listUsersMock.mockResolvedValue([admin]);
    createUserMock.mockResolvedValue(
      makeUser({ name: 'Bia', mustChangePassword: true }),
    );
    render(<UsersView />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Novo usuário' }),
    );
    const dialog = screen.getByRole('dialog');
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

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cadastro de Bia concluído.',
    );
    expect(
      within(screen.getByRole('table')).getByRole('row', { name: /Bia/ }),
    ).toHaveTextContent('Aguardando troca de senha');
    expect(screen.getByText('1 de 4')).toBeInTheDocument();
    // A lista não é buscada de novo: o usuário veio da resposta do cadastro.
    expect(listUsersMock).toHaveBeenCalledOnce();
  });
});

describe('UsersView: ações', () => {
  it('não oferece ações para o Admin principal', async () => {
    listUsersMock.mockResolvedValue([admin, makeUser({ name: 'Bia' })]);
    render(<UsersView />);

    const table = await screen.findByRole('table');

    expect(
      within(table).getByRole('button', { name: 'Ações para Bia' }),
    ).toBeInTheDocument();
    expect(
      within(table).queryByRole('button', { name: 'Ações para Viviane' }),
    ).not.toBeInTheDocument();
  });

  it('atualiza a linha e o contador depois de desativar', async () => {
    const bia = makeUser({ name: 'Bia' });
    listUsersMock.mockResolvedValue([admin, bia]);
    deactivateUserMock.mockResolvedValue({ ...bia, isActive: false });
    render(<UsersView />);

    const table = await screen.findByRole('table');
    expect(screen.getByText('1 de 4')).toBeInTheDocument();

    fireEvent.keyDown(
      within(table).getByRole('button', { name: 'Ações para Bia' }),
      { key: 'Enter' },
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'Desativar' }));
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Desativar',
      }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Acesso de Bia desativado.',
    );
    expect(within(table).getByRole('row', { name: /Bia/ })).toHaveTextContent(
      'Inativo',
    );
    expect(screen.getByText('0 de 4')).toBeInTheDocument();
  });
});
