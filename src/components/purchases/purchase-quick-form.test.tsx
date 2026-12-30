import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import { getCurrentUser } from '@/services/auth.service';
import {
  createProduct,
  listProducts,
  type Product,
} from '@/services/products.service';
import {
  createPurchase,
  type PurchaseDetail,
} from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { PurchaseQuickForm } from './purchase-quick-form';

vi.mock('@/services/purchases.service', () => ({
  createPurchase: vi.fn(),
}));

vi.mock('@/services/auth.service', () => ({ getCurrentUser: vi.fn() }));

vi.mock('@/services/products.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/products.service')>()),
  createProduct: vi.fn(),
  listProducts: vi.fn(),
}));

vi.mock('@/services/supermarkets.service', () => ({
  listSupermarkets: vi.fn(),
}));

const createMock = vi.mocked(createPurchase);
const listMock = vi.mocked(listSupermarkets);
const productsMock = vi.mocked(listProducts);
const createProductMock = vi.mocked(createProduct);
const currentUserMock = vi.mocked(getCurrentUser);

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

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: crypto.randomUUID(),
    name: 'Banana prata',
    brand: null,
    presentation: 'A granel',
    unitOfMeasure: 'KG',
    isActive: true,
    createdById: 'user-id',
    createdAt: '2026-12-18T15:00:00.000Z',
    ...overrides,
  };
}

const banana = makeProduct();
const arroz = makeProduct({
  name: 'Arroz',
  brand: 'Marca X',
  presentation: 'Pacote 5 kg',
  unitOfMeasure: 'PCT',
});
const antigo = makeProduct({ name: 'Produto antigo', isActive: false });

function makePurchase(overrides: Partial<PurchaseDetail> = {}): PurchaseDetail {
  return {
    id: 'purchase-id',
    purchaseDate: '2026-12-23',
    supermarket: { id: bom.id, name: bom.name },
    totalAmount: '1234.50',
    status: 'ACTIVE',
    itemCount: 0,
    createdBy: { id: 'user-id', name: 'Viviane' },
    createdAt: '2026-12-23T15:00:00.000Z',
    discountAmount: '0.00',
    additionAmount: '0.00',
    notes: null,
    items: [],
    payments: [],
    warnings: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-12-23T15:00:00Z'));
  listMock.mockResolvedValue([bom, fechado]);
  productsMock.mockResolvedValue([banana, arroz, antigo]);
  currentUserMock.mockResolvedValue(null);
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
    createMock.mockResolvedValue(makePurchase());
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
      discountAmount: '0.00',
      additionAmount: '0.00',
      items: [],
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

const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

// Abre o painel, escolhe a banana e preenche quantidade e preço.
function addBanana(quantity = '0,437', price = '32,90') {
  click('Adicionar item');
  click('Banana prata, A granel');
  type('Quantidade (KG)', quantity);
  type('Preço unitário (R$)', price);
}

describe('PurchaseQuickForm: itens', () => {
  it('busca só produtos ativos, sem diferenciar acentos', async () => {
    await renderForm();
    click('Adicionar item');

    const results = screen.getByRole('list', { name: 'Produtos encontrados' });
    expect(within(results).getAllByRole('button')).toHaveLength(2);
    expect(screen.queryByText(/Produto antigo/)).not.toBeInTheDocument();

    type('Buscar produto', 'arróz');
    expect(within(results).getAllByRole('button')).toHaveLength(1);
  });

  it('sugere o total, confere a soma e envia os itens com os ajustes', async () => {
    createMock.mockResolvedValue(makePurchase());
    const select = await renderForm();
    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('13,38');

    addBanana();
    expect(screen.getByLabelText('Total do item (R$)')).toHaveValue('14,38');
    click('Incluir na compra');

    expect(createMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Diferença de R\$ 1,00/)).toHaveTextContent(
      'somam mais que o total pago',
    );

    type('Desconto da nota (R$, opcional)', '1');
    expect(screen.getByText('Confere com o total pago.')).toBeInTheDocument();

    submit();
    await screen.findByText(/Compra registrada/);
    expect(createMock).toHaveBeenCalledWith({
      purchaseDate: '2026-12-23',
      supermarketId: bom.id,
      totalAmount: '13.38',
      discountAmount: '1.00',
      additionAmount: '0.00',
      items: [
        {
          productId: banana.id,
          originalDescription: null,
          quantity: '0.437',
          unitOfMeasure: 'KG',
          unitPrice: '32.90',
          totalPrice: '14.38',
        },
      ],
    });
    expect(
      screen.queryByRole('list', { name: 'Itens da compra' }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Desconto da nota/)).toHaveValue('');
  });

  it('não troca o total corrigido pela pessoa e avisa da divergência', async () => {
    await renderForm();
    addBanana();
    type('Total do item (R$)', '14,00');
    type('Preço unitário (R$)', '32,95');

    expect(screen.getByLabelText('Total do item (R$)')).toHaveValue('14,00');
    expect(
      screen.getByText(/Quantidade × preço dá R\$ 14,40/),
    ).toBeInTheDocument();

    click('Incluir na compra');
    expect(
      screen.getByText('O total é diferente de quantidade × preço.'),
    ).toBeInTheDocument();
  });

  it('exige descrição e unidade no item pendente', async () => {
    await renderForm();
    click('Adicionar item');
    type('Buscar produto', 'BISC XYZ');
    expect(screen.getByText('Nenhum produto encontrado.')).toBeInTheDocument();
    click('Deixar pendente');

    // O texto buscado vira a descrição, para não digitar duas vezes.
    expect(screen.getByLabelText('Descrição na nota')).toHaveValue('BISC XYZ');
    type('Descrição na nota', ' ');
    type('Quantidade', '0');
    click('Incluir na compra');
    expect(screen.getByText('Informe a descrição da nota.')).toBeVisible();
    expect(screen.getByText('Escolha a unidade.')).toBeVisible();
    expect(screen.getByText('Deve ser maior que zero.')).toBeVisible();

    type('Descrição na nota', 'BISC XYZ');
    type('Unidade', 'UN');
    type('Quantidade (UN)', '2');
    type('Preço unitário (R$)', '3,50');
    click('Incluir na compra');

    const list = screen.getByRole('list', { name: 'Itens da compra' });
    expect(list).toHaveTextContent('BISC XYZ Pendente');
    expect(list).toHaveTextContent('2 UN × R$ 3,50 = R$ 7,00');
  });

  it('cadastra o produto que falta e já o usa no item', async () => {
    createProductMock.mockResolvedValue(
      makeProduct({ name: 'Leite', presentation: '1 L', unitOfMeasure: 'UN' }),
    );
    await renderForm();
    click('Adicionar item');
    click('Cadastrar produto');
    type('Nome', 'Leite');
    type('Apresentação', '1 L');
    type('Unidade', 'UN');
    click('Cadastrar');

    expect(await screen.findByText('Leite, 1 L')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText('Quantidade (UN)')).toHaveFocus(),
    );
    expect(createMock).not.toHaveBeenCalled();
  });

  it('devolve o foco ao botão que abriu o painel', async () => {
    await renderForm();
    screen.getByRole('button', { name: 'Adicionar item' }).focus();
    addBanana();
    click('Incluir na compra');

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Adicionar item' }),
      ).toHaveFocus(),
    );
  });

  it('edita e remove um item', async () => {
    await renderForm();
    addBanana('1', '5');
    click('Incluir na compra');

    click('Editar item Banana prata, A granel');
    type('Quantidade (KG)', '2');
    click('Salvar item');
    const list = screen.getByRole('list', { name: 'Itens da compra' });
    expect(list).toHaveTextContent('2 KG × R$ 5,00 = R$ 10,00');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);

    click('Remover item Banana prata, A granel');
    expect(list).not.toBeInTheDocument();
  });

  it('mostra no item certo o erro da API e mantém o que foi digitado', async () => {
    createMock.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', [
        {
          field: 'items.0.productId',
          message: 'Produto não encontrado ou desativado.',
        },
      ]),
    );
    const select = await renderForm();
    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('14,38');
    addBanana();
    click('Incluir na compra');
    submit();

    expect(
      await screen.findByText('Produto não encontrado ou desativado.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Corrija os itens destacados.')).toBeVisible();
    expect(
      screen.getByRole('list', { name: 'Itens da compra' }),
    ).toHaveTextContent('Banana prata');
  });

  it('mostra os avisos da API com o link para editar a compra', async () => {
    createMock.mockResolvedValue(
      makePurchase({
        warnings: [
          { code: 'ITEM_TOTAL_MISMATCH', message: 'Item 1.', position: 1 },
          { code: 'ITEM_TOTAL_MISMATCH', message: 'Item 2.', position: 2 },
        ],
      }),
    );
    const select = await renderForm();
    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('14,38');
    submit();

    expect(await screen.findByText('Atenção: Item 2.')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Editar esta compra' }),
    ).toHaveAttribute('href', '/compras/purchase-id/editar');
  });

  it('recusa desconto inválido sem chamar a API', async () => {
    const select = await renderForm();
    fireEvent.change(select, { target: { value: bom.id } });
    fillTotal('14,38');
    type('Desconto da nota (R$, opcional)', '1.5');
    submit();

    expect(screen.getByLabelText(/Desconto da nota/)).toBeInvalid();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('mantém a sessão ativa também ao digitar no painel do item', async () => {
    await renderForm();
    click('Adicionar item');
    expect(currentUserMock).not.toHaveBeenCalled();

    type('Buscar produto', 'ban');
    type('Buscar produto', 'banana');
    expect(currentUserMock).toHaveBeenCalledTimes(1);
  });
});
