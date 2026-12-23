import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import type { Role } from '@/services/auth.service';
import {
  getPurchase,
  updatePurchase,
  type PurchaseDetail,
} from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { PurchaseEditForm } from './purchase-edit-form';

let role: Role = 'USER';

vi.mock('@/components/auth/session-provider', () => ({
  useSession: () => ({
    user: {
      id: 'user-id',
      name: 'Beatriz',
      email: 'beatriz@gestao.test',
      role,
      mustChangePassword: false,
    },
  }),
}));

vi.mock('@/services/purchases.service', async (importOriginal) => ({
  // toUpdateInput é a regra que queremos testar junto: fica a verdadeira.
  ...(await importOriginal<typeof import('@/services/purchases.service')>()),
  getPurchase: vi.fn(),
  updatePurchase: vi.fn(),
}));

vi.mock('@/services/supermarkets.service', () => ({
  listSupermarkets: vi.fn(),
}));

const getMock = vi.mocked(getPurchase);
const updateMock = vi.mocked(updatePurchase);
const listMock = vi.mocked(listSupermarkets);

function makeSupermarket(overrides: Partial<Supermarket> = {}): Supermarket {
  return {
    id: crypto.randomUUID(),
    name: 'Mercado Bom',
    cnpj: null,
    isActive: true,
    createdById: 'user-id',
    createdAt: '2026-12-18T15:00:00.000Z',
    ...overrides,
  };
}

const bom = makeSupermarket();
const sul = makeSupermarket({ name: 'Atacado Sul' });
const fechado = makeSupermarket({ name: 'Mercado Fechado', isActive: false });
const antigo = makeSupermarket({ name: 'Mercado Antigo', isActive: false });

function makeDetail(overrides: Partial<PurchaseDetail> = {}): PurchaseDetail {
  return {
    id: 'purchase-id',
    purchaseDate: '2026-12-20',
    supermarket: { id: bom.id, name: bom.name },
    totalAmount: '1234.50',
    status: 'ACTIVE',
    itemCount: 1,
    createdBy: { id: 'user-id', name: 'Beatriz' },
    createdAt: '2026-12-20T15:00:00.000Z',
    discountAmount: '0.00',
    additionAmount: '0.00',
    notes: null,
    items: [
      {
        id: 'item-1',
        position: 1,
        product: { id: 'product-id', name: 'Arroz' },
        originalDescription: null,
        quantity: '1.000',
        unitOfMeasure: 'PCT',
        unitPrice: '1234.50',
        totalPrice: '1234.50',
      },
    ],
    payments: [{ id: 'payment-1', method: 'PIX', amount: '1234.50' }],
    warnings: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-23T15:00:00Z'));
  listMock.mockResolvedValue([bom, sul, fechado, antigo]);
});

afterEach(() => {
  role = 'USER';
  vi.useRealTimers();
  vi.clearAllMocks();
});

const totalField = () => screen.getByLabelText('Total pago (R$)');

describe('PurchaseEditForm', () => {
  it('começa com os dados da compra, o total com vírgula', async () => {
    getMock.mockResolvedValue(makeDetail());
    render(<PurchaseEditForm id="purchase-id" />);

    expect(await screen.findByLabelText('Data da compra')).toHaveValue(
      '2026-12-20',
    );
    expect(screen.getByRole('combobox', { name: 'Supermercado' })).toHaveValue(
      bom.id,
    );
    expect(totalField()).toHaveValue('1234,50');
    expect(
      screen.getByText(
        'O item e os pagamentos desta compra continuam como estão.',
      ),
    ).toBeInTheDocument();
    expect(getMock).toHaveBeenCalledWith('purchase-id');
  });

  it('mantém na lista o supermercado desativado que a compra já tinha', async () => {
    getMock.mockResolvedValue(
      makeDetail({ supermarket: { id: antigo.id, name: antigo.name } }),
    );
    render(<PurchaseEditForm id="purchase-id" />);
    await screen.findByLabelText('Data da compra');

    expect(
      screen.getByRole('option', { name: 'Mercado Antigo (desativado)' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: /Mercado Fechado/ }),
    ).not.toBeInTheDocument();
  });

  it('salva só o que mudou e reenvia itens e pagamentos como estavam', async () => {
    getMock.mockResolvedValue(makeDetail());
    updateMock.mockResolvedValue(
      makeDetail({
        supermarket: { id: sul.id, name: sul.name },
        totalAmount: '1200.00',
        warnings: [
          {
            code: 'ITEMS_TOTAL_MISMATCH',
            message: 'A soma dos itens não bate com o total.',
          },
        ],
      }),
    );
    render(<PurchaseEditForm id="purchase-id" />);
    await screen.findByLabelText('Data da compra');

    fireEvent.change(screen.getByRole('combobox', { name: 'Supermercado' }), {
      target: { value: sul.id },
    });
    fireEvent.change(totalField(), { target: { value: '1.200' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByText(/Alterações salvas/)).toHaveTextContent(
      'Alterações salvas: Atacado Sul, R$ 1.200,00 em 20/12/2026.',
    );
    expect(
      screen.getByText('Atenção: A soma dos itens não bate com o total.'),
    ).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith(
      'purchase-id',
      expect.objectContaining({
        supermarketId: sul.id,
        totalAmount: '1200.00',
        items: [expect.objectContaining({ productId: 'product-id' })],
        payments: [{ method: 'PIX', amount: '1234.50' }],
      }),
    );
    expect(totalField()).toHaveValue('1200,00');
  });

  it('mostra embaixo do campo o erro apontado pela API', async () => {
    getMock.mockResolvedValue(makeDetail());
    updateMock.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', [
        { field: 'supermarketId', message: 'Supermercado não encontrado.' },
      ]),
    );
    render(<PurchaseEditForm id="purchase-id" />);
    await screen.findByLabelText('Data da compra');

    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(
      await screen.findByText('Supermercado não encontrado.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Supermercado' }),
    ).toHaveAttribute('aria-invalid', 'true');
  });

  it('não edita compra cancelada e explica como reativar', async () => {
    getMock.mockResolvedValue(makeDetail({ status: 'CANCELED' }));
    render(<PurchaseEditForm id="purchase-id" />);

    expect(
      await screen.findByText(/Esta compra está cancelada/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Salvar alterações' }),
    ).not.toBeInTheDocument();
  });

  it('não mostra o formulário a quem não registrou a compra', async () => {
    getMock.mockResolvedValue(
      makeDetail({ createdBy: { id: 'outra-id', name: 'Carlos' } }),
    );
    render(<PurchaseEditForm id="purchase-id" />);

    expect(
      await screen.findByText(
        'Só quem registrou a compra, ou o Admin, pode editá-la.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Data da compra')).not.toBeInTheDocument();
  });

  it('o Admin edita a compra de outra pessoa', async () => {
    role = 'ADMIN';
    getMock.mockResolvedValue(
      makeDetail({ createdBy: { id: 'outra-id', name: 'Carlos' } }),
    );
    render(<PurchaseEditForm id="purchase-id" />);

    expect(
      await screen.findByRole('button', { name: 'Salvar alterações' }),
    ).toBeInTheDocument();
  });

  it('mostra o erro de carregamento e tenta de novo', async () => {
    getMock.mockRejectedValueOnce(
      new ApiError(404, 'PURCHASE_NOT_FOUND', 'Compra não encontrada.'),
    );
    render(<PurchaseEditForm id="purchase-id" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Compra não encontrada.',
    );

    getMock.mockResolvedValue(makeDetail());
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByLabelText('Data da compra')).toBeInTheDocument();
  });
});
