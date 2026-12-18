import type { Product } from '@/services/products.service';

// Nome completo, para diferenciar embalagens do mesmo produto nos avisos e
// nos leitores de tela.
export function productLabel(product: Product): string {
  return [product.name, product.brand, product.presentation]
    .filter(Boolean)
    .join(', ');
}
