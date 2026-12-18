import { apiRequest } from './api-client';

// Cada filial é um supermercado separado, com o próprio CNPJ.
export type Supermarket = {
  id: string;
  name: string;
  // Sem pontuação; para mostrar na tela, usar formatCnpj.
  cnpj: string | null;
  isActive: boolean;
  // Quem cadastrou: além do Admin, só essa pessoa pode alterar o supermercado.
  createdById: string;
  // Data e hora em ISO 8601 (UTC).
  createdAt: string;
};

// O cadastro e a edição enviam o supermercado completo. CNPJ vazio = sem
// CNPJ; com ou sem pontuação, a API aceita.
export type SupermarketInput = {
  name: string;
  cnpj: string;
};

type SupermarketsResponse = { supermarkets: Supermarket[] };
type SupermarketResponse = { supermarket: Supermarket };

const supermarketPath = (id: string) =>
  `/supermarkets/${encodeURIComponent(id)}`;

// Traz todos, incluindo os desativados.
export async function listSupermarkets(): Promise<Supermarket[]> {
  const { supermarkets } =
    await apiRequest<SupermarketsResponse>('/supermarkets');
  return supermarkets;
}

export async function createSupermarket(
  input: SupermarketInput,
): Promise<Supermarket> {
  const { supermarket } = await apiRequest<SupermarketResponse>(
    '/supermarkets',
    {
      method: 'POST',
      body: input,
    },
  );
  return supermarket;
}

export async function updateSupermarket(
  id: string,
  input: SupermarketInput,
): Promise<Supermarket> {
  const { supermarket } = await apiRequest<SupermarketResponse>(
    supermarketPath(id),
    {
      method: 'PUT',
      body: input,
    },
  );
  return supermarket;
}

// Exclui de vez. Para um supermercado que só deixou de ser usado, desativar.
export function deleteSupermarket(id: string): Promise<void> {
  return apiRequest<void>(supermarketPath(id), { method: 'DELETE' });
}

export async function deactivateSupermarket(id: string): Promise<Supermarket> {
  const { supermarket } = await apiRequest<SupermarketResponse>(
    `${supermarketPath(id)}/deactivate`,
    { method: 'POST' },
  );
  return supermarket;
}

export async function reactivateSupermarket(id: string): Promise<Supermarket> {
  const { supermarket } = await apiRequest<SupermarketResponse>(
    `${supermarketPath(id)}/reactivate`,
    { method: 'POST' },
  );
  return supermarket;
}
