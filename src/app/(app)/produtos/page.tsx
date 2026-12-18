import type { Metadata } from 'next';

import { ProductsView } from '@/components/products/products-view';

// A página só aparece depois de o SessionProvider confirmar a sessão no
// navegador; por isso fica fora da validação de navegação instantânea.
export const instant = false;

export const metadata: Metadata = {
  title: 'Produtos | Gestão de Compras',
};

export default function ProductsPage() {
  return <ProductsView />;
}
