import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createProduct,
  deactivateProduct,
  deleteProduct,
  listProducts,
  reactivateProduct,
  updateProduct,
  type Product,
} from './products.service';

const fetchMock = vi.fn<typeof fetch>();

const product: Product = {
  id: '0b6f3c1e-8a2d-4f6b-9c1a-2d3e4f5a6b7c',
  name: 'Arroz branco',
  brand: 'Marca X',
  presentation: 'Pacote 5 kg',
  unitOfMeasure: 'PCT',
  isActive: true,
  createdById: 'user-id',
  createdAt: '2026-12-18T18:00:00.000Z',
};

const input = {
  name: 'Arroz branco',
  brand: '',
  presentation: 'Pacote 5 kg',
  unitOfMeasure: 'PCT',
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

describe('products.service', () => {
  it('listProducts devolve o catálogo', async () => {
    respond({ products: [product] });

    await expect(listProducts()).resolves.toEqual([product]);
    expect(lastRequest()).toMatchObject({
      url: 'http://api.test/products',
      method: 'GET',
    });
  });

  it('createProduct envia os dados do produto', async () => {
    respond({ product });

    await expect(createProduct(input)).resolves.toEqual(product);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/products',
      method: 'POST',
      body: JSON.stringify(input),
    });
  });

  it('updateProduct envia o produto completo, com o id codificado', async () => {
    respond({ product });

    await expect(updateProduct('a/b', input)).resolves.toEqual(product);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/products/a%2Fb',
      method: 'PUT',
      body: JSON.stringify(input),
    });
  });

  it('deleteProduct chama a rota de exclusão, que responde sem corpo', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(deleteProduct(product.id)).resolves.toBeUndefined();
    expect(lastRequest()).toMatchObject({
      url: `http://api.test/products/${product.id}`,
      method: 'DELETE',
    });
  });

  it.each([
    ['deactivate', deactivateProduct],
    ['reactivate', reactivateProduct],
  ])('chama a rota %s', async (action, run) => {
    respond({ product });

    await expect(run(product.id)).resolves.toEqual(product);
    expect(lastRequest()).toMatchObject({
      url: `http://api.test/products/${product.id}/${action}`,
      method: 'POST',
    });
  });
});
