import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import type { Role } from '@/services/auth.service';
import {
  createProduct,
  deactivateProduct,
  deleteProduct,
  listProducts,
  reactivateProduct,
  updateProduct,
  type Product,
} from '@/services/products.service';

import { ProductsView } from './products-view';

let role: Role = 'ADMIN';

vi.mock('@/components/auth/session-provider', () => ({
  useSession: () => ({
    user: {
      id: 'user-id',
      name: 'Viviane',
      email: 'viviane@gestao.test',
      role,
      mustChangePassword: false,
    },
  }),
}));

vi.mock('@/services/products.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/products.service')>()),
  listProducts: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deactivateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  reactivateProduct: vi.fn(),
}));

const listMock = vi.mocked(listProducts);
const createMock = vi.mocked(createProduct);
const updateMock = vi.mocked(updateProduct);
const deactivateMock = vi.mocked(deactivateProduct);
const deleteMock = vi.mocked(deleteProduct);
const reactivateMock = vi.mocked(reactivateProduct);

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: crypto.randomUUID(),
    name: 'Arroz branco',
    brand: 'Marca X',
    presentation: 'Pacote 5 kg',
    unitOfMeasure: 'PCT',
    isActive: true,
    createdById: 'outra-pessoa-id',
    createdAt: '2026-12-18T15:00:00.000Z',
    ...overrides,
  };
}

const arroz = makeProduct();
const arrozLabel = 'Arroz branco, Marca X, Pacote 5 kg';
const acucar = makeProduct({
  name: 'Açúcar',
  brand: null,
  presentation: '1 kg',
});
const cafe = makeProduct({ name: 'Café', brand: 'Pilão', isActive: false });

async function renderView(products: Product[]) {
  listMock.mockResolvedValue(products);
  render(<ProductsView />);
  await screen.findByRole('table');
}

// Nomes na primeira coluna, sem o cabeçalho.
function names() {
  return within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
}

// Abre o menu pelo teclado e escolhe a ação.
function choose(label: string, action: string) {
  fireEvent.keyDown(
    within(screen.getByRole('table')).getByRole('button', {
      name: `Ações para ${label}`,
    }),
    { key: 'Enter' },
  );
  fireEvent.click(screen.getByRole('menuitem', { name: action }));
}

function fill(dialog: HTMLElement, label: string, value: string) {
  fireEvent.change(within(dialog).getByLabelText(label), {
    target: { value },
  });
}

afterEach(() => {
  vi.clearAllMocks();
  role = 'ADMIN';
});

describe('ProductsView: consulta', () => {
  it('lista os ativos em ordem alfabética, com marca e unidade', async () => {
    await renderView([arroz, cafe, acucar]);

    expect(names()).toEqual(['Açúcar', 'Arroz branco']);
    expect(screen.getByRole('row', { name: /Açúcar/ })).toHaveTextContent(
      'Sem marca',
    );
    expect(screen.getByRole('row', { name: /Arroz/ })).toHaveTextContent(
      'Marca XPacote 5 kgPacoteAtivo',
    );
  });

  it('busca por nome, marca ou apresentação, sem exigir acentos', async () => {
    await renderView([arroz, acucar]);
    const search = screen.getByRole('searchbox', { name: 'Buscar produto' });

    fireEvent.change(search, { target: { value: 'acucar' } });
    expect(names()).toEqual(['Açúcar']);

    fireEvent.change(search, { target: { value: '5 kg marca x' } });
    expect(names()).toEqual(['Arroz branco']);

    fireEvent.change(search, { target: { value: 'feijão' } });
    expect(
      screen.getByText('Nenhum produto encontrado com esses filtros.'),
    ).toBeInTheDocument();
  });

  it('mostra os desativados quando a pessoa pede', async () => {
    await renderView([arroz, cafe]);

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );

    expect(names()).toEqual(['Arroz branco', 'Café']);
    expect(screen.getByRole('row', { name: /Café/ })).toHaveTextContent(
      'Inativo',
    );
  });

  it('oferece ao usuário comum o cadastro e as ações só dos próprios produtos', async () => {
    role = 'USER';
    await renderView([arroz, { ...acucar, createdById: 'user-id' }]);

    expect(names()).toEqual(['Açúcar', 'Arroz branco']);
    expect(
      screen.getByRole('button', { name: 'Novo produto' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Ações para Açúcar, 1 kg']);
  });

  it('avisa quando o catálogo está vazio', async () => {
    listMock.mockResolvedValue([]);
    render(<ProductsView />);

    expect(
      await screen.findByText('Nenhum produto cadastrado ainda.'),
    ).toBeInTheDocument();
  });

  it('mostra o carregamento e, se a API falhar, permite tentar de novo', async () => {
    listMock
      .mockRejectedValueOnce(
        new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar.'),
      )
      .mockResolvedValueOnce([arroz]);
    render(<ProductsView />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Carregando produtos...',
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});

describe('ProductsView: cadastro e alterações', () => {
  it('cadastra e coloca o produto na ordem certa, sem buscar de novo', async () => {
    await renderView([arroz]);
    createMock.mockResolvedValue(acucar);

    fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
    const dialog = screen.getByRole('dialog', { name: 'Novo produto' });
    fill(dialog, 'Nome', 'Açúcar');
    fill(dialog, 'Apresentação', '1 kg');
    fill(dialog, 'Unidade', 'PCT');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }));

    expect(
      await screen.findByText('Açúcar, 1 kg: produto cadastrado.'),
    ).toBeInTheDocument();
    expect(createMock).toHaveBeenCalledWith({
      name: 'Açúcar',
      brand: '',
      presentation: '1 kg',
      unitOfMeasure: 'PCT',
    });
    expect(names()).toEqual(['Açúcar', 'Arroz branco']);
    expect(listMock).toHaveBeenCalledOnce();
  });

  it('mantém o painel aberto e os dados quando o produto já existe', async () => {
    await renderView([arroz]);
    createMock.mockRejectedValue(
      new ApiError(409, 'PRODUCT_ALREADY_EXISTS', 'Já existe um produto.'),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
    const dialog = screen.getByRole('dialog', { name: 'Novo produto' });
    fill(dialog, 'Nome', 'Arroz branco');
    fill(dialog, 'Apresentação', 'Pacote 5 kg');
    fill(dialog, 'Unidade', 'PCT');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Já existe um produto.',
    );
    expect(within(dialog).getByLabelText('Nome')).toHaveValue('Arroz branco');
  });

  it('avisa, sem bloquear, quando o nome e a marca já existem', async () => {
    const desativado = makeProduct({
      presentation: 'Pacote 1 kg',
      isActive: false,
    });
    await renderView([arroz, desativado, acucar]);
    createMock.mockResolvedValue(makeProduct({ presentation: '5kg' }));

    fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
    const dialog = screen.getByRole('dialog', { name: 'Novo produto' });
    const warning = within(dialog).getByRole('status');
    fill(dialog, 'Nome', 'ARROZ  BRANCO');
    // Só o nome igual não basta: outra marca é outro produto.
    expect(warning).toBeEmptyDOMElement();

    fill(dialog, 'Marca (opcional)', 'marca x');
    expect(
      within(warning)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Pacote 5 kg', 'Pacote 1 kg (desativado)']);

    fill(dialog, 'Apresentação', '5kg');
    fill(dialog, 'Unidade', 'PCT');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cadastrar' }));

    await vi.waitFor(() => expect(createMock).toHaveBeenCalledOnce());
  });

  it('na edição, não avisa sobre o próprio produto', async () => {
    await renderView([arroz]);

    choose(arrozLabel, 'Editar');
    const dialog = screen.getByRole('dialog', { name: 'Editar produto' });
    fill(dialog, 'Apresentação', 'Pacote 2 kg');

    expect(within(dialog).getByRole('status')).toBeEmptyDOMElement();
  });

  it('abre a edição preenchida e envia o produto completo', async () => {
    await renderView([arroz]);
    updateMock.mockResolvedValue({ ...arroz, name: 'Arroz integral' });

    choose(arrozLabel, 'Editar');
    const dialog = screen.getByRole('dialog', { name: 'Editar produto' });
    fill(dialog, 'Nome', 'Arroz integral');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByText(
        'Arroz integral, Marca X, Pacote 5 kg: alterações salvas.',
      ),
    ).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith(arroz.id, {
      name: 'Arroz integral',
      brand: 'Marca X',
      presentation: 'Pacote 5 kg',
      unitOfMeasure: 'PCT',
    });
    expect(names()).toEqual(['Arroz integral']);
  });

  it('mostra os erros da API nos campos, inclusive na unidade', async () => {
    await renderView([arroz]);
    updateMock.mockRejectedValue(
      new ApiError(400, 'VALIDATION_ERROR', 'Dados inválidos.', [
        { field: 'name', message: 'Nome muito curto.' },
        { field: 'unitOfMeasure', message: 'Unidade inválida.' },
      ]),
    );

    choose(arrozLabel, 'Editar');
    const dialog = screen.getByRole('dialog', { name: 'Editar produto' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(
      await within(dialog).findByText('Nome muito curto.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText('Unidade'),
    ).toHaveAccessibleDescription(
      'Como a quantidade será registrada na compra. Unidade inválida.',
    );
  });

  it('desativa depois da confirmação, e o produto sai da lista de ativos', async () => {
    await renderView([arroz, acucar]);
    deactivateMock.mockResolvedValue({ ...arroz, isActive: false });

    choose(arrozLabel, 'Desativar');
    const dialog = screen.getByRole('alertdialog', {
      name: 'Desativar produto?',
    });
    expect(deactivateMock).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Desativar' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      `${arrozLabel}: produto desativado.`,
    );
    expect(deactivateMock).toHaveBeenCalledWith(arroz.id);
    expect(names()).toEqual(['Açúcar']);
  });

  it('exclui depois da confirmação, e o produto some também dos desativados', async () => {
    await renderView([arroz, acucar]);
    deleteMock.mockResolvedValue(undefined);

    choose(arrozLabel, 'Excluir');
    const dialog = screen.getByRole('alertdialog', {
      name: 'Excluir produto?',
    });
    expect(dialog).toHaveTextContent('não dá para desfazer');
    expect(deleteMock).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      `${arrozLabel}: produto excluído.`,
    );
    expect(deleteMock).toHaveBeenCalledWith(arroz.id);
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );
    expect(names()).toEqual(['Açúcar']);
  });

  it('reativa um produto desativado', async () => {
    await renderView([arroz, cafe]);
    reactivateMock.mockResolvedValue({ ...cafe, isActive: true });

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );
    choose('Café, Pilão, Pacote 5 kg', 'Reativar');
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Reativar',
      }),
    );

    expect(await screen.findByRole('status')).toHaveTextContent(
      'produto reativado.',
    );
    expect(reactivateMock).toHaveBeenCalledWith(cafe.id);
    expect(screen.getByRole('row', { name: /Café/ })).toHaveTextContent(
      'Ativo',
    );
  });
});
