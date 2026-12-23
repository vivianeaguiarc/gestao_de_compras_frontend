import type { Metadata } from 'next';

import { PurchasesView } from '@/components/purchases/purchases-view';

// A página só aparece depois de o SessionProvider confirmar a sessão no
// navegador; por isso fica fora da validação de navegação instantânea.
export const instant = false;

export const metadata: Metadata = {
  title: 'Compras | Gestão de Compras',
};

export default function PurchasesPage() {
  return <PurchasesView />;
}
