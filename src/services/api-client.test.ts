import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiRequest } from './api-client';

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_API_URL', 'http://api.test/');
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('apiRequest', () => {
  it('envia JSON com o cookie de sessão e devolve o corpo da resposta', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { ok: true }));

    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email: 'ana@exemplo.com' },
    });

    expect(data).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ana@exemplo.com' }),
    });
  });

  it('faz GET sem corpo por padrão', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, {}));

    await apiRequest('/auth/me');

    expect(fetchMock).toHaveBeenCalledWith('http://api.test/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: undefined,
      body: undefined,
    });
  });

  it('devolve undefined em respostas 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(
      apiRequest('/auth/logout', { method: 'POST' }),
    ).resolves.toBeUndefined();
  });

  it('transforma a resposta de erro da API em ApiError', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(400, {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos.',
          details: [{ field: 'email', message: 'E-mail inválido.' }],
        },
      }),
    );

    const error = await apiRequest('/auth/login').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos.',
      details: [{ field: 'email', message: 'E-mail inválido.' }],
    });
  });

  it('usa uma mensagem genérica quando o erro não vem no formato da API', async () => {
    fetchMock.mockResolvedValue(
      new Response('<html>Bad Gateway</html>', { status: 502 }),
    );

    await expect(apiRequest('/auth/me')).rejects.toMatchObject({
      status: 502,
      code: 'UNEXPECTED_ERROR',
    });
  });

  it('informa falha de conexão quando a API não responde', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiRequest('/auth/me')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });
  });

  it('avisa quando NEXT_PUBLIC_API_URL não está definida', async () => {
    vi.stubEnv('NEXT_PUBLIC_API_URL', '');

    await expect(apiRequest('/auth/me')).rejects.toThrow(
      'NEXT_PUBLIC_API_URL não está definida',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
