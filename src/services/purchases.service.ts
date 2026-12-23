import { apiRequest } from './api-client';

export type PurchaseStatus = 'ACTIVE' | 'CANCELED';

type NamedReference = { id: string; name: string };

// Uma linha da lista de compras.
export type PurchaseSummary = {
  id: string;
  // Só o dia, "AAAA-MM-DD"; para mostrar, usar formatIsoDate.
  purchaseDate: string;
  supermarket: NamedReference;
  // Texto com ponto e duas casas ("14.38"); para mostrar, usar formatMoney.
  totalAmount: string;
  status: PurchaseStatus;
  // Zero = compra registrada só com o total.
  itemCount: number;
  createdBy: NamedReference;
  // Data e hora em ISO 8601 (UTC).
  createdAt: string;
};

export type PurchasePage = {
  purchases: PurchaseSummary[];
  page: number;
  pageSize: number;
  // Quantas compras há no filtro, somando todas as páginas.
  total: number;
};

export type PurchaseListFilters = {
  from: string;
  to: string;
  // Sem a situação, vêm as ativas e as canceladas.
  status?: PurchaseStatus;
  page?: number;
};

// O registro rápido: só o que a API exige (RN-007). Itens e pagamentos entram
// na próxima entrega.
export type PurchaseInput = {
  purchaseDate: string;
  supermarketId: string;
  totalAmount: string;
};

type PurchaseResponse = { purchase: PurchaseSummary };

// Ordem da API: data mais recente primeiro.
export function listPurchases({
  from,
  to,
  status,
  page = 1,
}: PurchaseListFilters): Promise<PurchasePage> {
  const query = new URLSearchParams({ from, to, page: String(page) });
  if (status) query.set('status', status);

  return apiRequest<PurchasePage>(`/purchases?${query.toString()}`);
}

// A API devolve a compra completa; a lista só precisa do resumo dela.
export async function createPurchase(
  input: PurchaseInput,
): Promise<PurchaseSummary> {
  const { purchase } = await apiRequest<PurchaseResponse>('/purchases', {
    method: 'POST',
    body: input,
  });
  return purchase;
}

const purchasePath = (id: string) => `/purchases/${encodeURIComponent(id)}`;

// Cancelar é a "exclusão" da compra: ela sai dos gastos, mas continua guardada
// e pode ser reativada. Registros de negócio não são apagados (seção 3 do
// CLAUDE.md da API).
export async function cancelPurchase(id: string): Promise<PurchaseSummary> {
  const { purchase } = await apiRequest<PurchaseResponse>(
    `${purchasePath(id)}/cancel`,
    { method: 'POST' },
  );
  return purchase;
}

export async function reactivatePurchase(id: string): Promise<PurchaseSummary> {
  const { purchase } = await apiRequest<PurchaseResponse>(
    `${purchasePath(id)}/reactivate`,
    { method: 'POST' },
  );
  return purchase;
}

export type PaymentMethod =
  'CASH' | 'PIX' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'MEAL_VOUCHER' | 'OTHER';

// A compra completa, como GET /purchases/:id devolve.
export type PurchaseDetail = PurchaseSummary & {
  discountAmount: string;
  additionAmount: string;
  notes: string | null;
  items: {
    id: string;
    position: number;
    // null = item pendente, identificado só pela descrição da nota.
    product: { id: string; name: string } | null;
    originalDescription: string | null;
    quantity: string;
    unitOfMeasure: string;
    unitPrice: string;
    totalPrice: string;
  }[];
  payments: { id: string; method: PaymentMethod; amount: string }[];
  // Divergências nos totais: avisam, mas não impedem o registro (RN-019).
  warnings: { code: string; message: string }[];
};

// A edição envia a compra inteira: itens e pagamentos que faltarem são
// apagados pela API.
export type PurchaseUpdateInput = PurchaseInput & {
  discountAmount: string;
  additionAmount: string;
  notes: string | null;
  items: {
    productId: string | null;
    originalDescription: string | null;
    quantity: string;
    unitOfMeasure: string;
    unitPrice: string;
    totalPrice: string;
  }[];
  payments: { method: PaymentMethod; amount: string }[];
};

type PurchaseDetailResponse = { purchase: PurchaseDetail };

export async function getPurchase(id: string): Promise<PurchaseDetail> {
  const { purchase } = await apiRequest<PurchaseDetailResponse>(
    purchasePath(id),
  );
  return purchase;
}

export async function updatePurchase(
  id: string,
  input: PurchaseUpdateInput,
): Promise<PurchaseDetail> {
  const { purchase } = await apiRequest<PurchaseDetailResponse>(
    purchasePath(id),
    { method: 'PUT', body: input },
  );
  return purchase;
}

// Exclui de vez, só compra já cancelada (RN-016). A cópia fica na auditoria.
export function deletePurchase(id: string): Promise<void> {
  return apiRequest<void>(purchasePath(id), { method: 'DELETE' });
}

// Monta a edição a partir da compra atual, trocando só data, supermercado e
// total. Itens, pagamentos, desconto, acréscimo e observação voltam como
// estavam: sem isso, o PUT apagaria os itens.
export function toUpdateInput(
  purchase: PurchaseDetail,
  changes: PurchaseInput,
): PurchaseUpdateInput {
  return {
    ...changes,
    discountAmount: purchase.discountAmount,
    additionAmount: purchase.additionAmount,
    notes: purchase.notes,
    items: purchase.items.map((item) => ({
      productId: item.product?.id ?? null,
      originalDescription: item.originalDescription,
      quantity: item.quantity,
      unitOfMeasure: item.unitOfMeasure,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
    })),
    payments: purchase.payments.map(({ method, amount }) => ({
      method,
      amount,
    })),
  };
}
