import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import type { Role } from '@/services/auth.service';
import {
  cancelPurchase,
  deletePurchase,
  listPurchases,
  reactivatePurchase,
  type PurchasePage,
  type PurchaseSummary,
} from '@/services/purchases.service';

import { PurchasesView } from './purchases-view';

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

vi.mock('@/services/purchases.service', () => ({
  listPurchases: vi.fn(),
  cancelPurchase: vi.fn(),
  deletePurchase: vi.fn(),
  reactivatePurchase: vi.fn(),
}));

const listMock = vi.mocked(listPurchases);
const cancelMock = vi.mocked(cancelPurchase);
const deleteMock = vi.mocked(deletePurchase);
const reactivateMock = vi.mocked(reactivatePurchase);

// Abre o menu da compra pelo teclado e escolhe a ação.
function choose(label: string, action: string) {
  fireEvent.keyDown(
    within(screen.getByRole('table')).getByRole('button', {
      name: `Ações para a compra ${label}`,
    }),
    { key: 'Enter' },
  );
  fireEvent.click(screen.getByRole('menuitem', { name: action }));
}

function makePurchase(overrides: Partial<PurchaseSummary> = {}) {
  return {
    id: crypto.randomUUID(),
    purchaseDate: '2026-12-22',
    supermarket: { id: 'supermarket-id', name: 'Mercado Bom' },
    totalAmount: '1234.50',
    status: 'ACTIVE',
    itemCount: 0,
    createdBy: { id: 'user-id', name: 'Beatriz' },
    createdAt: '2026-12-22T18:00:00.000Z',
    ...overrides,
  } satisfies PurchaseSummary;
}

function pageOf(
  purchases: PurchaseSummary[],
  extra: Partial<PurchasePage> = {},
): PurchasePage {
  return {
    purchases,
    page: 1,
    pageSize: 20,
    total: purchases.length,
    ...extra,
  };
}

beforeEach(() => {
  // Só o relógio é simulado; as Promises continuam reais.
  vi.useFakeTimers({ toFake: ['Date'] });
  // Quarta-feira, 23/12/2026, meio-dia em Brasília.
  vi.setSystemTime(new Date('2026-12-23T15:00:00Z'));
});

afterEach(() => {
  role = 'USER';
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('PurchasesView', () => {
  it('abre na semana atual, de segunda a domingo, só com as ativas', async () => {
    listMock.mockResolvedValue(
      pageOf([
        makePurchase(),
        makePurchase({
          supermarket: { id: 'outro', name: 'Atacado Sul' },
          totalAmount: '89.90',
          itemCount: 3,
        }),
      ]),
    );
    render(<PurchasesView />);

    const table = await screen.findByRole('table');
    expect(listMock).toHaveBeenCalledWith({
      from: '2026-12-21',
      to: '2026-12-27',
      status: 'ACTIVE',
      page: 1,
    });

    const rows = within(table).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('22/12/2026');
    expect(rows[1]).toHaveTextContent('Mercado Bom');
    expect(rows[1]).toHaveTextContent('Sem itens');
    expect(rows[1]).toHaveTextContent('R$ 1.234,50');
    expect(rows[2]).toHaveTextContent('3 itens');
    expect(screen.getByText('2 compras no período.')).toBeInTheDocument();
  });

  it('troca o período e volta para a primeira página', async () => {
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    fireEvent.click(screen.getByRole('radio', { name: 'Mês passado' }));

    await screen.findByText('Nenhuma compra neste período.');
    expect(listMock).toHaveBeenLastCalledWith({
      from: '2026-11-01',
      to: '2026-11-30',
      status: 'ACTIVE',
      page: 1,
    });
  });

  it('mostra as canceladas quando pedido, com a marca', async () => {
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    listMock.mockResolvedValue(pageOf([makePurchase({ status: 'CANCELED' })]));
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar canceladas' }),
    );

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Cancelada')).toBeInTheDocument();
    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: undefined }),
    );
  });

  it('não consulta com datas personalizadas invertidas', async () => {
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    fireEvent.click(screen.getByRole('radio', { name: 'Escolher datas' }));
    // Os campos começam com a semana que estava na tela.
    expect(screen.getByLabelText('De')).toHaveValue('2026-12-21');

    const calls = listMock.mock.calls.length;
    fireEvent.change(screen.getByLabelText('Até'), {
      target: { value: '2026-12-01' },
    });

    expect(
      screen.getByText('A data final deve ser igual ou posterior à inicial.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Até')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(listMock).toHaveBeenCalledTimes(calls);
  });

  it('passa para a próxima página', async () => {
    listMock.mockResolvedValue(pageOf([makePurchase()], { total: 21 }));
    render(<PurchasesView />);
    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument();

    listMock.mockResolvedValue(
      pageOf([makePurchase()], { page: 2, total: 21 }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Próxima' }));

    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();
    expect(listMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2 }),
    );
    expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled();
  });

  it('mostra o erro da API e tenta de novo', async () => {
    listMock.mockRejectedValueOnce(
      new ApiError(
        0,
        'NETWORK_ERROR',
        'Não foi possível conectar ao servidor.',
      ),
    );
    render(<PurchasesView />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao servidor.',
    );

    listMock.mockResolvedValue(pageOf([]));
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(
      await screen.findByText('Nenhuma compra neste período.'),
    ).toBeInTheDocument();
  });

  it('leva para a página de registro', async () => {
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    expect(
      screen.getByRole('link', { name: 'Registrar compra' }),
    ).toHaveAttribute('href', '/compras/nova');
  });

  it('cancela a própria compra, que sai da lista com as canceladas escondidas', async () => {
    const mine = makePurchase({ totalAmount: '14.38' });
    listMock.mockResolvedValue(pageOf([mine, makePurchase()]));
    cancelMock.mockResolvedValue({ ...mine, status: 'CANCELED' });
    render(<PurchasesView />);
    await screen.findByRole('table');

    const label = 'Mercado Bom, R$ 14,38 em 22/12/2026';
    choose(label, 'Cancelar compra');

    const dialog = screen.getByRole('alertdialog', {
      name: 'Cancelar esta compra?',
    });
    // O botão de sair não se chama "Cancelar", para não confundir com a ação.
    expect(
      within(dialog).getByRole('button', { name: 'Voltar' }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Cancelar compra' }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      `Compra cancelada: ${label}.`,
    );
    expect(cancelMock).toHaveBeenCalledWith(mine.id);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(
      2,
    );
    expect(screen.getByText('1 compra no período.')).toBeInTheDocument();
  });

  it('reativa uma compra cancelada, que continua na lista', async () => {
    const canceled = makePurchase({ status: 'CANCELED', totalAmount: '9.90' });
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    listMock.mockResolvedValue(pageOf([canceled]));
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar canceladas' }),
    );
    await screen.findByRole('table');

    reactivateMock.mockResolvedValue({ ...canceled, status: 'ACTIVE' });
    choose('Mercado Bom, R$ 9,90 em 22/12/2026', 'Reativar compra');
    fireEvent.click(screen.getByRole('button', { name: 'Reativar compra' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Compra reativada',
    );
    const table = screen.getByRole('table');
    expect(within(table).queryByText('Cancelada')).not.toBeInTheDocument();
    expect(within(table).getByText('Mercado Bom')).toBeInTheDocument();
  });

  it('mostra as ações só nas compras de quem está logado', async () => {
    listMock.mockResolvedValue(
      pageOf([
        makePurchase({ totalAmount: '1.00' }),
        makePurchase({
          totalAmount: '2.00',
          createdBy: { id: 'outra-id', name: 'Carlos' },
        }),
      ]),
    );
    render(<PurchasesView />);
    const table = await screen.findByRole('table');

    expect(
      within(table)
        .getAllByRole('button', { name: /^Ações para a compra/ })
        .map((button) => button.textContent),
    ).toEqual(['Ações para a compra Mercado Bom, R$ 1,00 em 22/12/2026']);
  });

  it('mostra as ações em todas as compras para o Admin', async () => {
    role = 'ADMIN';
    listMock.mockResolvedValue(
      pageOf([makePurchase({ createdBy: { id: 'outra-id', name: 'Carlos' } })]),
    );
    render(<PurchasesView />);
    const table = await screen.findByRole('table');

    expect(
      within(table).getAllByRole('button', { name: /^Ações para a compra/ }),
    ).toHaveLength(1);
  });

  it('na compra ativa, oferece editar e cancelar', async () => {
    const mine = makePurchase({ totalAmount: '5.00' });
    listMock.mockResolvedValue(pageOf([mine]));
    render(<PurchasesView />);
    await screen.findByRole('table');

    fireEvent.keyDown(
      within(screen.getByRole('table')).getByRole('button', {
        name: /^Ações para a compra/,
      }),
      { key: 'Enter' },
    );

    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Editar compra', 'Cancelar compra']);
    expect(
      screen.getByRole('menuitem', { name: 'Editar compra' }),
    ).toHaveAttribute('href', `/compras/${mine.id}/editar`);
  });

  it('exclui uma compra cancelada, que sai da lista', async () => {
    const canceled = makePurchase({ status: 'CANCELED', totalAmount: '9.90' });
    listMock.mockResolvedValue(pageOf([]));
    render(<PurchasesView />);
    await screen.findByText('Nenhuma compra neste período.');

    listMock.mockResolvedValue(pageOf([canceled]));
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar canceladas' }),
    );
    await screen.findByRole('table');

    deleteMock.mockResolvedValue(undefined);
    const label = 'Mercado Bom, R$ 9,90 em 22/12/2026';
    fireEvent.keyDown(
      within(screen.getByRole('table')).getByRole('button', {
        name: `Ações para a compra ${label}`,
      }),
      { key: 'Enter' },
    );
    expect(
      screen.getAllByRole('menuitem').map((item) => item.textContent),
    ).toEqual(['Reativar compra', 'Excluir compra']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Excluir compra' }));

    const dialog = screen.getByRole('alertdialog', {
      name: 'Excluir esta compra?',
    });
    expect(dialog).toHaveTextContent('não dá para desfazer');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Excluir compra' }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      `Compra excluída: ${label}.`,
    );
    expect(deleteMock).toHaveBeenCalledWith(canceled.id);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.getByText('Nenhuma compra neste período.'),
    ).toBeInTheDocument();
  });
});
