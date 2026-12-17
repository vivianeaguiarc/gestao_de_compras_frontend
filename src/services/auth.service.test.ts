import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './api-client';
import {
  changePassword,
  getCurrentUser,
  login,
  logout,
  type SessionUser,
} from './auth.service';

const fetchMock = vi.fn<typeof fetch>();

const user: SessionUser = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Ana',
  email: 'ana@exemplo.com',
  role: 'USER',
  mustChangePassword: false,
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function lastRequest() {
  const [url, init] = fetchMock.mock.lastCall ?? [];
  return { url, method: init?.method, body: init?.body };
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.test');
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('auth.service', () => {
  it('login envia e-mail e senha e devolve o usuário', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user }));

    await expect(login('ana@exemplo.com', 'senha-secreta')).resolves.toEqual(
      user,
    );
    expect(lastRequest()).toEqual({
      url: 'http://api.test/auth/login',
      method: 'POST',
      body: JSON.stringify({
        email: 'ana@exemplo.com',
        password: 'senha-secreta',
      }),
    });
  });

  it('login repassa o erro de credenciais inválidas', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'E-mail ou senha inválidos.',
        },
      }),
    );

    await expect(login('ana@exemplo.com', 'errada')).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
      message: 'E-mail ou senha inválidos.',
    });
  });

  it('getCurrentUser devolve o usuário da sessão', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user }));

    await expect(getCurrentUser()).resolves.toEqual(user);
    expect(lastRequest()).toMatchObject({
      url: 'http://api.test/auth/me',
      method: 'GET',
    });
  });

  it('getCurrentUser devolve null quando não há sessão válida', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(401, {
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Sessão inválida ou expirada.',
        },
      }),
    );

    await expect(getCurrentUser()).resolves.toBeNull();
  });

  it('getCurrentUser repassa outros erros', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(getCurrentUser()).rejects.toBeInstanceOf(ApiError);
  });

  it('changePassword envia a senha atual e a nova', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await changePassword('senha-antiga', 'senha-nova-forte');

    expect(lastRequest()).toEqual({
      url: 'http://api.test/auth/change-password',
      method: 'POST',
      body: JSON.stringify({
        currentPassword: 'senha-antiga',
        newPassword: 'senha-nova-forte',
      }),
    });
  });

  it('logout chama a rota de logout', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await logout();

    expect(lastRequest()).toMatchObject({
      url: 'http://api.test/auth/logout',
      method: 'POST',
    });
  });
});
