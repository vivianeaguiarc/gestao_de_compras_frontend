import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createUser,
  deactivateUser,
  listUsers,
  reactivateUser,
  resetUserPassword,
  type User,
} from './users.service';

const fetchMock = vi.fn<typeof fetch>();

const user: User = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Bia',
  email: 'bia@exemplo.com',
  role: 'USER',
  isActive: true,
  mustChangePassword: true,
  createdAt: '2026-12-17T18:00:00.000Z',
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

describe('users.service', () => {
  it('listUsers devolve a lista de usuários', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { users: [user] }));

    await expect(listUsers()).resolves.toEqual([user]);
    expect(lastRequest()).toMatchObject({
      url: 'http://api.test/users',
      method: 'GET',
    });
  });

  it('createUser envia nome, e-mail e senha inicial', async () => {
    fetchMock.mockResolvedValue(jsonResponse(201, { user }));

    await expect(
      createUser({
        name: 'Bia',
        email: 'bia@exemplo.com',
        password: 'senha-inicial-longa',
      }),
    ).resolves.toEqual(user);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/users',
      method: 'POST',
      body: JSON.stringify({
        name: 'Bia',
        email: 'bia@exemplo.com',
        password: 'senha-inicial-longa',
      }),
    });
  });

  it('createUser repassa o erro de limite de usuários', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, {
        error: {
          code: 'USER_LIMIT_REACHED',
          message: 'O limite de usuários ativos foi atingido.',
        },
      }),
    );

    await expect(
      createUser({ name: 'Bia', email: 'bia@exemplo.com', password: 'x' }),
    ).rejects.toMatchObject({ status: 409, code: 'USER_LIMIT_REACHED' });
  });

  it('deactivateUser chama a rota de desativação', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { user: { ...user, isActive: false } }),
    );

    await expect(deactivateUser(user.id)).resolves.toMatchObject({
      isActive: false,
    });
    expect(lastRequest()).toMatchObject({
      url: `http://api.test/users/${user.id}/deactivate`,
      method: 'POST',
    });
  });

  it('reactivateUser chama a rota de reativação', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user }));

    await reactivateUser(user.id);

    expect(lastRequest()).toMatchObject({
      url: `http://api.test/users/${user.id}/reactivate`,
      method: 'POST',
    });
  });

  it('resetUserPassword envia a nova senha inicial', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user }));

    await resetUserPassword(user.id, 'nova-senha-inicial');

    expect(lastRequest()).toEqual({
      url: `http://api.test/users/${user.id}/password`,
      method: 'POST',
      body: JSON.stringify({ password: 'nova-senha-inicial' }),
    });
  });

  it('codifica o id na URL', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { user }));

    await deactivateUser('a/b');

    expect(lastRequest().url).toBe('http://api.test/users/a%2Fb/deactivate');
  });
});
