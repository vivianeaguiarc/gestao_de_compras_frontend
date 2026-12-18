import { apiRequest } from './api-client';

// Unidades aceitas pela API, com o nome mostrado na tela.
export const UNIT_LABELS = {
  UN: 'Unidade',
  KG: 'Quilograma',
  G: 'Grama',
  L: 'Litro',
  ML: 'Mililitro',
  PCT: 'Pacote',
  DZ: 'Dúzia',
} as const;

export type UnitOfMeasure = keyof typeof UNIT_LABELS;

// Cada embalagem é um produto separado: arroz de 1 kg e de 5 kg são dois.
export type Product = {
  id: string;
  name: string;
  brand: string | null;
  presentation: string;
  unitOfMeasure: UnitOfMeasure;
  isActive: boolean;
  // Quem cadastrou: além do Admin, só essa pessoa pode alterar o produto.
  createdById: string;
  // Data e hora em ISO 8601 (UTC).
  createdAt: string;
};

// O cadastro e a edição enviam o produto completo. Marca vazia = sem marca.
export type ProductInput = {
  name: string;
  brand: string;
  presentation: string;
  unitOfMeasure: string;
};

type ProductsResponse = { products: Product[] };
type ProductResponse = { product: Product };

const productPath = (id: string) => `/products/${encodeURIComponent(id)}`;

// Traz o catálogo inteiro, incluindo os produtos desativados.
export async function listProducts(): Promise<Product[]> {
  const { products } = await apiRequest<ProductsResponse>('/products');
  return products;
}

export async function createProduct(input: ProductInput): Promise<Product> {
  const { product } = await apiRequest<ProductResponse>('/products', {
    method: 'POST',
    body: input,
  });
  return product;
}

export async function updateProduct(
  id: string,
  input: ProductInput,
): Promise<Product> {
  const { product } = await apiRequest<ProductResponse>(productPath(id), {
    method: 'PUT',
    body: input,
  });
  return product;
}

// Exclui de vez. Para um produto que só deixou de ser usado, desativar.
export function deleteProduct(id: string): Promise<void> {
  return apiRequest<void>(productPath(id), { method: 'DELETE' });
}

export async function deactivateProduct(id: string): Promise<Product> {
  const { product } = await apiRequest<ProductResponse>(
    `${productPath(id)}/deactivate`,
    { method: 'POST' },
  );
  return product;
}

export async function reactivateProduct(id: string): Promise<Product> {
  const { product } = await apiRequest<ProductResponse>(
    `${productPath(id)}/reactivate`,
    { method: 'POST' },
  );
  return product;
}
