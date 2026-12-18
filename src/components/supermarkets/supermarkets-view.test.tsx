import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/api-client';
import type { Role } from '@/services/auth.service';
import {
  createSupermarket,
  deactivateSupermarket,
  deleteSupermarket,
  listSupermarkets,
  reactivateSupermarket,
  updateSupermarket,
  type Supermarket,
} from '@/services/supermarkets.service';

import { SupermarketsView } from './supermarkets-view';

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

vi.mock('@/services/supermarkets.service', () => ({
  listSupermarkets: vi.fn(),
  createSupermarket: vi.fn(),
  updateSupermarket: vi.fn(),
  deactivateSupermarket: vi.fn(),
  deleteSupermarket: vi.fn(),
  reactivateSupermarket: vi.fn(),
}));

const listMock = vi.mocked(listSupermarkets);
const createMock = vi.mocked(createSupermarket);
const updateMock = vi.mocked(updateSupermarket);
const deactivateMock = vi.mocked(deactivateSupermarket);
const deleteMock = vi.mocked(deleteSupermarket);
const reactivateMock = vi.mocked(reactivateSupermarket);

function makeSupermarket(overrides: Partial<Supermarket> = {}): Supermarket {
  return {
    id: crypto.randomUUID(),
    name: 'Mercado Bom',
    cnpj: '11222333000181',
    isActive: true,
    createdById: 'outra-pessoa-id',
    createdAt: '2026-12-18T15:00:00.000Z',
    ...overrides,
  };
}

const bom = makeSupermarket();
const bomLabel = 'Mercado Bom, CNPJ 11.222.333/0001-81';
const economia = makeSupermarket({ name: 'Armazém Economia', cnpj: null });
const fechado = makeSupermarket({
  name: 'Sacolão',
  cnpj: '12ABC34501DE35',
  isActive: false,
});

async function renderView(supermarkets: Supermarket[]) {
  listMock.mockResolvedValue(supermarkets);
  render(<SupermarketsView />);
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

function openForm() {
  fireEvent.click(screen.getByRole('button', { name: 'Novo supermercado' }));
  return screen.getByRole('dialog', { name: 'Novo supermercado' });
}

function fill(dialog: HTMLElement, label: string, value: string) {
  fireEvent.change(within(dialog).getByLabelText(label), {
    target: { value },
  });
}

function submit(dialog: HTMLElement, name = 'Cadastrar') {
  fireEvent.click(within(dialog).getByRole('button', { name }));
}

afterEach(() => {
  vi.clearAllMocks();
  role = 'ADMIN';
});

describe('SupermarketsView: consulta', () => {
  it('lista os ativos em ordem alfabética, com o CNPJ formatado', async () => {
    await renderView([bom, fechado, economia]);

    expect(names()).toEqual(['Armazém Economia', 'Mercado Bom']);
    expect(screen.getByRole('row', { name: /Armazém/ })).toHaveTextContent(
      'Sem CNPJ',
    );
    expect(screen.getByRole('row', { name: /Bom/ })).toHaveTextContent(
      '11.222.333/0001-81',
    );
  });

  it.each(['armazem', 'economia armazém'])(
    'busca pelo nome: %s',
    async (search) => {
      await renderView([bom, economia]);

      fireEvent.change(
        screen.getByRole('searchbox', { name: 'Buscar supermercado' }),
        { target: { value: search } },
      );

      expect(names()).toEqual(['Armazém Economia']);
    },
  );

  it.each(['11222333', '11.222.333/0001'])(
    'busca pelo CNPJ: %s',
    async (search) => {
      await renderView([bom, economia]);

      fireEvent.change(
        screen.getByRole('searchbox', { name: 'Buscar supermercado' }),
        { target: { value: search } },
      );

      expect(names()).toEqual(['Mercado Bom']);
    },
  );

  it('mostra os desativados quando a pessoa pede', async () => {
    await renderView([bom, fechado]);

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );

    expect(names()).toEqual(['Mercado Bom', 'Sacolão']);
    expect(screen.getByRole('row', { name: /Sacolão/ })).toHaveTextContent(
      'Inativo',
    );
  });

  it('oferece ao usuário comum o cadastro e as ações só dos próprios', async () => {
    role = 'USER';
    await renderView([bom, { ...economia, createdById: 'user-id' }]);

    expect(
      screen.getByRole('button', { name: 'Novo supermercado' }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('table'))
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Ações para Armazém Economia']);
  });

  it('avisa quando não há supermercados', async () => {
    listMock.mockResolvedValue([]);
    render(<SupermarketsView />);

    expect(
      await screen.findByText('Nenhum supermercado cadastrado ainda.'),
    ).toBeInTheDocument();
  });

  it('se a API falhar, permite tentar de novo', async () => {
    listMock
      .mockRejectedValueOnce(
        new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar.'),
      )
      .mockResolvedValueOnce([bom]);
    render(<SupermarketsView />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByRole('table')).toBeInTheDocument();
  });
});

describe('SupermarketsView: cadastro e alterações', () => {
  it('cadastra e coloca o supermercado na ordem certa, sem buscar de novo', async () => {
    await renderView([bom]);
    createMock.mockResolvedValue(economia);

    const dialog = openForm();
    fill(dialog, 'Nome', 'Armazém Economia');
    submit(dialog);

    expect(
      await screen.findByText('Armazém Economia: supermercado cadastrado.'),
    ).toBeInTheDocument();
    expect(createMock).toHaveBeenCalledWith({
      name: 'Armazém Economia',
      cnpj: '',
    });
    expect(names()).toEqual(['Armazém Economia', 'Mercado Bom']);
    expect(listMock).toHaveBeenCalledOnce();
  });

  it('mostra no campo o CNPJ recusado pela API e mantém os dados', async () => {
    await renderView([bom]);
    createMock.mockRejectedValue(
      new ApiError(409, 'SUPERMARKET_ALREADY_EXISTS', 'Já existe.', [
        { field: 'cnpj', message: 'Já existe com este CNPJ.' },
      ]),
    );

    const dialog = openForm();
    fill(dialog, 'Nome', 'Outro nome');
    fill(dialog, 'CNPJ (opcional)', '11222333000181');
    submit(dialog);

    expect(
      await within(dialog).findByText('Já existe com este CNPJ.'),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText('CNPJ (opcional)'),
    ).toHaveAccessibleDescription(/Já existe com este CNPJ\.$/);
    expect(within(dialog).getByLabelText('Nome')).toHaveValue('Outro nome');
  });

  it('mostra a mensagem geral quando o erro não é de um campo', async () => {
    await renderView([bom]);
    createMock.mockRejectedValue(
      new ApiError(0, 'NETWORK_ERROR', 'Não foi possível conectar.'),
    );

    const dialog = openForm();
    fill(dialog, 'Nome', 'Outro nome');
    submit(dialog);

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar.',
    );
  });

  it('avisa, sem bloquear, quando o nome já existe', async () => {
    const semCnpj = makeSupermarket({ cnpj: null, isActive: false });
    await renderView([bom, semCnpj, economia]);
    createMock.mockResolvedValue(makeSupermarket({ cnpj: '12ABC34501DE35' }));

    const dialog = openForm();
    const warning = within(dialog).getByRole('status');
    fill(dialog, 'Nome', 'Mercado');
    expect(warning).toBeEmptyDOMElement();

    fill(dialog, 'Nome', 'MERCADO  BOM');
    expect(
      within(warning)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['11.222.333/0001-81', 'Sem CNPJ (desativado)']);

    fill(dialog, 'CNPJ (opcional)', '12.ABC.345/01DE-35');
    submit(dialog);

    await vi.waitFor(() => expect(createMock).toHaveBeenCalledOnce());
  });

  it('abre a edição preenchida, sem avisar sobre o próprio nome', async () => {
    await renderView([bom]);
    updateMock.mockResolvedValue({ ...bom, cnpj: null });

    choose(bomLabel, 'Editar');
    const dialog = screen.getByRole('dialog', { name: 'Editar supermercado' });
    expect(within(dialog).getByLabelText('CNPJ (opcional)')).toHaveValue(
      '11.222.333/0001-81',
    );
    fill(dialog, 'CNPJ (opcional)', '');
    expect(within(dialog).getByRole('status')).toBeEmptyDOMElement();
    submit(dialog, 'Salvar');

    expect(
      await screen.findByText('Mercado Bom: alterações salvas.'),
    ).toBeInTheDocument();
    expect(updateMock).toHaveBeenCalledWith(bom.id, {
      name: 'Mercado Bom',
      cnpj: '',
    });
  });

  it('desativa depois da confirmação, e o supermercado sai da lista', async () => {
    await renderView([bom, economia]);
    deactivateMock.mockResolvedValue({ ...bom, isActive: false });

    choose(bomLabel, 'Desativar');
    const dialog = screen.getByRole('alertdialog', {
      name: 'Desativar supermercado?',
    });
    expect(deactivateMock).not.toHaveBeenCalled();
    submit(dialog, 'Desativar');

    expect(await screen.findByRole('status')).toHaveTextContent(
      `${bomLabel}: supermercado desativado.`,
    );
    expect(deactivateMock).toHaveBeenCalledWith(bom.id);
    expect(names()).toEqual(['Armazém Economia']);
  });

  it('exclui depois da confirmação, e ele some também dos desativados', async () => {
    await renderView([bom, economia]);
    deleteMock.mockResolvedValue(undefined);

    choose(bomLabel, 'Excluir');
    const dialog = screen.getByRole('alertdialog', {
      name: 'Excluir supermercado?',
    });
    expect(dialog).toHaveTextContent('não dá para desfazer');
    expect(deleteMock).not.toHaveBeenCalled();
    submit(dialog, 'Excluir');

    expect(await screen.findByRole('status')).toHaveTextContent(
      `${bomLabel}: supermercado excluído.`,
    );
    expect(deleteMock).toHaveBeenCalledWith(bom.id);
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );
    expect(names()).toEqual(['Armazém Economia']);
  });

  it('reativa um supermercado desativado', async () => {
    await renderView([bom, fechado]);
    reactivateMock.mockResolvedValue({ ...fechado, isActive: true });

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Mostrar desativados' }),
    );
    choose('Sacolão, CNPJ 12.ABC.345/01DE-35', 'Reativar');
    submit(screen.getByRole('alertdialog'), 'Reativar');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'supermercado reativado.',
    );
    expect(reactivateMock).toHaveBeenCalledWith(fechado.id);
    expect(screen.getByRole('row', { name: /Sacolão/ })).toHaveTextContent(
      'Ativo',
    );
  });
});
