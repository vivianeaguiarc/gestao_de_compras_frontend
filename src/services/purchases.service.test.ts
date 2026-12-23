import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cancelPurchase,
  createPurchase,
  listPurchases,
  reactivatePurchase,
  type PurchaseSummary,
} from './purchases.service';

const fetchMock = vi.fn<typeof fetch>();

const purchase: PurchaseSummary = {
  id: '6f1c2b3a-4d5e-4f60-8a7b-9c0d1e2f3a4b',
  purchaseDate: '2026-12-18',
  supermarket: { id: 'supermarket-id', name: 'Mercado Bom' },
  totalAmount: '14.38',
  status: 'ACTIVE',
  itemCount: 0,
  createdBy: { id: 'user-id', name: 'Viviane' },
  createdAt: '2026-12-18T18:00:00.000Z',
};

function respond(body: unknown, status = 200) {
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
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

describe('listPurchases', () => {
  it('envia o período e a página na URL', async () => {
    const page = { purchases: [purchase], page: 2, pageSize: 20, total: 21 };
    respond(page);

    await expect(
      listPurchases({ from: '2026-12-01', to: '2026-12-31', page: 2 }),
    ).resolves.toEqual(page);

    expect(lastRequest()).toEqual({
      url: 'http://api.test/purchases?from=2026-12-01&to=2026-12-31&page=2',
      method: 'GET',
      body: undefined,
    });
  });

  it('filtra pela situação quando ela é informada', async () => {
    respond({ purchases: [], page: 1, pageSize: 20, total: 0 });

    await listPurchases({
      from: '2026-12-21',
      to: '2026-12-27',
      status: 'ACTIVE',
    });

    expect(lastRequest().url).toBe(
      'http://api.test/purchases?from=2026-12-21&to=2026-12-27&page=1&status=ACTIVE',
    );
  });
});

describe('createPurchase', () => {
  it('envia só data, supermercado e total, e devolve a compra', async () => {
    respond({ purchase }, 201);
    const input = {
      purchaseDate: '2026-12-18',
      supermarketId: 'supermarket-id',
      totalAmount: '14.38',
    };

    await expect(createPurchase(input)).resolves.toEqual(purchase);
    expect(lastRequest()).toEqual({
      url: 'http://api.test/purchases',
      method: 'POST',
      body: JSON.stringify(input),
    });
  });
});

describe('cancelPurchase e reactivatePurchase', () => {
  it('cancela pela rota própria e devolve a compra', async () => {
    const canceled = { ...purchase, status: 'CANCELED' };
    respond({ purchase: canceled });

    await expect(cancelPurchase(purchase.id)).resolves.toEqual(canceled);
    expect(lastRequest()).toEqual({
      url: `http://api.test/purchases/${purchase.id}/cancel`,
      method: 'POST',
      body: undefined,
    });
  });

  it('reativa pela rota própria', async () => {
    respond({ purchase });

    await expect(reactivatePurchase(purchase.id)).resolves.toEqual(purchase);
    expect(lastRequest().url).toBe(
      `http://api.test/purchases/${purchase.id}/reactivate`,
    );
  });
});
