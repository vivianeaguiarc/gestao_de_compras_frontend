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
