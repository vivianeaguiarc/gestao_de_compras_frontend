import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { login, type SessionUser } from '@/services/auth.service';

import { LoginForm } from './login-form';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

// Só o login é simulado; o resto do módulo continua real.
vi.mock('@/services/auth.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/auth.service')>()),
  login: vi.fn(),
}));

const loginMock = vi.mocked(login);

const user: SessionUser = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Ana',
  email: 'ana@exemplo.com',
  role: 'USER',
  mustChangePassword: false,
};

function fillAndSubmit(email: string, password: string) {
  fireEvent.change(screen.getByLabelText('E-mail'), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Senha'), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('LoginForm', () => {
  it('não expõe a senha no endereço se o navegador enviar o formulário sozinho', () => {
    render(<LoginForm />);

    const input = screen.getByLabelText<HTMLInputElement>('Senha');

    expect(input.form?.method).toBe('post');
  });

  it('entra e vai para a página inicial', async () => {
    loginMock.mockResolvedValue(user);
    render(<LoginForm />);

    fillAndSubmit('ana@exemplo.com', 'senha-secreta');

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(loginMock).toHaveBeenCalledWith('ana@exemplo.com', 'senha-secreta');
  });

  it('leva para a troca de senha quando ela é obrigatória', async () => {
    loginMock.mockResolvedValue({ ...user, mustChangePassword: true });
    render(<LoginForm />);

    fillAndSubmit('ana@exemplo.com', 'senha-inicial');

    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith('/trocar-senha'),
    );
  });

  it('mostra a mensagem de erro da API e permite tentar de novo', async () => {
    loginMock.mockRejectedValue(
      new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos.'),
    );
    render(<LoginForm />);

    fillAndSubmit('ana@exemplo.com', 'errada');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'E-mail ou senha inválidos.',
    );
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('desativa o botão enquanto envia', async () => {
    loginMock.mockReturnValue(new Promise(() => {}));
    render(<LoginForm />);

    fillAndSubmit('ana@exemplo.com', 'senha-secreta');

    expect(
      await screen.findByRole('button', { name: 'Entrando...' }),
    ).toBeDisabled();
  });
});
