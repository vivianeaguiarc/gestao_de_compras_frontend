import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { createPurchase } from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { PurchaseQuickForm } from './purchase-quick-form';

vi.mock('@/services/purchases.service', () => ({
  createPurchase: vi.fn(),
}));

vi.mock('@/services/supermarkets.service', () => ({
  listSupermarkets: vi.fn(),
}));

const createMock = vi.mocked(createPurchase);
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
const fechado = makeSupermarket({ name: 'Mercado Fechado', isActive: false });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-23T15:00:00Z'));
  listMock.mockResolvedValue([bom, fechado]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

async function renderForm() {
  render(<PurchaseQuickForm />);
  return screen.findByRole('combobox', { name: 'Supermercado' });
}

function fillTotal(value: string) {
  fireEvent.change(screen.getByLabelText('Total pago (R$)'), {
    target: { value },
  });
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Registrar compra' }));
}

describe('PurchaseQuickForm', () => {
  it('começa com a data de hoje e só oferece supermercados ativos', async () => {
    const select = await renderForm();

    expect(screen.getByLabelText('Data da compra')).toHaveValue('2026-12-23');
    expect(
      screen.getByRole('option', { name: 'Mercado Bom' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: /Mercado Fechado/ }),
    ).not.toBeInTheDocument();
    expect(select).toHaveValue('');
  });

  it('envia o total com ponto e fica pronta para a próxima nota', async () => {
    createMock.mockResolvedValue({
      id: 'purchase-id',
      purchaseDate: '2026-12-23',
      supermarket: { id: bom.id, name: bom.name },
      totalAmount: '1234.50',
      status: 'ACTIVE',
      itemCount: 0,
      createdBy: { id: 'user-id', name: 'Viviane' },
      createdAt: '2026-12-23T15:00:00.000Z',
    });
    const select = await renderForm();

    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('1.234,5');
    submit();

    expect(await screen.findByText(/Compra registrada/)).toHaveTextContent(
      'Compra registrada: Mercado Bom, R$ 1.234,50 em 23/12/2026.',
    );
    expect(createMock).toHaveBeenCalledWith({
      purchaseDate: '2026-12-23',
      supermarketId: bom.id,
      totalAmount: '1234.50',
    });
    expect(screen.getByLabelText('Total pago (R$)')).toHaveValue('');
    expect(screen.getByLabelText('Total pago (R$)')).toHaveFocus();
    expect(select).toHaveValue(bom.id);
  });

  it('aponta os campos faltando sem chamar a API', async () => {
    await renderForm();

    fillTotal('10.50');
    submit();

    expect(screen.getByText('Escolha o supermercado.')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Total pago (R$)'),
    ).toHaveAccessibleDescription(
      expect.stringContaining('Use vírgula para os centavos'),
    );
    expect(createMock).not.toHaveBeenCalled();
  });

  it('recusa total zero', async () => {
    const select = await renderForm();

    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('0,00');
    submit();

    expect(screen.getByText('Deve ser maior que zero.')).toBeInTheDocument();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('mostra embaixo do campo o erro apontado pela API', async () => {
    createMock.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', [
        {
          field: 'purchaseDate',
          message: 'A data da compra não pode ser futura.',
        },
      ]),
    );
    const select = await renderForm();

    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('14,38');
    submit();

    expect(
      await screen.findByText('A data da compra não pode ser futura.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Data da compra')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('mostra o erro geral quando a API não aponta um campo', async () => {
    createMock.mockRejectedValue(
      new ApiError(
        0,
        'NETWORK_ERROR',
        'Não foi possível conectar ao servidor.',
      ),
    );
    const select = await renderForm();

    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('14,38');
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao servidor.',
    );
  });

  it('pede o cadastro de um supermercado quando não há nenhum ativo', async () => {
    listMock.mockResolvedValue([fechado]);
    render(<PurchaseQuickForm />);

    expect(
      await screen.findByRole('link', { name: 'cadastre o supermercado' }),
    ).toHaveAttribute('href', '/supermercados');
    expect(
      screen.queryByRole('button', { name: 'Registrar compra' }),
    ).not.toBeInTheDocument();
  });
});
