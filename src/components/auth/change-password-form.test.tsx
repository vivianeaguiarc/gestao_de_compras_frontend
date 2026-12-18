import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { changePassword } from '@/services/auth.service';

import { ChangePasswordForm } from './change-password-form';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
}));

vi.mock('@/services/auth.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/auth.service')>()),
  changePassword: vi.fn(),
}));

const changePasswordMock = vi.mocked(changePassword);

function fillAndSubmit(current: string, next: string, confirm: string) {
  fireEvent.change(screen.getByLabelText('Senha atual'), {
    target: { value: current },
  });
  fireEvent.change(screen.getByLabelText('Nova senha'), {
    target: { value: next },
  });
  fireEvent.change(screen.getByLabelText('Repita a nova senha'), {
    target: { value: confirm },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe('ChangePasswordForm', () => {
  it('não expõe a senha no endereço se o navegador enviar o formulário sozinho', () => {
    render(<ChangePasswordForm />);

    const input = screen.getByLabelText<HTMLInputElement>('Senha atual');

    expect(input.form?.method).toBe('post');
  });

  it('troca a senha e vai para a página inicial', async () => {
    changePasswordMock.mockResolvedValue();
    render(<ChangePasswordForm />);

    fillAndSubmit(
      'senha-inicial',
      'uma frase bem longa',
      'uma frase bem longa',
    );

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
    expect(changePasswordMock).toHaveBeenCalledWith(
      'senha-inicial',
      'uma frase bem longa',
    );
  });

  it('não chama a API quando a confirmação é diferente', () => {
    render(<ChangePasswordForm />);

    fillAndSubmit('senha-inicial', 'uma frase bem longa', 'outra frase longa');

    expect(
      screen.getByLabelText('Repita a nova senha'),
    ).toHaveAccessibleDescription('As senhas não conferem.');
    expect(changePasswordMock).not.toHaveBeenCalled();
  });

  it('mostra no campo certo que a senha atual está errada', async () => {
    changePasswordMock.mockRejectedValue(
      new ApiError(
        400,
        'INVALID_CURRENT_PASSWORD',
        'A senha atual está incorreta.',
      ),
    );
    render(<ChangePasswordForm />);

    fillAndSubmit('errada', 'uma frase bem longa', 'uma frase bem longa');

    await vi.waitFor(() =>
      expect(screen.getByLabelText('Senha atual')).toHaveAccessibleDescription(
        'A senha atual está incorreta.',
      ),
    );
    expect(screen.getByLabelText('Senha atual')).toBeInvalid();
    expect(
      screen.getByRole('button', { name: 'Salvar nova senha' }),
    ).toBeEnabled();
  });

  it('mostra os erros de validação da API embaixo de cada campo', async () => {
    changePasswordMock.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', [
        {
          field: 'newPassword',
          message: 'A nova senha deve ser diferente da atual.',
        },
      ]),
    );
    render(<ChangePasswordForm />);

    fillAndSubmit(
      'mesma frase longa',
      'mesma frase longa',
      'mesma frase longa',
    );

    await vi.waitFor(() =>
      expect(screen.getByLabelText('Nova senha')).toHaveAccessibleDescription(
        /A nova senha deve ser diferente da atual\./,
      ),
    );
  });

  it('volta ao login quando não há sessão', async () => {
    changePasswordMock.mockRejectedValue(
      new ApiError(401, 'UNAUTHENTICATED', 'Sessão inválida ou expirada.'),
    );
    render(<ChangePasswordForm />);

    fillAndSubmit(
      'senha-inicial',
      'uma frase bem longa',
      'uma frase bem longa',
    );

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/login'));
  });

  it('mostra uma mensagem geral para erros que não são de um campo', async () => {
    changePasswordMock.mockRejectedValue(
      new ApiError(429, 'TOO_MANY_REQUESTS', 'Muitas tentativas. Aguarde.'),
    );
    render(<ChangePasswordForm />);

    fillAndSubmit(
      'senha-inicial',
      'uma frase bem longa',
      'uma frase bem longa',
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Muitas tentativas. Aguarde.',
    );
  });
});
