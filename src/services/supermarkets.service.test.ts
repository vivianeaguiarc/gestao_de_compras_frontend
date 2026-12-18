import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createSupermarket,
  deactivateSupermarket,
  deleteSupermarket,
  listSupermarkets,
  reactivateSupermarket,
  updateSupermarket,
  type Supermarket,
} from './supermarkets.service';

const fetchMock = vi.fn<typeof fetch>();

const supermarket: Supermarket = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Mercado Bom',
  cnpj: '11222333000181',
  isActive: true,
  createdById: 'user-id',
  createdAt: '2026-12-18T18:00:00.000Z',
};

const input = {
  name: 'Mercado Bom',
  cnpj: '11.222.333/0001-81',
};

function respond(body: unknown) {
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify(body), {
      headers: { 'Content-Type': 'application/json' },
    }),
  );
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

describe('supermarkets.service', () => {
  it('listSupermarkets devolve a lista', async () => {
    respond({ supermarkets: [supermarket] });

    await expect(listSupermarkets()).resolves.toEqual([supermarket]);
    expect(lastRequest()).toMatchObject({
      url: 'http://api.test/supermarkets',
      method: 'GET',
    });
  });

  it('createSupermarket envia os dados do supermercado', async () => {
    respond({ supermarket });

    await expect(createSupermarket(input)).resolves.toEqual(supermarket);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/supermarkets',
      method: 'POST',
      body: JSON.stringify(input),
    });
  });

  it('updateSupermarket envia o supermercado completo, com o id codificado', async () => {
    respond({ supermarket });

    await expect(updateSupermarket('a/b', input)).resolves.toEqual(supermarket);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/supermarkets/a%2Fb',
      method: 'PUT',
      body: JSON.stringify(input),
    });
  });

  it('deleteSupermarket chama a rota de exclusão, que responde sem corpo', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(deleteSupermarket(supermarket.id)).resolves.toBeUndefined();
    expect(lastRequest()).toMatchObject({
      url: `http://api.test/supermarkets/${supermarket.id}`,
      method: 'DELETE',
    });
  });

  it.each([
    ['deactivate', deactivateSupermarket],
    ['reactivate', reactivateSupermarket],
  ])('chama a rota %s', async (action, run) => {
    respond({ supermarket });

    await expect(run(supermarket.id)).resolves.toEqual(supermarket);
    expect(lastRequest()).toMatchObject({
      url: `http://api.test/supermarkets/${supermarket.id}/${action}`,
      method: 'POST',
    });
  });
});
