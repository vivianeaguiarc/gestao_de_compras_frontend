import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cancelPurchase,
  createPurchase,
  deletePurchase,
  getPurchase,
  listPurchases,
  reactivatePurchase,
  toUpdateInput,
  updatePurchase,
  type PurchaseDetail,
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

const detail: PurchaseDetail = {
  ...purchase,
  totalAmount: '20.00',
  itemCount: 2,
  discountAmount: '1.00',
  additionAmount: '0.00',
  notes: 'Feira do mês',
  items: [
    {
      id: 'item-1',
      position: 1,
      product: { id: 'product-id', name: 'Arroz' },
      originalDescription: null,
      quantity: '1.000',
      unitOfMeasure: 'PCT',
      unitPrice: '15.00',
      totalPrice: '15.00',
    },
    {
      id: 'item-2',
      position: 2,
      product: null,
      originalDescription: 'PAO FRANCES',
      quantity: '0.500',
      unitOfMeasure: 'KG',
      unitPrice: '12.00',
      totalPrice: '6.00',
    },
  ],
  payments: [{ id: 'payment-1', method: 'PIX', amount: '20.00' }],
  warnings: [],
};

describe('getPurchase, updatePurchase e deletePurchase', () => {
  it('busca a compra completa', async () => {
    respond({ purchase: detail });

    await expect(getPurchase(purchase.id)).resolves.toEqual(detail);
    expect(lastRequest().url).toBe(`http://api.test/purchases/${purchase.id}`);
  });

  it('edita com PUT', async () => {
    respond({ purchase: detail });
    const input = toUpdateInput(detail, {
      purchaseDate: '2026-12-18',
      supermarketId: 'supermarket-id',
      totalAmount: '20.00',
    });

    await expect(updatePurchase(purchase.id, input)).resolves.toEqual(detail);
    expect(lastRequest()).toEqual({
      url: `http://api.test/purchases/${purchase.id}`,
      method: 'PUT',
      body: JSON.stringify(input),
    });
  });

  it('exclui com DELETE', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(deletePurchase(purchase.id)).resolves.toBeUndefined();
    expect(lastRequest()).toEqual({
      url: `http://api.test/purchases/${purchase.id}`,
      method: 'DELETE',
      body: undefined,
    });
  });
});

describe('toUpdateInput', () => {
  it('troca só data, supermercado e total, e devolve itens e pagamentos como estavam', () => {
    expect(
      toUpdateInput(detail, {
        purchaseDate: '2026-12-17',
        supermarketId: 'outro-id',
        totalAmount: '21.00',
      }),
    ).toEqual({
      purchaseDate: '2026-12-17',
      supermarketId: 'outro-id',
      totalAmount: '21.00',
      discountAmount: '1.00',
      additionAmount: '0.00',
      notes: 'Feira do mês',
      items: [
        {
          productId: 'product-id',
          originalDescription: null,
          quantity: '1.000',
          unitOfMeasure: 'PCT',
          unitPrice: '15.00',
          totalPrice: '15.00',
        },
        {
          productId: null,
          originalDescription: 'PAO FRANCES',
          quantity: '0.500',
          unitOfMeasure: 'KG',
          unitPrice: '12.00',
          totalPrice: '6.00',
        },
      ],
      payments: [{ method: 'PIX', amount: '20.00' }],
    });
  });
});
